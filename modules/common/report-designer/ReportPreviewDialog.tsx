'use client';

import * as React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useDesignerPreview,
    usePreviewReportTemplate,
    useRunReportTemplate,
    downloadReportExport,
    downloadDesignerExport,
    type ReportDefinition,
    type ReportParameter,
    type ReportExecutionResult,
    type ExportFormat,
} from '@/api-queries/report-designer';
import { toast } from 'sonner';
import {
    Loader2,
    Play,
    FileSpreadsheet,
    FileText,
    ChevronLeft,
    ChevronRight,
    Filter,
    Layers,
    Printer,
    AlertCircle,
    FileDown,
} from 'lucide-react';
import { mmToPx, getPageDimensionsMm } from './report-designer';

export type PreviewDialogMode = 'DESIGNER_PREVIEW' | 'DRAFT_PREVIEW' | 'PUBLISHED_RUN';

interface ReportPreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    templateId?: string;
    reportName: string;
    mode: PreviewDialogMode;
    definitionJson?: ReportDefinition;
    canExport?: boolean;
}

/** Normalises the BE `rendered` payload into a list of printable pages. */
function normalizeRenderedPages(result: ReportExecutionResult | null): any[] {
    const rendered: any = result?.rendered;
    if (!rendered) return [];
    if (Array.isArray(rendered.pages) && rendered.pages.length > 0) return rendered.pages;
    if (rendered.page) return [rendered.page];
    if (Array.isArray(rendered.bands) && rendered.bands.length > 0) return [{ bands: rendered.bands }];
    return [];
}

/** Resolves the printable text for a single rendered element. */
function resolveRenderedElementText(el: any): string {
    if (!el || typeof el !== 'object') return '';
    if (el.value !== undefined && el.value !== null && typeof el.value !== 'object') {
        return String(el.value);
    }
    if (el.type === 'field') return el.value != null ? String(el.value) : `[${el.field || 'unbound.field'}]`;
    if (el.type === 'expression') {
        return el.value != null
            ? String(el.value)
            : `[${el.expression?.name || 'EXPR'}(${el.expression?.args?.[0]?.field || ''})]`;
    }
    if (el.type === 'text') return el.text || '';
    if (el.type === 'table') return el.value != null ? String(el.value) : 'Table Data';
    return el.text || '';
}

const PRINT_ZOOM = 80;

/**
 * Print Preview tab. Renders the resolved `rendered.pages` from the backend (page
 * geometry + element values) so the user sees the exact layout that will be printed,
 * separate from the raw data grid.
 */
function PrintPreviewPane({ result }: { result: ReportExecutionResult | null }) {
    const pages = React.useMemo(() => normalizeRenderedPages(result), [result]);
    const pageConfig = result?.definition?.page;
    const dims = React.useMemo(() => getPageDimensionsMm(pageConfig), [pageConfig]);

    if (pages.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center text-neutral-500 text-sm">
                <Printer className="h-8 w-8 text-neutral-300 mb-2" />
                <p className="font-medium text-neutral-700">No layout preview available</p>
                <p className="text-xs text-neutral-400 mt-1">
                    Run the preview to generate the printable layout, or check the Data Preview tab.
                </p>
            </div>
        );
    }

    const pageWidthPx = mmToPx(dims.width, PRINT_ZOOM);
    const pageHeightPx = mmToPx(dims.height, PRINT_ZOOM);
    const marginPx = {
        top: mmToPx(pageConfig?.margins?.top ?? 10, PRINT_ZOOM),
        right: mmToPx(pageConfig?.margins?.right ?? 10, PRINT_ZOOM),
        bottom: mmToPx(pageConfig?.margins?.bottom ?? 10, PRINT_ZOOM),
        left: mmToPx(pageConfig?.margins?.left ?? 10, PRINT_ZOOM),
    };

    return (
        <div className="h-full overflow-auto bg-neutral-200/90 flex flex-col items-center py-6 gap-6">
            {pages.map((page, pageIdx) => {
                const bands: any[] = Array.isArray(page?.bands) ? page.bands : [];
                return (
                    <div
                        key={pageIdx}
                        className="bg-white shadow-xl border border-neutral-300 relative flex flex-col"
                        style={{
                            width: pageWidthPx,
                            minHeight: pageHeightPx,
                            paddingTop: marginPx.top,
                            paddingBottom: marginPx.bottom,
                            paddingLeft: marginPx.left,
                            paddingRight: marginPx.right,
                        }}
                    >
                        <div className="absolute top-1 right-2 text-[9px] text-neutral-400 font-mono">
                            Page {pageIdx + 1} / {pages.length}
                        </div>
                        {bands.length === 0 ? (
                            <div className="flex-1 flex items-center justify-center text-xs text-neutral-400">
                                Empty page
                            </div>
                        ) : (
                            bands.map((band, bandIdx) => {
                                const bandHeightPx = mmToPx(band?.height ?? 10, PRINT_ZOOM);
                                const elements: any[] = Array.isArray(band?.elements) ? band.elements : [];
                                return (
                                    <div
                                        key={bandIdx}
                                        className="relative w-full border-b border-dashed border-neutral-200"
                                        style={{ height: bandHeightPx }}
                                    >
                                        {elements.map((el, elIdx) => {
                                            const text = resolveRenderedElementText(el);
                                            if (!text) return null;
                                            return (
                                                <div
                                                    key={el?.id || elIdx}
                                                    className="absolute flex items-center overflow-hidden"
                                                    style={{
                                                        left: mmToPx(el?.x ?? 0, PRINT_ZOOM),
                                                        top: mmToPx(el?.y ?? 0, PRINT_ZOOM),
                                                        width: mmToPx(el?.width ?? 60, PRINT_ZOOM),
                                                        height: mmToPx(el?.height ?? 7, PRINT_ZOOM),
                                                        fontSize: ((el?.fontSize || 10) * PRINT_ZOOM) / 100,
                                                        fontWeight: el?.bold ? 'bold' : 'normal',
                                                        fontStyle: el?.italic ? 'italic' : 'normal',
                                                        justifyContent:
                                                            el?.alignment === 'center'
                                                                ? 'center'
                                                                : el?.alignment === 'right'
                                                                  ? 'flex-end'
                                                                  : 'flex-start',
                                                        textAlign: el?.alignment || 'left',
                                                        border: el?.border ? '1px solid #171717' : undefined,
                                                    }}
                                                >
                                                    <span className="px-1 truncate w-full">{text}</span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                );
                            })
                        )}
                    </div>
                );
            })}
        </div>
    );
}

export function ReportPreviewDialog({
    open,
    onOpenChange,
    templateId,
    reportName,
    mode,
    definitionJson,
    canExport = true,
}: ReportPreviewDialogProps) {
    const designerPreviewMutation = useDesignerPreview();
    const draftPreviewMutation = usePreviewReportTemplate();
    const publishedRunMutation = useRunReportTemplate();

    const limit = 50;
    const [offset, setOffset] = React.useState(0);
    const [parameterValues, setParameterValues] = React.useState<Record<string, any>>({});
    const [filterOverrides, setFilterOverrides] = React.useState<Record<string, any>>({});
    const [viewMode, setViewMode] = React.useState<'data' | 'print'>('data');

    const [result, setResult] = React.useState<ReportExecutionResult | null>(null);
    const [error, setError] = React.useState<string | null>(null);
    const [isExporting, setIsExporting] = React.useState(false);

    // Declared parameters / filters for the runtime inputs. Prefer the live canvas
    // definition, then fall back to the definition returned with the last execution.
    const declaredParameters = React.useMemo<ReportParameter[]>(() => {
        return definitionJson?.parameters ?? result?.definition?.parameters ?? [];
    }, [definitionJson, result]);

    const declaredFilters = React.useMemo(() => {
        return definitionJson?.filters ?? result?.definition?.filters ?? [];
    }, [definitionJson, result]);

    const buildInitialParams = React.useCallback((params: ReportParameter[]): Record<string, any> => {
        const initial: Record<string, any> = {};
        for (const param of params) {
            if (param.defaultValue !== undefined && param.defaultValue !== null) {
                initial[param.id] = param.defaultValue;
            } else if (param.type === 'number') {
                initial[param.id] = 0;
            } else if (param.type === 'boolean') {
                initial[param.id] = false;
            } else {
                initial[param.id] = '';
            }
        }
        return initial;
    }, []);

    const executeRun = async (
        currentOffset = offset,
        currentLimit = limit,
        overrides?: { parameters?: Record<string, any>; filters?: Record<string, any> },
    ) => {
        const params = overrides?.parameters ?? parameterValues;
        const filters = overrides?.filters ?? filterOverrides;
        setError(null);
        try {
            if (mode === 'DESIGNER_PREVIEW') {
                if (!definitionJson) {
                    toast.error('No definition available to preview.');
                    return;
                }
                const res = await designerPreviewMutation.mutateAsync({
                    definitionJson,
                    parameters: params,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
            } else if (mode === 'DRAFT_PREVIEW') {
                if (!templateId) return;
                const res = await draftPreviewMutation.mutateAsync({
                    templateId,
                    mode: 'DRAFT',
                    parameters: params,
                    filters: Object.keys(filters).length ? filters : undefined,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
            } else {
                if (!templateId) return;
                const res = await publishedRunMutation.mutateAsync({
                    templateId,
                    parameters: params,
                    filters: Object.keys(filters).length ? filters : undefined,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
            }
        } catch (error: any) {
            const status = error?.response?.status;
            let message: string;
            if (status === 409) {
                message = 'Publish required: No published version exists for this report yet.';
            } else if (status === 422) {
                message = error?.response?.data?.message || 'Report query or relationship exceeds limits.';
            } else {
                message = error?.response?.data?.message || error.message || 'Failed to execute report.';
            }
            // A failed request must never render as "No data returned".
            setError(message);
            toast.error(message);
        }
    };

    // Reset state and auto-run exactly once each time the dialog opens. The reset is
    // deliberately decoupled from `declaredParameters` (which can change after the first
    // result) so a run is never cleared by its own response.
    const prevOpenRef = React.useRef(false);
    React.useEffect(() => {
        if (open && !prevOpenRef.current) {
            const initialParams = buildInitialParams(definitionJson?.parameters ?? []);
            setOffset(0);
            setParameterValues(initialParams);
            setFilterOverrides({});
            setResult(null);
            setError(null);
            setViewMode('data');
            executeRun(0, limit, { parameters: initialParams, filters: {} });
        }
        prevOpenRef.current = open;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    // Seed any parameter inputs the backend declares once the first execution returns
    // (published runs have no local definition). Never clears an existing value.
    React.useEffect(() => {
        if (!open) return;
        const resolved = definitionJson?.parameters ?? result?.definition?.parameters ?? [];
        if (resolved.length === 0) return;
        setParameterValues((prev) => {
            let changed = false;
            const next = { ...prev };
            for (const p of resolved) {
                if (!(p.id in next)) {
                    next[p.id] = buildInitialParams([p])[p.id];
                    changed = true;
                }
            }
            return changed ? next : prev;
        });
    }, [open, definitionJson, result, buildInitialParams]);

    const isRunning =
        designerPreviewMutation.isPending ||
        draftPreviewMutation.isPending ||
        publishedRunMutation.isPending;

    const rows = React.useMemo(() => {
        return result?.rows ?? [];
    }, [result]);

    const columns = React.useMemo(() => {
        if (!rows.length) return [];
        // Flatten nested keys if any, or use top level keys
        const first = rows[0];
        const cols: string[] = [];
        for (const [key, val] of Object.entries(first)) {
            if (val && typeof val === 'object' && !Array.isArray(val)) {
                for (const subKey of Object.keys(val)) {
                    cols.push(`${key}.${subKey}`);
                }
            } else {
                cols.push(key);
            }
        }
        return cols;
    }, [rows]);

    const getCellValue = (row: any, colPath: string) => {
        if (!row) return '—';
        if (colPath.includes('.')) {
            const [parent, child] = colPath.split('.');
            return row[parent]?.[child] ?? '—';
        }
        const val = row[colPath];
        if (val === null || val === undefined) return '—';
        if (typeof val === 'boolean') return val ? 'Yes' : 'No';
        if (typeof val === 'object') return JSON.stringify(val);
        return String(val);
    };

    const totalRows = result?.pagination?.totalRows ?? rows.length;
    const hasMore = result?.pagination?.hasMore ?? (offset + limit < totalRows);

    // Any parameter / filter change invalidates the current page window, so reset to page 1.
    const handleParameterChange = (id: string, value: any) => {
        setParameterValues((prev) => ({ ...prev, [id]: value }));
        setOffset(0);
    };

    const handleFilterChange = (id: string, value: any) => {
        setFilterOverrides((prev) => ({ ...prev, [id]: value }));
        setOffset(0);
    };

    const handleNextPage = () => {
        if (!hasMore) return;
        const next = offset + limit;
        setOffset(next);
        executeRun(next, limit);
    };

    const handlePrevPage = () => {
        if (offset <= 0) return;
        const prev = Math.max(0, offset - limit);
        setOffset(prev);
        executeRun(prev, limit);
    };

    const handleExport = async (format: ExportFormat) => {
        setIsExporting(true);
        try {
            if (mode === 'DESIGNER_PREVIEW') {
                // Export the exact unsaved canvas so the file matches what is on screen.
                if (!definitionJson) {
                    toast.error('No design available to export.');
                    return;
                }
                await downloadDesignerExport({
                    definitionJson,
                    name: reportName,
                    format,
                    parameters: parameterValues,
                    filters: filterOverrides,
                });
            } else {
                if (!templateId) {
                    toast.error('Save the template first to export.');
                    return;
                }
                await downloadReportExport({
                    templateId,
                    format,
                    parameters: parameterValues,
                    filters: filterOverrides,
                    mode: mode === 'DRAFT_PREVIEW' ? 'DRAFT' : 'PUBLISHED',
                    fileName: `${reportName.replace(/[^a-zA-Z0-9_-]/g, '_')}.${format}`,
                });
            }
            toast.success(`Exported ${format.toUpperCase()} successfully.`);
        } catch {
            // Handled inside the export helpers
        } finally {
            setIsExporting(false);
        }
    };

    const modeTitle =
        mode === 'DESIGNER_PREVIEW'
            ? 'Designer Live Preview'
            : mode === 'DRAFT_PREVIEW'
              ? 'Saved Draft Preview'
              : 'Execute Published Report';

    // Designer preview exports the live canvas, so it does not need a saved template id.
    const canExportNow = canExport && (mode === 'DESIGNER_PREVIEW' ? !!definitionJson : !!templateId);

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col p-6">
                <DialogHeader>
                    <div className="flex items-center justify-between pr-6">
                        <div className="flex items-center gap-2">
                            <Layers className="h-5 w-5 text-blue-600" />
                            <DialogTitle>
                                {modeTitle} — {reportName}
                            </DialogTitle>
                        </div>
                        <Badge
                            variant={mode === 'PUBLISHED_RUN' ? 'default' : 'outline'}
                            className={
                                mode === 'PUBLISHED_RUN'
                                    ? 'bg-emerald-600 text-white'
                                    : 'border-blue-400 text-blue-700'
                            }
                        >
                            {mode === 'PUBLISHED_RUN' ? 'PUBLISHED RUN' : 'PREVIEW MODE'}
                        </Badge>
                    </div>
                    <DialogDescription>
                        {mode === 'PUBLISHED_RUN'
                            ? 'Running against published report definition with runtime parameters.'
                            : 'Previewing layout, expressions, totals and pagination.'}
                    </DialogDescription>
                </DialogHeader>

                {/* Parameters & Filters Bar */}
                {(declaredParameters.length > 0 || declaredFilters.length > 0) && (
                    <div className="p-3 bg-neutral-50 border rounded-md space-y-2">
                        <div className="text-xs font-semibold text-neutral-700 flex items-center gap-1.5">
                            <Filter className="h-3.5 w-3.5 text-neutral-500" />
                            Runtime Parameters & Filters
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {declaredParameters.map((param) => (
                                <div key={param.id} className="space-y-1">
                                    <Label className="text-xs text-neutral-600">
                                        {param.id}
                                        {param.required && <span className="text-red-500 ml-0.5">*</span>}
                                    </Label>
                                    <Input
                                        className="h-8 text-xs bg-white"
                                        placeholder={`Enter ${param.id}`}
                                        value={parameterValues[param.id] ?? ''}
                                        onChange={(e) => handleParameterChange(param.id, e.target.value)}
                                    />
                                </div>
                            ))}
                            {declaredFilters.map((filt) => (
                                <div key={filt.id} className="space-y-1">
                                    <Label className="text-xs text-neutral-600 truncate block" title={filt.field}>
                                        {filt.field} ({filt.operator})
                                    </Label>
                                    <Input
                                        className="h-8 text-xs bg-white"
                                        placeholder="Filter value"
                                        value={filterOverrides[filt.id] ?? ''}
                                        onChange={(e) => handleFilterChange(filt.id, e.target.value)}
                                    />
                                </div>
                            ))}
                        </div>
                        <div className="flex justify-end pt-1">
                            <Button
                                size="sm"
                                className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => executeRun(0, limit)}
                                disabled={isRunning}
                            >
                                <Play className="h-3 w-3 mr-1" />
                                {isRunning ? 'Executing…' : 'Apply & Run'}
                            </Button>
                        </div>
                    </div>
                )}

                {/* Data Preview / Print Preview */}
                <Tabs
                    value={viewMode}
                    onValueChange={(v: any) => setViewMode(v)}
                    className="flex-1 flex flex-col overflow-hidden my-2"
                >
                    <TabsList className="h-8 bg-neutral-100 w-fit">
                        <TabsTrigger value="data" className="text-xs h-7 px-3">
                            Data Preview
                        </TabsTrigger>
                        <TabsTrigger value="print" className="text-xs h-7 px-3">
                            <Printer className="h-3.5 w-3.5 mr-1.5" />
                            Print Preview
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="data" className="flex-1 overflow-hidden m-0 mt-2">
                        <div className="h-full overflow-auto border rounded-md bg-white min-h-[260px]">
                            {isRunning ? (
                                <div className="flex flex-col items-center justify-center h-full p-12">
                                    <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-2" />
                                    <span className="text-sm text-neutral-500">
                                        Resolving data and calculating totals…
                                    </span>
                                </div>
                            ) : error ? (
                                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                                    <AlertCircle className="h-8 w-8 text-rose-500 mb-2" />
                                    <p className="font-medium text-rose-700 text-sm">Report could not be executed</p>
                                    <p className="text-xs text-neutral-500 mt-1 max-w-md">{error}</p>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="mt-3 h-7 text-xs"
                                        onClick={() => executeRun(offset, limit)}
                                    >
                                        Retry
                                    </Button>
                                </div>
                            ) : rows.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full p-8 text-center text-neutral-500 text-sm">
                                    <p className="font-medium text-neutral-700">No matching records</p>
                                    <p className="text-xs text-neutral-400 mt-1">
                                        Check parameters or filters, or verify that the selected data source contains
                                        records.
                                    </p>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader className="bg-neutral-100 sticky top-0 z-10">
                                        <TableRow>
                                            <TableHead className="w-12 text-center text-xs">#</TableHead>
                                            {columns.map((col) => (
                                                <TableHead
                                                    key={col}
                                                    className="text-xs font-semibold whitespace-nowrap"
                                                >
                                                    {col}
                                                </TableHead>
                                            ))}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rows.map((row, idx) => (
                                            <TableRow key={idx} className="hover:bg-neutral-50">
                                                <TableCell className="text-center text-xs text-neutral-400">
                                                    {offset + idx + 1}
                                                </TableCell>
                                                {columns.map((col) => (
                                                    <TableCell
                                                        key={col}
                                                        className="text-xs text-neutral-800 whitespace-nowrap"
                                                    >
                                                        {getCellValue(row, col)}
                                                    </TableCell>
                                                ))}
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="print" className="flex-1 overflow-hidden m-0 mt-2">
                        <div className="h-full overflow-hidden border rounded-md bg-neutral-200/90 min-h-[260px]">
                            {isRunning ? (
                                <div className="flex flex-col items-center justify-center h-full p-12">
                                    <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-2" />
                                    <span className="text-sm text-neutral-500">Rendering printable layout…</span>
                                </div>
                            ) : error ? (
                                <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                                    <AlertCircle className="h-8 w-8 text-rose-500 mb-2" />
                                    <p className="font-medium text-rose-700 text-sm">Layout could not be rendered</p>
                                    <p className="text-xs text-neutral-500 mt-1 max-w-md">{error}</p>
                                </div>
                            ) : (
                                <PrintPreviewPane result={result} />
                            )}
                        </div>
                    </TabsContent>
                </Tabs>

                {/* Rendered Summary Totals if provided */}
                {result?.rendered?.totals && Object.keys(result.rendered.totals).length > 0 && (
                    <div className="flex items-center gap-4 px-3 py-1.5 bg-neutral-100 border rounded text-xs">
                        <span className="font-semibold text-neutral-700">Calculated Totals:</span>
                        {Object.entries(result.rendered.totals).map(([key, val]) => (
                            <span key={key} className="text-neutral-600">
                                <strong className="text-neutral-800">{key}:</strong> {String(val)}
                            </span>
                        ))}
                    </div>
                )}

                {/* Pagination & Export Bar */}
                <div className="flex items-center justify-between mt-2 pt-2 border-t">
                    <div className="flex items-center gap-3 text-xs text-neutral-500">
                        <span>
                            Total: <strong className="text-neutral-800">{totalRows}</strong> rows
                        </span>
                        {totalRows > 0 && (
                            <span>
                                Showing {offset + 1} – {Math.min(offset + limit, totalRows)}
                            </span>
                        )}
                        <div className="flex items-center gap-1 ml-2">
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 w-7 p-0"
                                onClick={handlePrevPage}
                                disabled={offset === 0 || isRunning}
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 w-7 p-0"
                                onClick={handleNextPage}
                                disabled={!hasMore || isRunning}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        {canExportNow && (
                            <>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                                    onClick={() => handleExport('xlsx')}
                                    disabled={isExporting}
                                >
                                    {isExporting ? (
                                        <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    ) : (
                                        <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                                    )}
                                    Excel
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs text-teal-700 border-teal-300 hover:bg-teal-50"
                                    onClick={() => handleExport('csv')}
                                    disabled={isExporting}
                                >
                                    <FileDown className="h-3.5 w-3.5 mr-1" />
                                    CSV
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs text-rose-700 border-rose-300 hover:bg-rose-50"
                                    onClick={() => handleExport('pdf')}
                                    disabled={isExporting}
                                >
                                    <FileText className="h-3.5 w-3.5 mr-1" />
                                    PDF
                                </Button>
                            </>
                        )}
                        <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => onOpenChange(false)}>
                            Close
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
