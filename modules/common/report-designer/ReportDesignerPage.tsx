'use client';

import * as React from 'react';
import { useRouter } from 'next/router';
import {
    useGetReportTemplate,
    useUpdateReportTemplate,
    usePublishReportTemplate,
    useReportCapabilities,
    downloadDesignerExport,
    createBlankReportDefinition,
    getReportDataSourceFn,
    pickStarterField,
    getReportApiErrorMessage,
    notifyReportError,
    notifyReportSuccess,
    type ReportDefinition,
    type ReportBand,
    type ReportElement,
    type ReportField,
    type ReportPageConfig,
    type ExportFormat,
} from '@/api-queries/report-designer';
import { useReportDesignerPermissions } from './use-report-designer-permissions';
import { DesignerToolbar } from './DesignerToolbar';
import { DataTreePanel } from './DataTreePanel';
import { ReportCanvas } from './ReportCanvas';
import { ObjectInspectorPanel } from './ObjectInspectorPanel';
import { ReportPreviewDialog } from './ReportPreviewDialog';
import { ReportVersionsDialog } from './ReportVersionsDialog';
import { cloneDefinition } from './report-designer';
import { cn } from '@/lib/utils';
import { Loader2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface ReportDesignerPageProps {
    reportId: string;
}

/**
 * Tracks whether the viewport is too narrow for the three-panel layout. Below this
 * width the side panels become overlay drawers so the canvas is never hidden behind
 * them, and the toolbar collapses its actions into a menu.
 */
function useIsNarrowViewport(maxWidth = 1023) {
    const [isNarrow, setIsNarrow] = React.useState(false);
    React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
        const mql = window.matchMedia(`(max-width: ${maxWidth}px)`);
        const update = () => setIsNarrow(mql.matches);
        update();
        mql.addEventListener('change', update);
        return () => mql.removeEventListener('change', update);
    }, [maxWidth]);
    return isNarrow;
}

/**
 * Validates the canvas before saving. Expressions must reference a controlled function
 * with at least one resolvable argument, and filters must carry the values their operator
 * requires, so the backend never receives a half-configured definition.
 */
function validateDefinitionForSave(definition: ReportDefinition): string | null {
    for (const band of definition.bands) {
        // Group header/footer bands must identify which declared group they render.
        if ((band.type === 'groupHeader' || band.type === 'groupFooter') && !band.groupField) {
            return `Band "${band.id}" is a ${band.type} but has no group field selected.`;
        }
        for (const el of band.elements) {
            if (el.type !== 'expression') continue;
            const expr = el.expression;
            if (!expr || expr.type !== 'function' || !expr.name) {
                return `Element "${el.id}" has an expression with no function selected.`;
            }
            const args = expr.args || [];
            const hasResolvableArg = args.some(
                (arg) =>
                    (arg.type === 'field' && !!arg.field) ||
                    arg.type === 'literal' ||
                    !!arg.name,
            );
            if (args.length === 0 || !hasResolvableArg) {
                return `Element "${el.id}" needs a valid argument for ${expr.name}().`;
            }

            // IF takes exactly three arguments (condition, true value, false value). A
            // one-argument IF is invalid, so it is rejected here before saving.
            if (String(expr.name).toUpperCase() === 'IF') {
                const condition = args[0];
                const conditionOk =
                    !!condition &&
                    condition.type === 'binary' &&
                    ((condition.left?.type === 'field' && !!condition.left?.field) ||
                        condition.left?.type === 'literal') &&
                    !!condition.operator &&
                    condition.right !== undefined;
                const argOk = (arg: any) =>
                    !!arg && ((arg.type === 'field' && !!arg.field) || arg.type === 'literal');
                if (args.length < 3 || !conditionOk || !argOk(args[1]) || !argOk(args[2])) {
                    return `Element "${el.id}" needs a condition, a true value and a false value for IF().`;
                }
            }
        }
    }

    for (const filter of definition.filters) {
        const op = String(filter.operator || '').toUpperCase();
        const isNullOp = op === 'IS_NULL' || op === 'IS_NOT_NULL';
        if (!filter.field) {
            return 'A filter is missing its field.';
        }
        if (isNullOp) continue;
        const value: any = filter.value;
        // A parameter reference `{ parameter: 'id' }` is always valid.
        const isParameterRef =
            !!value &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            typeof value.parameter === 'string';
        if (isParameterRef) continue;
        // Otherwise the value is a direct literal. Only a missing value is invalid, so
        // `false`, `0` and empty arrays are all preserved rather than rejected.
        if (value === undefined || value === null || value === '') {
            return `Filter on "${filter.field}" requires a value.`;
        }
        if (
            op === 'BETWEEN' &&
            (!Array.isArray(value) ||
                value.length < 2 ||
                value.some((v) => v === undefined || v === null || v === ''))
        ) {
            return `Filter on "${filter.field}" with BETWEEN requires two values.`;
        }
        if ((op === 'IN' || op === 'NOT_IN') && (!Array.isArray(value) || value.length === 0)) {
            return `Filter on "${filter.field}" with ${op} requires at least one value.`;
        }
    }

    return null;
}

export default function ReportDesignerPage({ reportId }: ReportDesignerPageProps) {
    const router = useRouter();
    const permissions = useReportDesignerPermissions();
    const capabilitiesQuery = useReportCapabilities();

    // Fetch template in DRAFT mode
    const {
        data: templateResp,
        isLoading,
        isError,
        error: templateError,
        refetch,
    } = useGetReportTemplate(reportId, 'DRAFT', !!reportId);

    const updateMutation = useUpdateReportTemplate();
    const publishMutation = usePublishReportTemplate();

    const templateData = templateResp?.data;

    // Report name & description state
    const [reportName, setReportName] = React.useState('');
    const [reportDescription, setReportDescription] = React.useState('');

    // Last loaded revision ID (for concurrency check on PUT)
    const [lastLoadedVersionId, setLastLoadedVersionId] = React.useState<string | undefined>(undefined);

    // Canvas complete definition state
    const [definition, setDefinition] = React.useState<ReportDefinition | null>(null);

    // Field metadata per data source (sourceId -> fields). Loaded from the backend so the
    // designer never hardcodes field names; reloaded whenever the sources change.
    const [dataSourceFields, setDataSourceFields] = React.useState<Record<string, ReportField[]>>({});

    // Undo / Redo history stacks
    const [history, setHistory] = React.useState<{
        past: ReportDefinition[];
        future: ReportDefinition[];
    }>({ past: [], future: [] });

    // Selection state
    const [selectedBandId, setSelectedBandId] = React.useState<string | undefined>(undefined);
    const [selectedElementId, setSelectedElementId] = React.useState<string | undefined>(undefined);

    // Zoom state
    const [zoomPercent, setZoomPercent] = React.useState<number>(100);

    // Modals state
    const [previewOpen, setPreviewOpen] = React.useState(false);
    const [runOpen, setRunOpen] = React.useState(false);
    const [versionsOpen, setVersionsOpen] = React.useState(false);
    const [publishConfirmOpen, setPublishConfirmOpen] = React.useState(false);
    const [conflictModalOpen, setConflictModalOpen] = React.useState(false);

    // Pending-state flags so duplicate Save/Publish/Export requests are blocked.
    const [isExporting, setIsExporting] = React.useState(false);

    // Collapsible side panels. Toggling only hides the panels; the definition, selection
    // and unsaved changes are preserved (and a window resize never resets them).
    const [leftPanelOpen, setLeftPanelOpen] = React.useState(true);
    const [rightPanelOpen, setRightPanelOpen] = React.useState(true);

    // On narrow viewports the panels default to closed (and overlay when opened) so the
    // canvas and toolbar actions stay usable. Only the first measurement / an actual
    // breakpoint crossing may reset them; an explicit toggle always wins.
    const isNarrow = useIsNarrowViewport(1023);
    const prevNarrowRef = React.useRef<boolean | null>(null);
    const leftPanelTouchedRef = React.useRef(false);
    const rightPanelTouchedRef = React.useRef(false);
    React.useEffect(() => {
        if (prevNarrowRef.current === isNarrow) return;
        const firstMeasurement = prevNarrowRef.current === null;
        prevNarrowRef.current = isNarrow;
        if (firstMeasurement || !leftPanelTouchedRef.current) setLeftPanelOpen(!isNarrow);
        if (firstMeasurement || !rightPanelTouchedRef.current) setRightPanelOpen(!isNarrow);
    }, [isNarrow]);

    // Unsaved-change tracking. `isDirtyRef` mirrors `isDirty` for use inside event
    // listeners that must not re-subscribe on every keystroke.
    const [isDirty, setIsDirty] = React.useState(false);
    const isDirtyRef = React.useRef(false);
    const [leaveDialogOpen, setLeaveDialogOpen] = React.useState(false);
    const pendingNavRef = React.useRef<string | null>(null);
    const allowNavRef = React.useRef(false);
    // Signature (template id + loaded revision) of the last definition we initialised
    // from, so a background refetch cannot clobber in-progress edits.
    const loadedSignatureRef = React.useRef<string | null>(null);

    const markDirty = React.useCallback(() => {
        if (!isDirtyRef.current) {
            isDirtyRef.current = true;
            setIsDirty(true);
        }
    }, []);

    const clearDirty = React.useCallback(() => {
        isDirtyRef.current = false;
        setIsDirty(false);
    }, []);

    // Initialize definition once template is loaded
    React.useEffect(() => {
        if (!templateData) return;

        const currentVer = templateData.currentVersion;
        const currentVerId = currentVer?.id || templateData.currentVersionSummary?.id || templateData.currentVersionId;
        const signature = `${templateData.id}:${currentVerId ?? 'none'}`;

        // Skip re-initialising when a background refetch returns the same revision while
        // the user has unsaved edits, so the canvas is never silently overwritten.
        if (isDirtyRef.current && loadedSignatureRef.current === signature) {
            return;
        }

        setReportName(templateData.name || 'Untitled Report');
        setReportDescription(templateData.description || '');
        setLastLoadedVersionId(currentVerId);

        const initialDef =
            currentVer?.definitionJson ||
            templateData.publishedVersion?.definitionJson ||
            (templateData as any).definitionJson;

        if (initialDef && initialDef.bands) {
            // Ensure all arrays exist
            const sanitized: ReportDefinition = {
                schemaVersion: initialDef.schemaVersion ?? 1,
                page: initialDef.page ?? {
                    size: 'A4',
                    orientation: 'portrait',
                    margins: { top: 10, right: 10, bottom: 10, left: 10 },
                    maxRowsPerPage: 20,
                },
                dataSources: initialDef.dataSources ?? [{ id: 'stock', sourceId: 'STOCK' }],
                bands: initialDef.bands ?? [],
                elements: initialDef.elements ?? [],
                filters: initialDef.filters ?? [],
                sorting: initialDef.sorting ?? [],
                groups: initialDef.groups ?? [],
                parameters: initialDef.parameters ?? [],
            };
            setDefinition(sanitized);
            setSelectedBandId(sanitized.bands[0]?.id);
        } else {
            const blank = createBlankReportDefinition();
            setDefinition(blank);
            setSelectedBandId(blank.bands[0]?.id);
        }

        loadedSignatureRef.current = signature;
        clearDirty();
    }, [templateData, clearDirty]);

    // Load field metadata for every data source in the definition. Re-runs when the set of
    // sources changes (for example after adding a related source) so field pickers always
    // reflect the backend metadata for the current source.
    const dataSourceSignature = React.useMemo(
        () => (definition?.dataSources || []).map((ds) => ds.sourceId).join('|'),
        [definition?.dataSources],
    );

    // Keep the latest definition reachable from the (stable) metadata loader without
    // re-creating the callback on every keystroke.
    const definitionRef = React.useRef(definition);
    definitionRef.current = definition;

    const loadDataSourceFields = React.useCallback(async () => {
        const sources = definitionRef.current?.dataSources || [];
        const results = await Promise.allSettled(
            sources
                .filter((ds) => !!ds.sourceId)
                .map(async (ds) => {
                    const resp = await getReportDataSourceFn(ds.sourceId);
                    return { sourceId: ds.sourceId, fields: resp.data?.fields || [] };
                }),
        );
        setDataSourceFields((prev) => {
            const next = { ...prev };
            for (const result of results) {
                if (result.status === 'fulfilled') {
                    next[result.value.sourceId] = result.value.fields;
                }
            }
            return next;
        });
    }, []);

    React.useEffect(() => {
        loadDataSourceFields();
    }, [dataSourceSignature, loadDataSourceFields]);

    // Definition updater with history record
    const updateDefinitionWithHistory = React.useCallback(
        (updater: (prev: ReportDefinition) => ReportDefinition) => {
            setDefinition((prev) => {
                if (!prev) return prev;
                const next = updater(prev);
                setHistory((h) => ({
                    past: [...h.past.slice(-20), cloneDefinition(prev)],
                    future: [],
                }));
                return next;
            });
            markDirty();
        },
        [markDirty],
    );

    const handleUndo = () => {
        if (!history.past.length || !definition) return;
        const previous = history.past[history.past.length - 1];
        const newPast = history.past.slice(0, -1);
        setHistory({
            past: newPast,
            future: [cloneDefinition(definition), ...history.future],
        });
        setDefinition(previous);
        markDirty();
    };

    const handleRedo = () => {
        if (!history.future.length || !definition) return;
        const next = history.future[0];
        const newFuture = history.future.slice(1);
        setHistory({
            past: [...history.past, cloneDefinition(definition)],
            future: newFuture,
        });
        setDefinition(next);
        markDirty();
    };

    const handleChangeReportName = React.useCallback(
        (name: string) => {
            setReportName(name);
            markDirty();
        },
        [markDirty],
    );

    // Save changes to BE (PUT /templates/:id). Returns true when the save succeeded so
    // callers (for example the unsaved-changes dialog) can decide whether to navigate.
    const handleSaveDraft = async (): Promise<boolean> => {
        if (!definition) return false;

        const validationError = validateDefinitionForSave(definition);
        if (validationError) {
            notifyReportError(validationError);
            return false;
        }

        try {
            const res = await updateMutation.mutateAsync({
                templateId: reportId,
                name: reportName.trim() || 'Untitled Report',
                description: reportDescription.trim() || undefined,
                expectedCurrentVersionId: lastLoadedVersionId,
                definitionJson: definition,
            });

            const newVerId = res?.data?.currentVersion?.id || res?.data?.currentVersionId;
            if (newVerId) {
                setLastLoadedVersionId(newVerId);
            }
            // Force the next template load to re-initialise from the freshly saved revision.
            loadedSignatureRef.current = null;
            clearDirty();
            toast.dismiss();
            notifyReportSuccess('Draft revision saved successfully.');
            return true;
        } catch (error: any) {
            toast.dismiss();
            if (error?.response?.status === 409) {
                setConflictModalOpen(true);
            } else if (error?.response?.status === 422) {
                notifyReportError(error, 'Invalid layout or oversized template definition.');
            } else {
                notifyReportError(error, 'Failed to save template.');
            }
            // Keep the canvas exactly as it is on failure.
            return false;
        }
    };

    // Publish current revision
    const handlePublishDirect = async () => {
        if (!lastLoadedVersionId) {
            toast.dismiss();
            notifyReportError('Save a draft revision before publishing this report.');
            return;
        }
        try {
            await publishMutation.mutateAsync({
                templateId: reportId,
                versionId: lastLoadedVersionId,
                expectedCurrentVersionId: lastLoadedVersionId,
            });
            toast.dismiss();
            notifyReportSuccess(`Published revision v${templateData?.currentVersion?.version ?? 1} successfully.`);
            setPublishConfirmOpen(false);
            refetch();
        } catch (error: any) {
            const status = error?.response?.status;
            toast.dismiss();
            if (status === 409) {
                setConflictModalOpen(true);
            } else {
                const fallback =
                    status === 403
                        ? 'You do not have permission to publish this report.'
                        : status === 422
                          ? 'This revision cannot be published (invalid layout or limits exceeded).'
                          : status === 400
                            ? 'The revision is not valid and cannot be published.'
                            : 'Failed to publish.';
                notifyReportError(error, fallback);
            }
        }
    };

    // Export the exact unsaved canvas so the file always matches what is on screen.
    const handleExport = async (format: ExportFormat) => {
        if (!definition || isExporting) return;
        setIsExporting(true);
        try {
            await downloadDesignerExport({
                definitionJson: definition,
                name: reportName,
                format,
            });
            const label = format === 'xlsx' ? 'Excel' : format.toUpperCase();
            toast.dismiss();
            notifyReportSuccess(`Exported ${label} successfully`);
        } catch {
            // Handled inside downloadDesignerExport
        } finally {
            setIsExporting(false);
        }
    };

    // ---- Unsaved-change navigation guard ----
    const performNavigation = React.useCallback(
        (url: string) => {
            allowNavRef.current = true;
            pendingNavRef.current = null;
            router.push(url);
        },
        [router],
    );

    const requestLeave = React.useCallback(
        (url: string) => {
            if (!isDirtyRef.current) {
                router.push(url);
                return;
            }
            pendingNavRef.current = url;
            setLeaveDialogOpen(true);
        },
        [router],
    );

    const handleLeaveStay = () => {
        pendingNavRef.current = null;
        setLeaveDialogOpen(false);
    };

    const handleLeaveDiscard = () => {
        const url = pendingNavRef.current || '/report-designer';
        setLeaveDialogOpen(false);
        clearDirty();
        performNavigation(url);
    };

    const handleLeaveSaveAndExit = async () => {
        const url = pendingNavRef.current || '/report-designer';
        const saved = await handleSaveDraft();
        if (!saved) return; // Keep the canvas and the dialog on API failure.
        setLeaveDialogOpen(false);
        performNavigation(url);
    };

    // Warn on full page unload / tab close.
    React.useEffect(() => {
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            if (!isDirtyRef.current) return;
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, []);

    // Warn on client-side route changes triggered anywhere in the app.
    React.useEffect(() => {
        const handleRouteChangeStart = (url: string) => {
            if (allowNavRef.current) {
                allowNavRef.current = false;
                return;
            }
            if (!isDirtyRef.current) return;
            pendingNavRef.current = url;
            setLeaveDialogOpen(true);
            // Abort the in-flight navigation; the dialog decides what happens next.
            router.events.emit('routeChangeError', new Error('Route change aborted'), url);
            throw new Error('Route change aborted');
        };
        router.events.on('routeChangeStart', handleRouteChangeStart);
        return () => router.events.off('routeChangeStart', handleRouteChangeStart);
    }, [router]);

    // Element mutations
    const handleUpdateElement = (
        bandId: string,
        elementId: string,
        updates: Partial<ReportElement>,
    ) => {
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands: prev.bands.map((b) =>
                b.id === bandId
                    ? {
                          ...b,
                          elements: b.elements.map((el) =>
                              el.id === elementId ? { ...el, ...updates } : el,
                          ),
                      }
                    : b,
            ),
        }));
    };

    const handleDeleteElement = (bandId: string, elementId: string) => {
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands: prev.bands.map((b) =>
                b.id === bandId
                    ? {
                          ...b,
                          elements: b.elements.filter((el) => el.id !== elementId),
                      }
                    : b,
            ),
        }));
        if (selectedElementId === elementId) {
            setSelectedElementId(undefined);
        }
    };

    const handleAddElementToBand = (
        bandId: string,
        type: ReportElement['type'],
        extra?: Partial<ReportElement>,
    ) => {
        const newElId = `${type}_${Date.now().toString(36)}`;
        const newEl: ReportElement = {
            id: newElId,
            type,
            x: extra?.x ?? 0,
            y: extra?.y ?? 0,
            width: extra?.width ?? 60,
            height: extra?.height ?? 7,
            fontSize: 10,
            alignment: 'left',
            ...extra,
        };

        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands: prev.bands.map((b) =>
                b.id === bandId ? { ...b, elements: [...b.elements, newEl] } : b,
            ),
        }));
        setSelectedBandId(bandId);
        setSelectedElementId(newElId);
    };

    // Quick add element from toolbar
    const handleToolbarAddElement = (type: ReportElement['type']) => {
        if (!definition || !definition.bands.length) return;
        const targetBand =
            definition.bands.find((b) => b.id === selectedBandId) ||
            definition.bands.find((b) => b.type === 'masterData') ||
            definition.bands[0];

        handleAddElementToBand(targetBand.id, type, {
            text: type === 'text' ? 'New Label' : undefined,
            field:
                type === 'field'
                    ? (() => {
                          const primary = definition.dataSources[0];
                          const bindingId = primary?.id || 'stock';
                          const starter = pickStarterField(primary ? dataSourceFields[primary.sourceId] : undefined);
                          return starter ? `${bindingId}.${starter.id}` : undefined;
                      })()
                    : undefined,
        });
    };

    // Band mutations
    const handleUpdateBand = (bandId: string, updates: Partial<ReportBand>) => {
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands: prev.bands.map((b) => (b.id === bandId ? { ...b, ...updates } : b)),
        }));
    };

    const handleDeleteBand = (bandId: string) => {
        if (!definition || definition.bands.length <= 1) {
            notifyReportError('The report must have at least one band.');
            return;
        }
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands: prev.bands.filter((b) => b.id !== bandId),
        }));
        if (selectedBandId === bandId) {
            setSelectedBandId(undefined);
            setSelectedElementId(undefined);
        }
    };

    const handleAddBand = (type: ReportBand['type']) => {
        const newBandId = `${type}_${Date.now().toString(36)}`;
        const newBand: ReportBand = {
            id: newBandId,
            type,
            height: type === 'reportHeader' ? 15 : 10,
            dataSourceId: type === 'masterData' ? definition?.dataSources[0]?.id : undefined,
            elements: [],
        };
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands: [...prev.bands, newBand],
        }));
        setSelectedBandId(newBandId);
        setSelectedElementId(undefined);
    };

    const handleReorderBand = (fromIndex: number, toIndex: number) => {
        if (!definition) return;
        const bands = [...definition.bands];
        const [moved] = bands.splice(fromIndex, 1);
        bands.splice(toIndex, 0, moved);
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            bands,
        }));
    };

    // Page Settings mutations
    const handleUpdatePage = (updates: Partial<ReportPageConfig>) => {
        updateDefinitionWithHistory((prev) => ({
            ...prev,
            page: {
                ...prev.page,
                ...updates,
            },
        }));
    };

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-neutral-100">
                <Loader2 className="h-6 w-6 animate-spin text-blue-600 mr-2" />
                <span className="text-sm text-neutral-600">Loading report template…</span>
            </div>
        );
    }

    if (isError || !definition) {
        return (
            <div className="flex h-screen w-full flex-col items-center justify-center bg-neutral-50 p-6 text-center">
                <AlertCircle className="h-10 w-10 text-rose-500 mb-2" />
                <h2 className="text-lg font-bold text-neutral-800">Failed to load report</h2>
                <p className="text-sm text-neutral-500 mt-1 max-w-sm">
                    {templateError
                        ? getReportApiErrorMessage(
                              templateError,
                              'This report could not be found or you do not have permission to access it.',
                          )
                        : 'This report could not be found or you do not have permission to access it.'}
                </p>
                <div className="flex items-center gap-2 mt-4">
                    <Button variant="outline" onClick={() => router.push('/report-designer')}>
                        Return to List
                    </Button>
                    <Button onClick={() => refetch()}>Retry</Button>
                </div>
            </div>
        );
    }

    // Prefer the explicit revision summaries the backend returns. A null
    // `publishedVersionSummary` means nothing has been published yet.
    const currentSummary = templateData?.currentVersionSummary;
    const publishedSummary = templateData?.publishedVersionSummary;

    const isPublished =
        Boolean(
            publishedSummary ||
                templateData?.publishedVersionId ||
                templateData?.publishedVersion,
        ) && templateData?.status !== 'ARCHIVED';

    const currentRevision =
        currentSummary?.version ??
        templateData?.currentVersion?.version ??
        templateData?.currentRevision ??
        1;
    const publishedRevision =
        publishedSummary?.version ??
        templateData?.publishedVersion?.version ??
        templateData?.publishedRevision;

    return (
        <div className="flex flex-col h-screen w-full overflow-hidden bg-neutral-100">
            {/* Top Toolbar */}
            <DesignerToolbar
                reportName={reportName}
                onChangeReportName={handleChangeReportName}
                reportCode={templateData?.code}
                isPublished={isPublished}
                currentRevision={currentRevision}
                publishedRevision={publishedRevision}
                isSaving={updateMutation.isPending}
                isPublishing={publishMutation.isPending}
                isExporting={isExporting}
                hasUnsavedChanges={isDirty}
                onBack={() => requestLeave('/report-designer')}
                onSaveDraft={handleSaveDraft}
                onOpenPreview={() => setPreviewOpen(true)}
                onOpenPublish={() => setPublishConfirmOpen(true)}
                onOpenVersions={() => setVersionsOpen(true)}
                onOpenRun={() => setRunOpen(true)}
                onExport={handleExport}
                zoomPercent={zoomPercent}
                onChangeZoom={setZoomPercent}
                canUndo={history.past.length > 0}
                canRedo={history.future.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onAddElement={handleToolbarAddElement}
                onAddBand={handleAddBand}
                canUpdate={permissions.canUpdate}
                canPublish={permissions.canPublish}
                canExport={permissions.canExport}
                leftPanelOpen={leftPanelOpen}
                rightPanelOpen={rightPanelOpen}
                onToggleLeftPanel={() => {
                    leftPanelTouchedRef.current = true;
                    setLeftPanelOpen((v) => !v);
                }}
                onToggleRightPanel={() => {
                    rightPanelTouchedRef.current = true;
                    setRightPanelOpen((v) => !v);
                }}
            />

            {/* Three-Panel Body */}
            <div className="relative flex flex-1 overflow-hidden">
                {/* Left Panel: Data & Fields Explorer */}
                {leftPanelOpen && (
                    <>
                        {isNarrow && (
                            <div
                                className="absolute inset-0 z-20 bg-black/30"
                                onClick={() => {
                                    leftPanelTouchedRef.current = true;
                                    setLeftPanelOpen(false);
                                }}
                                aria-hidden="true"
                            />
                        )}
                        <div
                            className={cn(
                                'h-full overflow-hidden border-r border-neutral-200 bg-white',
                                isNarrow
                                    ? 'absolute inset-y-0 left-0 z-30 w-72 max-w-[85vw] shadow-xl'
                                    : 'relative w-72 shrink-0',
                            )}
                        >
                        <DataTreePanel
                            definition={definition}
                            onChangeDefinition={updateDefinitionWithHistory}
                            filterOperators={capabilitiesQuery.data?.filterOperators}
                            controlledFunctions={capabilitiesQuery.data?.controlledFunctions}
                            dataSourceFields={dataSourceFields}
                            onRefreshMetadata={loadDataSourceFields}
                            onAddFieldToCanvas={(fullFieldId, label) => {
                                const targetBand =
                                    definition.bands.find((b) => b.id === selectedBandId) ||
                                    definition.bands.find((b) => b.type === 'masterData') ||
                                    definition.bands[0];
                                if (targetBand) {
                                    handleAddElementToBand(targetBand.id, 'field', {
                                        field: fullFieldId,
                                        width: 70,
                                        height: 7,
                                        wordWrap: true,
                                    });
                                }
                            }}
                        />
                        </div>
                    </>
                )}

                {/* Centre Canvas */}
                <ReportCanvas
                    definition={definition}
                    zoomPercent={zoomPercent}
                    selectedBandId={selectedBandId}
                    selectedElementId={selectedElementId}
                    onSelectBand={(bandId) => {
                        setSelectedBandId(bandId);
                        setSelectedElementId(undefined);
                    }}
                    onSelectElement={(bandId, elementId) => {
                        setSelectedBandId(bandId);
                        setSelectedElementId(elementId);
                    }}
                    onSelectPage={() => {
                        setSelectedBandId(undefined);
                        setSelectedElementId(undefined);
                    }}
                    onUpdateElement={handleUpdateElement}
                    onAddElementToBand={handleAddElementToBand}
                    onDeleteBand={handleDeleteBand}
                    onReorderBand={handleReorderBand}
                />

                {/* Right Panel: Properties Inspector */}
                {rightPanelOpen && (
                    <>
                        {isNarrow && (
                            <div
                                className="absolute inset-0 z-20 bg-black/30"
                                onClick={() => {
                                    rightPanelTouchedRef.current = true;
                                    setRightPanelOpen(false);
                                }}
                                aria-hidden="true"
                            />
                        )}
                        <div
                            className={cn(
                                'h-full overflow-hidden border-l border-neutral-200 bg-white',
                                isNarrow
                                    ? 'absolute inset-y-0 right-0 z-30 w-80 max-w-[85vw] shadow-xl'
                                    : 'relative w-80 shrink-0',
                            )}
                        >
                        <ObjectInspectorPanel
                            definition={definition}
                            selectedBandId={selectedBandId}
                            selectedElementId={selectedElementId}
                            onUpdateElement={handleUpdateElement}
                            onDeleteElement={handleDeleteElement}
                            onUpdateBand={handleUpdateBand}
                            onDeleteBand={handleDeleteBand}
                            onUpdatePage={handleUpdatePage}
                            controlledFunctions={capabilitiesQuery.data?.controlledFunctions}
                            dataSourceFields={dataSourceFields}
                        />
                        </div>
                    </>
                )}
            </div>

            {/* Modal: Live Designer Preview */}
            {previewOpen && (
                <ReportPreviewDialog
                    open={previewOpen}
                    onOpenChange={setPreviewOpen}
                    templateId={reportId}
                    reportName={reportName}
                    mode="DESIGNER_PREVIEW"
                    definitionJson={definition}
                    canExport={permissions.canExport}
                    dataSourceFields={dataSourceFields}
                />
            )}

            {/* Modal: Published Run */}
            {runOpen && (
                <ReportPreviewDialog
                    open={runOpen}
                    onOpenChange={setRunOpen}
                    templateId={reportId}
                    reportName={reportName}
                    mode="PUBLISHED_RUN"
                    canExport={permissions.canExport}
                    dataSourceFields={dataSourceFields}
                />
            )}

            {/* Modal: Revision History & Rollback */}
            {versionsOpen && (
                <ReportVersionsDialog
                    open={versionsOpen}
                    onOpenChange={setVersionsOpen}
                    templateId={reportId}
                    reportName={reportName}
                    currentVersionId={currentSummary?.id ?? lastLoadedVersionId}
                    publishedVersionId={publishedSummary?.id ?? templateData?.publishedVersionId}
                    canPublish={permissions.canPublish}
                    onVersionPublishedOrRolledBack={refetch}
                />
            )}

            {/* Confirmation: Publish Current Revision */}
            <Dialog open={publishConfirmOpen} onOpenChange={setPublishConfirmOpen}>
                <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-emerald-700">Publish Revision?</DialogTitle>
                        <DialogDescription className="pt-2 text-sm text-neutral-600">
                            Publish this revision? Users will run this version of the report.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 gap-2">
                        <Button variant="outline" onClick={() => setPublishConfirmOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-emerald-600 hover:bg-emerald-700 text-white"
                            onClick={handlePublishDirect}
                            disabled={publishMutation.isPending}
                        >
                            {publishMutation.isPending ? 'Publishing…' : 'Confirm Publish'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* 409 Conflict Dialog: Offer Reload/Review */}
            <Dialog open={conflictModalOpen} onOpenChange={setConflictModalOpen}>
                <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-amber-700 flex items-center gap-2">
                            <AlertCircle className="h-5 w-5" />
                            Report Conflict (409)
                        </DialogTitle>
                        <DialogDescription className="pt-2 text-sm text-neutral-600">
                            This report changed. Reload and review your changes before saving again.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 gap-2">
                        <Button variant="outline" onClick={() => setConflictModalOpen(false)}>
                            Keep Editing Canvas
                        </Button>
                        <Button
                            className="bg-amber-600 hover:bg-amber-700 text-white"
                            onClick={() => {
                                setConflictModalOpen(false);
                                refetch();
                            }}
                        >
                            Reload Latest Draft
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Unsaved Changes Dialog: Save / Discard / Stay */}
            <Dialog open={leaveDialogOpen} onOpenChange={(open) => !open && handleLeaveStay()}>
                <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-amber-700 flex items-center gap-2">
                            <AlertCircle className="h-5 w-5" />
                            Unsaved Changes
                        </DialogTitle>
                        <DialogDescription className="pt-2 text-sm text-neutral-600">
                            You have unsaved changes to this report. Save them before leaving, discard them, or stay
                            on this page.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="mt-4 gap-2">
                        <Button variant="outline" onClick={handleLeaveStay}>
                            Stay
                        </Button>
                        <Button
                            variant="outline"
                            className="text-rose-600 border-rose-200 hover:bg-rose-50"
                            onClick={handleLeaveDiscard}
                        >
                            Discard Changes
                        </Button>
                        {permissions.canUpdate && (
                            <Button
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={handleLeaveSaveAndExit}
                                disabled={updateMutation.isPending}
                            >
                                {updateMutation.isPending ? 'Saving…' : 'Save & Leave'}
                            </Button>
                        )}
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
