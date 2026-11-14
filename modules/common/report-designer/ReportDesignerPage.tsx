'use client';

import * as React from 'react';
import { useRouter } from 'next/router';
import {
    useGetReportTemplate,
    useUpdateReportTemplate,
    usePublishReportTemplate,
    useReportCapabilities,
    downloadReportExport,
    createBlankReportDefinition,
    getReportDataSourceFn,
    pickStarterField,
    type ReportDefinition,
    type ReportBand,
    type ReportElement,
    type ReportField,
    type ReportPageConfig,
} from '@/api-queries/report-designer';
import { useReportDesignerPermissions } from './use-report-designer-permissions';
import { DesignerToolbar } from './DesignerToolbar';
import { DataTreePanel } from './DataTreePanel';
import { ReportCanvas } from './ReportCanvas';
import { ObjectInspectorPanel } from './ObjectInspectorPanel';
import { ReportPreviewDialog } from './ReportPreviewDialog';
import { ReportVersionsDialog } from './ReportVersionsDialog';
import { cloneDefinition } from './report-designer';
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

export default function ReportDesignerPage({ reportId }: ReportDesignerPageProps) {
    const router = useRouter();
    const permissions = useReportDesignerPermissions();
    const capabilitiesQuery = useReportCapabilities();

    // Fetch template in DRAFT mode
    const {
        data: templateResp,
        isLoading,
        isError,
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

    // Initialize definition once template is loaded
    React.useEffect(() => {
        if (templateData) {
            setReportName(templateData.name || 'Untitled Report');
            setReportDescription(templateData.description || '');

            const currentVer = templateData.currentVersion;
            const currentVerId = currentVer?.id || templateData.currentVersionId;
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
        }
    }, [templateData]);

    // Load field metadata for every data source in the definition. Re-runs when the set of
    // sources changes (for example after adding a related source) so field pickers always
    // reflect the backend metadata for the current source.
    const dataSourceSignature = React.useMemo(
        () => (definition?.dataSources || []).map((ds) => ds.sourceId).join('|'),
        [definition?.dataSources],
    );

    React.useEffect(() => {
        const sources = definition?.dataSources || [];
        sources.forEach((ds) => {
            if (!ds.sourceId) return;
            getReportDataSourceFn(ds.sourceId)
                .then((resp) => {
                    setDataSourceFields((prev) => ({
                        ...prev,
                        [ds.sourceId]: resp.data?.fields || [],
                    }));
                })
                .catch(() => {});
        });
    }, [dataSourceSignature]);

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
        },
        [],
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
    };

    // Save changes to BE (PUT /templates/:id)
    const handleSaveDraft = async () => {
        if (!definition) return;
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
            toast.success('Draft revision saved successfully.');
        } catch (error: any) {
            if (error?.response?.status === 409) {
                setConflictModalOpen(true);
            } else if (error?.response?.status === 422) {
                toast.error(error?.response?.data?.message || 'Invalid layout or oversized template definition.');
            } else {
                toast.error(error?.response?.data?.message || error.message || 'Failed to save template.');
            }
        }
    };

    // Publish current revision
    const handlePublishDirect = async () => {
        if (!lastLoadedVersionId) return;
        try {
            await publishMutation.mutateAsync({
                templateId: reportId,
                versionId: lastLoadedVersionId,
                expectedCurrentVersionId: lastLoadedVersionId,
            });
            toast.success(`Published revision v${templateData?.currentVersion?.version ?? 1}.`);
            setPublishConfirmOpen(false);
            refetch();
        } catch (error: any) {
            if (error?.response?.status === 409) {
                setConflictModalOpen(true);
            } else {
                toast.error(error?.response?.data?.message || error.message || 'Failed to publish.');
            }
        }
    };

    // Export handler
    const handleExport = async (format: 'pdf' | 'xlsx') => {
        try {
            await downloadReportExport({
                templateId: reportId,
                format,
                mode: 'DRAFT',
                fileName: `${reportName.replace(/[^a-zA-Z0-9_-]/g, '_')}-Draft.${format}`,
            });
            toast.success(`Exported draft ${format.toUpperCase()}`);
        } catch {
            // Handled inside downloadReportExport
        }
    };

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
            toast.error('The report must have at least one band.');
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
                    This report could not be found or you do not have permission to access it.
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

    const isPublished =
        Boolean(templateData?.publishedVersionId || templateData?.publishedVersion) &&
        templateData?.status !== 'ARCHIVED';

    const currentRevision =
        templateData?.currentVersion?.version ?? templateData?.currentRevision ?? 1;
    const publishedRevision =
        templateData?.publishedVersion?.version ?? templateData?.publishedRevision;

    return (
        <div className="flex flex-col h-screen w-full overflow-hidden bg-neutral-100">
            {/* Top Toolbar */}
            <DesignerToolbar
                reportName={reportName}
                onChangeReportName={setReportName}
                reportCode={templateData?.code}
                isPublished={isPublished}
                currentRevision={currentRevision}
                publishedRevision={publishedRevision}
                isSaving={updateMutation.isPending}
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
            />

            {/* Three-Panel Body */}
            <div className="flex flex-1 overflow-hidden">
                {/* Left Panel: Data & Fields Explorer */}
                <div className="w-72 shrink-0 h-full overflow-hidden">
                    <DataTreePanel
                        definition={definition}
                        onChangeDefinition={updateDefinitionWithHistory}
                        filterOperators={capabilitiesQuery.data?.filterOperators}
                        controlledFunctions={capabilitiesQuery.data?.controlledFunctions}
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
                <div className="w-80 shrink-0 h-full overflow-hidden">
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
                />
            )}

            {/* Modal: Revision History & Rollback */}
            {versionsOpen && (
                <ReportVersionsDialog
                    open={versionsOpen}
                    onOpenChange={setVersionsOpen}
                    templateId={reportId}
                    reportName={reportName}
                    currentVersionId={lastLoadedVersionId}
                    publishedVersionId={templateData?.publishedVersionId}
                    canPublish={permissions.canPublish}
                    onVersionPublishedOrRolledBack={refetch}
                />
            )}

            {/* Confirmation: Publish Current Revision */}
            <Dialog open={publishConfirmOpen} onOpenChange={setPublishConfirmOpen}>
                <DialogContent className="max-w-md">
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
                <DialogContent className="max-w-md">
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
        </div>
    );
}
