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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useDesignerPreview,
    usePreviewReportTemplate,
    useRunReportTemplate,
    downloadReportExport,
    type ReportDefinition,
    type ReportParameter,
    type ReportExecutionResult,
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
} from 'lucide-react';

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

    const [limit, setLimit] = React.useState(50);
    const [offset, setOffset] = React.useState(0);
    const [parameterValues, setParameterValues] = React.useState<Record<string, any>>({});
    const [filterOverrides, setFilterOverrides] = React.useState<Record<string, any>>({});

    const [result, setResult] = React.useState<ReportExecutionResult | null>(null);
    const [isExporting, setIsExporting] = React.useState(false);

    // Initial parameters setup from definition
    const declaredParameters = React.useMemo<ReportParameter[]>(() => {
        return definitionJson?.parameters ?? result?.definition?.parameters ?? [];
    }, [definitionJson, result]);

    const declaredFilters = React.useMemo(() => {
        return definitionJson?.filters ?? result?.definition?.filters ?? [];
    }, [definitionJson, result]);

    React.useEffect(() => {
        if (open) {
            const initialParams: Record<string, any> = {};
            for (const param of declaredParameters) {
                if (param.defaultValue !== undefined && param.defaultValue !== null) {
                    initialParams[param.id] = param.defaultValue;
                } else if (param.type === 'number') {
                    initialParams[param.id] = 0;
                } else if (param.type === 'boolean') {
                    initialParams[param.id] = false;
                } else {
                    initialParams[param.id] = '';
                }
            }
            setParameterValues(initialParams);
            setOffset(0);
            setResult(null);
        }
    }, [open, declaredParameters]);

    const executeRun = async (currentOffset = offset, currentLimit = limit) => {
        try {
            if (mode === 'DESIGNER_PREVIEW') {
                if (!definitionJson) {
                    toast.error('No definition available to preview.');
                    return;
                }
                const res = await designerPreviewMutation.mutateAsync({
                    definitionJson,
                    parameters: parameterValues,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
            } else if (mode === 'DRAFT_PREVIEW') {
                if (!templateId) return;
                const res = await draftPreviewMutation.mutateAsync({
                    templateId,
                    mode: 'DRAFT',
                    parameters: parameterValues,
                    filters: Object.keys(filterOverrides).length ? filterOverrides : undefined,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
            } else {
                if (!templateId) return;
                const res = await publishedRunMutation.mutateAsync({
                    templateId,
                    parameters: parameterValues,
                    filters: Object.keys(filterOverrides).length ? filterOverrides : undefined,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
            }
        } catch (error: any) {
            const status = error?.response?.status;
            if (status === 409) {
                toast.error('Publish required: No published version exists for this report yet.');
            } else if (status === 422) {
                toast.error(error?.response?.data?.message || 'Report query or relationship exceeds limits.');
            } else {
                toast.error(error?.response?.data?.message || error.message || 'Failed to execute report.');
            }
        }
    };

    // Auto-run on open if no parameters required
    React.useEffect(() => {
        if (open && !result) {
            executeRun(0, limit);
        }
    }, [open]);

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

    const handleExport = async (format: 'pdf' | 'xlsx') => {
        if (!templateId) {
            toast.error('Save template first to download PDF/Excel export.');
            return;
        }
        setIsExporting(true);
        try {
            await downloadReportExport({
                templateId,
                format,
                parameters: parameterValues,
                filters: filterOverrides,
                mode: mode === 'DRAFT_PREVIEW' || mode === 'DESIGNER_PREVIEW' ? 'DRAFT' : 'PUBLISHED',
                fileName: `${reportName.replace(/[^a-zA-Z0-9_-]/g, '_')}.${format}`,
            });
            toast.success(`Exported ${format.toUpperCase()} successfully.`);
        } catch {
            // Handled inside downloadReportExport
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
                                        onChange={(e) =>
                                            setParameterValues((prev) => ({
                                                ...prev,
                                                [param.id]: e.target.value,
                                            }))
                                        }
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
                                        onChange={(e) =>
                                            setFilterOverrides((prev) => ({
                                                ...prev,
                                                [filt.id]: e.target.value,
                                            }))
                                        }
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

                {/* Results Table Area */}
                <div className="flex-1 overflow-auto border rounded-md my-2 min-h-[260px] bg-white">
                    {isRunning ? (
                        <div className="flex flex-col items-center justify-center h-full p-12">
                            <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-2" />
                            <span className="text-sm text-neutral-500">Resolving data and calculating totals…</span>
                        </div>
                    ) : rows.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full p-8 text-center text-neutral-500 text-sm">
                            <p className="font-medium text-neutral-700">No data returned</p>
                            <p className="text-xs text-neutral-400 mt-1">
                                Check parameters or filters, or verify that the selected data source contains records.
                            </p>
                        </div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-neutral-100 sticky top-0 z-10">
                                <TableRow>
                                    <TableHead className="w-12 text-center text-xs">#</TableHead>
                                    {columns.map((col) => (
                                        <TableHead key={col} className="text-xs font-semibold whitespace-nowrap">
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
                                            <TableCell key={col} className="text-xs text-neutral-800 whitespace-nowrap">
                                                {getCellValue(row, col)}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    )}
                </div>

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
                        {canExport && templateId && (
                            <>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                                    onClick={() => handleExport('xlsx')}
                                    disabled={isExporting}
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5 mr-1" />
                                    Export Excel
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs text-rose-700 border-rose-300 hover:bg-rose-50"
                                    onClick={() => handleExport('pdf')}
                                    disabled={isExporting}
                                >
                                    <FileText className="h-3.5 w-3.5 mr-1" />
                                    Export PDF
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
