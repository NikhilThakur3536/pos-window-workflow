'use client';

import * as React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useDesignerPreview,
    usePreviewReportTemplate,
    useRunReportTemplate,
    downloadReportExport,
    downloadDesignerExport,
    type ReportDefinition,
    type ReportParameter,
    type ReportFilter,
    type ReportField,
    type ReportExecutionResult,
    type ReportPreviewColumn,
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
    RefreshCw,
} from 'lucide-react';
import { mmToPx, getPageDimensionsMm, getPageMargins } from './report-designer';

export type PreviewDialogMode = 'DESIGNER_PREVIEW' | 'DRAFT_PREVIEW' | 'PUBLISHED_RUN';

interface ReportPreviewDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    templateId?: string;
    reportName: string;
    mode: PreviewDialogMode;
    definitionJson?: ReportDefinition;
    canExport?: boolean;
    /** Field metadata (sourceId -> fields) used to type filter inputs. */
    dataSourceFields?: Record<string, ReportField[]>;
}

type SimpleFieldType = 'string' | 'number' | 'boolean' | 'date';

/** Reduces a backend field type to the input control we should render. */
function normalizeFieldType(type?: string): SimpleFieldType {
    const t = String(type || '').toLowerCase();
    if (t.includes('bool')) return 'boolean';
    if (t.includes('date') || t.includes('time')) return 'date';
    if (
        t.includes('int') ||
        t.includes('num') ||
        t.includes('double') ||
        t.includes('float') ||
        t.includes('decimal') ||
        t.includes('curren') ||
        t.includes('money') ||
        t.includes('real')
    ) {
        return 'number';
    }
    return 'string';
}

/** Formats a preview cell for display without turning falsy values into blanks. */
function formatPreviewValue(value: any): string {
    if (value === null || value === undefined) return '';
    if (typeof value === 'boolean') return value ? 'Yes' : 'No';
    if (typeof value === 'object') {
        try {
            return JSON.stringify(value);
        } catch {
            return String(value);
        }
    }
    return String(value);
}

/** Applies a display-only numeric format (e.g. "0.00", "currency") to a cell value. */
function applyDisplayFormat(value: any, displayFormat?: string): string {
    const base = formatPreviewValue(value);
    if (!displayFormat || displayFormat === 'default') return base;
    if (value === null || value === undefined || value === '') return base;
    const numeric = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(numeric)) return base;
    if (displayFormat === 'currency') return numeric.toFixed(2);
    if (displayFormat === 'number') return String(numeric);
    if (/^0(\.0+)?$/.test(displayFormat)) {
        const decimals = displayFormat.includes('.') ? displayFormat.split('.')[1].length : 0;
        return numeric.toFixed(decimals);
    }
    return base;
}

/** True when a filter value is a parameter reference `{ parameter: 'id' }`. */
function isFilterParameterRef(value: any): value is { parameter: string } {
    return (
        !!value &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        typeof value.parameter === 'string'
    );
}

/**
 * Seeds the runtime filter controls from the saved literal values so a user sees the
 * exact criteria the report runs with. Parameter references are skipped (their values
 * come from the parameter controls) and falsy literals (`false`, `0`, `''`) are kept.
 */
function buildInitialFilterOverrides(filters: ReportFilter[]): Record<string, any> {
    const initial: Record<string, any> = {};
    for (const filter of filters) {
        const value = filter?.value;
        if (value === undefined) continue;
        if (isFilterParameterRef(value)) continue;
        initial[filter.id] = value;
    }
    return initial;
}

/** Renders an IN / NOT_IN value array as editable comma-separated text. */
function listTextFromValue(value: any): string {
    if (Array.isArray(value)) return value.join(', ');
    if (value === undefined || value === null) return '';
    return String(value);
}

/** Parses comma-separated text into a typed value array (numbers for numeric fields). */
function parseListValue(raw: string, fieldType: SimpleFieldType): any[] {
    return raw
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s !== '')
        .map((s) => (fieldType === 'number' ? Number(s) : s));
}

/** Resolves the printable image source from a rendered element, including its data URL. */
function resolveRenderedImageSrc(el: any): string | undefined {
    if (!el) return undefined;
    const candidates = [el.src, el.imageData, el.value, el.renderedValue, el.dataUrl, el.url];
    for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate.trim()) return candidate;
        if (candidate && typeof candidate === 'object') {
            const nested = candidate.src || candidate.dataUrl || candidate.url || candidate.value;
            if (typeof nested === 'string' && nested.trim()) return nested;
        }
    }
    return undefined;
}

/** Reads layout geometry from a rendered element, honouring a nested `geometry` object. */
function readRenderedGeometry(el: any): { x: number; y: number; width: number; height: number } {
    const geometry = el?.geometry || el?.layout || el;
    return {
        x: Number(geometry?.x ?? 0),
        y: Number(geometry?.y ?? 0),
        width: Number(geometry?.width ?? 60),
        height: Number(geometry?.height ?? 7),
    };
}

/** Typed value control that never loses `false`, `0` or empty values. */
function TypedValueInput({
    type,
    value,
    onChange,
    placeholder,
    className = 'h-8 text-xs bg-white',
}: {
    type: SimpleFieldType;
    value: any;
    onChange: (next: any) => void;
    placeholder?: string;
    className?: string;
}) {
    if (type === 'boolean') {
        const current = value === true || value === 'true' ? 'true' : value === false || value === 'false' ? 'false' : '';
        return (
            <Select value={current} onValueChange={(v) => onChange(v === 'true')}>
                <SelectTrigger className={className}>
                    <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                    <SelectItem value="true">True</SelectItem>
                    <SelectItem value="false">False</SelectItem>
                </SelectContent>
            </Select>
        );
    }

    const inputType = type === 'date' ? 'date' : type === 'number' ? 'number' : 'text';
    return (
        <Input
            type={inputType}
            value={value ?? ''}
            placeholder={placeholder}
            onChange={(e) => {
                const raw = e.target.value;
                if (type === 'number') {
                    onChange(raw === '' ? '' : Number(raw));
                } else {
                    onChange(raw);
                }
            }}
            className={className}
        />
    );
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
    // Tables and images are rendered as real content, not as text placeholders.
    if (el.type === 'table' || el.type === 'image') return '';
    return el.text || '';
}

/**
 * Renders a table element from the backend's resolved columns/rows. Removes the
 * generic "Table Data" placeholder and shows the real headings and cell values,
 * respecting returned column order, widths and alignment.
 */
function RenderedTable({ el }: { el: any }) {
    const columns: any[] = Array.isArray(el?.columns) ? el.columns : [];
    const rows: any[] = Array.isArray(el?.rows)
        ? el.rows
        : Array.isArray(el?.data)
          ? el.data
          : Array.isArray(el?.value)
            ? el.value
            : [];
    if (columns.length === 0) return null;

    // The backend renders each row as an array of cell values in column order. Older
    // responses may key rows by field, so both shapes are supported.
    const readCell = (row: any, col: any, colIndex: number): any => {
        if (Array.isArray(row)) return row[colIndex];
        if (!row || typeof row !== 'object') return row;
        const key = col.field || col.key || col.id;
        if (key && key in row) return row[key];
        if (col.key && row[col.key] !== undefined) return row[col.key];
        return undefined;
    };

    // Relative column widths so the returned order/widths are respected within the table.
    const totalWeight = columns.reduce((sum, c) => sum + (Number(c?.width) || 1), 0) || 1;

    return (
        <table className="w-full border-collapse text-[10px] table-fixed">
            <thead>
                <tr>
                    {columns.map((col, idx) => (
                        <th
                            key={col.id || col.key || idx}
                            className="border border-neutral-400 px-1 py-0.5 font-semibold text-left"
                            style={{
                                textAlign: col.style?.alignment || col.alignment || 'left',
                                width: `${((Number(col.width) || 1) / totalWeight) * 100}%`,
                                fontWeight: col.style?.bold ? 'bold' : 'semibold',
                                fontStyle: col.style?.italic ? 'italic' : 'normal',
                                fontSize: col.style?.fontSize ? `${col.style.fontSize}pt` : undefined,
                            }}
                        >
                            {col.header ?? col.label ?? col.id}
                        </th>
                    ))}
                </tr>
            </thead>
            <tbody>
                {rows.map((row, rIdx) => (
                    <tr key={rIdx}>
                        {columns.map((col, cIdx) => (
                            <td
                                key={col.id || col.key || cIdx}
                                className="border border-neutral-300 px-1 py-0.5"
                                style={{
                                    textAlign: col.style?.alignment || col.alignment || 'left',
                                    fontWeight: col.style?.bold ? 'bold' : 'normal',
                                    fontStyle: col.style?.italic ? 'italic' : 'normal',
                                    fontSize: col.style?.fontSize ? `${col.style.fontSize}pt` : undefined,
                                }}
                            >
                                {applyDisplayFormat(readCell(row, col, cIdx), col.displayFormat)}
                            </td>
                        ))}
                    </tr>
                ))}
            </tbody>
        </table>
    );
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
    const margins = React.useMemo(() => getPageMargins(pageConfig), [pageConfig]);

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
        top: mmToPx(margins.top, PRINT_ZOOM),
        right: mmToPx(margins.right, PRINT_ZOOM),
        bottom: mmToPx(margins.bottom, PRINT_ZOOM),
        left: mmToPx(margins.left, PRINT_ZOOM),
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
                                            const geometry = readRenderedGeometry(el);
                                            const commonStyle: React.CSSProperties = {
                                                left: mmToPx(geometry.x, PRINT_ZOOM),
                                                top: mmToPx(geometry.y, PRINT_ZOOM),
                                                width: mmToPx(geometry.width, PRINT_ZOOM),
                                                height: mmToPx(geometry.height, PRINT_ZOOM),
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
                                            };

                                            if (el?.type === 'image') {
                                                // The rendered value carries the embedded data URL;
                                                // older revisions may still expose src/imageData.
                                                const src = resolveRenderedImageSrc(el);
                                                if (!src) return null;
                                                return (
                                                    <div
                                                        key={el?.id || elIdx}
                                                        className="absolute overflow-hidden"
                                                        style={commonStyle}
                                                    >
                                                        <img
                                                            src={src}
                                                            alt="Report image"
                                                            className="w-full h-full object-contain"
                                                        />
                                                    </div>
                                                );
                                            }

                                            if (el?.type === 'table') {
                                                return (
                                                    <div
                                                        key={el?.id || elIdx}
                                                        className="absolute overflow-hidden"
                                                        style={commonStyle}
                                                    >
                                                        <RenderedTable el={el} />
                                                    </div>
                                                );
                                            }

                                            const text = resolveRenderedElementText(el);
                                            if (!text) return null;
                                            return (
                                                <div
                                                    key={el?.id || elIdx}
                                                    className="absolute flex items-center overflow-hidden"
                                                    style={commonStyle}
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
    dataSourceFields,
}: ReportPreviewDialogProps) {
    const designerPreviewMutation = useDesignerPreview();
    const draftPreviewMutation = usePreviewReportTemplate();
    const publishedRunMutation = useRunReportTemplate();

    const limit = 50;
    const [offset, setOffset] = React.useState(0);
    const [parameterValues, setParameterValues] = React.useState<Record<string, any>>({});
    const [filterOverrides, setFilterOverrides] = React.useState<Record<string, any>>({});
    // Raw text for IN / NOT_IN controls so a trailing comma (e.g. "12,5000") is not lost
    // while the parsed array is stored in `filterOverrides`.
    const [listFilterText, setListFilterText] = React.useState<Record<string, string>>({});
    const [viewMode, setViewMode] = React.useState<'data' | 'print'>('data');

    const [result, setResult] = React.useState<ReportExecutionResult | null>(null);
    const [error, setError] = React.useState<string | null>(null);
    const [isExporting, setIsExporting] = React.useState(false);
    // Signature of the definition that produced the current result, so edits can be
    // flagged as stale instead of being presented as the current preview.
    const [previewSignature, setPreviewSignature] = React.useState<string | null>(null);

    // Declared parameters / filters for the runtime inputs. Prefer the live canvas
    // definition, then fall back to the definition returned with the last execution.
    const declaredParameters = React.useMemo<ReportParameter[]>(() => {
        return definitionJson?.parameters ?? result?.definition?.parameters ?? [];
    }, [definitionJson, result]);

    const declaredFilters = React.useMemo(() => {
        return definitionJson?.filters ?? result?.definition?.filters ?? [];
    }, [definitionJson, result]);

    const activeDefinition = definitionJson ?? result?.definition;

    // Resolve a `binding.fieldId` reference to its backend field metadata so filter
    // inputs use the correct control (number/boolean/date/text).
    const resolveFilterField = React.useCallback(
        (fieldRef: string): ReportField | undefined => {
            if (!fieldRef) return undefined;
            const dotIndex = fieldRef.indexOf('.');
            const bindingId = dotIndex === -1 ? fieldRef : fieldRef.slice(0, dotIndex);
            const fieldId = dotIndex === -1 ? '' : fieldRef.slice(dotIndex + 1);
            const ds = activeDefinition?.dataSources?.find((d) => d.id === bindingId);
            const sourceId = ds?.sourceId;
            if (!sourceId) return undefined;
            return (dataSourceFields?.[sourceId] || []).find((f) => f.id === fieldId);
        },
        [activeDefinition, dataSourceFields],
    );

    const buildInitialParams = React.useCallback((params: ReportParameter[]): Record<string, any> => {
        const initial: Record<string, any> = {};
        for (const param of params) {
            if (param.defaultValue !== undefined && param.defaultValue !== null) {
                initial[param.id] = param.defaultValue;
            } else if (param.type === 'number') {
                initial[param.id] = '';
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
                    // Send the effective filter overrides so preview matches export.
                    filters: Object.keys(filters).length ? filters : undefined,
                    limit: currentLimit,
                    offset: currentOffset,
                });
                setResult(res.data ?? (res as any));
                setPreviewSignature(JSON.stringify({ definitionJson, filters }));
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
                setPreviewSignature(null);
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
                setPreviewSignature(null);
            }
        } catch (error: any) {
            const status = error?.response?.status;
            const serverMessage = error?.response?.data?.message || error?.response?.data?.error;
            let message: string;
            if (status === 400) {
                message = serverMessage || 'The report definition or filter values are invalid.';
            } else if (status === 403) {
                message = serverMessage || 'You do not have permission to run this report.';
            } else if (status === 409) {
                message =
                    serverMessage ||
                    'Publish required: no published revision exists for this report yet.';
            } else if (status === 422) {
                message =
                    serverMessage ||
                    'The layout or relationship exceeds the supported limits. Adjust the design and try again.';
            } else {
                message = serverMessage || error.message || 'Failed to execute report.';
            }
            // A failed request must never render as "No data returned".
            setError(message);
            setResult(null);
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
            // Seed the filter controls from the saved literal values so preview and
            // export use the same effective criteria.
            const initialFilters = buildInitialFilterOverrides(definitionJson?.filters ?? []);
            setOffset(0);
            setParameterValues(initialParams);
            setFilterOverrides(initialFilters);
            setListFilterText({});
            setResult(null);
            setError(null);
            setPreviewSignature(null);
            setViewMode('data');
            executeRun(0, limit, { parameters: initialParams, filters: initialFilters });
        }
        prevOpenRef.current = open;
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

    // Seed filter controls from the returned definition (draft/published runs have no
    // local definition). Never clears a value the user has already changed.
    React.useEffect(() => {
        if (!open) return;
        const resolved = definitionJson?.filters ?? result?.definition?.filters ?? [];
        if (resolved.length === 0) return;
        setFilterOverrides((prev) => {
            let changed = false;
            const next = { ...prev };
            for (const filt of resolved) {
                const value = filt.value;
                if (value === undefined || isFilterParameterRef(value)) continue;
                if (!(filt.id in next)) {
                    next[filt.id] = value;
                    changed = true;
                }
            }
            return changed ? next : prev;
        });
    }, [open, definitionJson, result]);

    const isRunning =
        designerPreviewMutation.isPending ||
        draftPreviewMutation.isPending ||
        publishedRunMutation.isPending;

    // ---- Data Preview projection ----
    // Build the grid strictly from the backend's explicit `dataPreview.columns`/`rows`.
    // Never derive columns from source metadata, and never merge an older preview.
    const previewColumns = React.useMemo<ReportPreviewColumn[]>(() => {
        const explicit = result?.dataPreview?.columns;
        if (Array.isArray(explicit)) {
            return explicit.map((col) => {
                const key = col?.key ?? String(col);
                return {
                    ...(col && typeof col === 'object' ? col : {}),
                    key,
                    label: col?.label ?? key,
                    field: col?.field,
                };
            });
        }
        // Legacy fallback: derive columns from the returned rows only (never metadata).
        const first = result?.rows?.[0];
        if (first && typeof first === 'object') {
            return Object.keys(first).map((key) => ({ key, label: key, field: key }));
        }
        return [];
    }, [result]);

    const previewRows = React.useMemo<Record<string, any>[]>(() => {
        if (Array.isArray(result?.dataPreview?.rows)) return result!.dataPreview!.rows;
        return result?.rows ?? [];
    }, [result]);

    // Read the value with the exact binding key. Calculated keys (e.g.
    // `expression:amount`, `table:pricingTable:total`) are treated as flat keys, not
    // nested paths, so we must not split on "." for them.
    const getCellValue = (row: Record<string, any>, key: string): string => {
        if (!row) return '';
        return formatPreviewValue(row[key]);
    };

    const totalRows = result?.pagination?.totalRows ?? previewRows.length;
    const hasMore = result?.pagination?.hasMore ?? offset + limit < totalRows;
    const isStale =
        mode === 'DESIGNER_PREVIEW' &&
        !!result &&
        !!definitionJson &&
        previewSignature !== null &&
        previewSignature !== JSON.stringify({ definitionJson, filters: filterOverrides });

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
                            ? 'Running against the published report definition with runtime parameters.'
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
                                    <TypedValueInput
                                        type={normalizeFieldType(param.type)}
                                        value={parameterValues[param.id]}
                                        onChange={(next) => handleParameterChange(param.id, next)}
                                        placeholder={`Enter ${param.id}`}
                                    />
                                </div>
                            ))}
                            {declaredFilters.map((filt) => {
                                const op = String(filt.operator || '').toUpperCase();
                                const isNullOp = op === 'IS_NULL' || op === 'IS_NOT_NULL';
                                const isListOp = op === 'IN' || op === 'NOT_IN';
                                const isBetweenOp = op === 'BETWEEN';
                                const meta = resolveFilterField(filt.field);
                                const fieldType = normalizeFieldType(meta?.type);
                                const currentValue = filterOverrides[filt.id];

                                return (
                                    <div key={filt.id} className="space-y-1">
                                        <Label
                                            className="text-xs text-neutral-600 truncate block"
                                            title={`${filt.field} ${op}`}
                                        >
                                            {filt.field} ({op})
                                        </Label>
                                        {isNullOp ? (
                                            <p className="text-[10px] text-neutral-400 pt-1.5">
                                                No value required
                                            </p>
                                        ) : isBetweenOp ? (
                                            <div className="flex items-center gap-1">
                                                <TypedValueInput
                                                    type={fieldType}
                                                    value={Array.isArray(currentValue) ? currentValue[0] : ''}
                                                    onChange={(next) =>
                                                        handleFilterChange(filt.id, [
                                                            next,
                                                            Array.isArray(currentValue) ? currentValue[1] : '',
                                                        ])
                                                    }
                                                />
                                                <span className="text-[10px] text-neutral-400">to</span>
                                                <TypedValueInput
                                                    type={fieldType}
                                                    value={Array.isArray(currentValue) ? currentValue[1] : ''}
                                                    onChange={(next) =>
                                                        handleFilterChange(filt.id, [
                                                            Array.isArray(currentValue) ? currentValue[0] : '',
                                                            next,
                                                        ])
                                                    }
                                                />
                                            </div>
                                        ) : isListOp ? (
                                            // Always a text control so numeric list values
                                            // such as "12,5000" can be entered and parsed.
                                            <Input
                                                type="text"
                                                value={
                                                    listFilterText[filt.id] ??
                                                    listTextFromValue(currentValue)
                                                }
                                                onChange={(e) => {
                                                    const raw = e.target.value;
                                                    setListFilterText((prev) => ({
                                                        ...prev,
                                                        [filt.id]: raw,
                                                    }));
                                                    handleFilterChange(
                                                        filt.id,
                                                        parseListValue(raw, fieldType),
                                                    );
                                                }}
                                                placeholder="A,B,C"
                                                className="h-8 text-xs bg-white"
                                            />
                                        ) : (
                                            <TypedValueInput
                                                type={fieldType}
                                                value={currentValue}
                                                onChange={(next) => handleFilterChange(filt.id, next)}
                                                placeholder="Filter value"
                                            />
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                        <div className="flex items-center justify-end gap-2 pt-1">
                            {isStale && (
                                <span className="text-[11px] text-amber-700 flex items-center gap-1">
                                    <AlertCircle className="h-3 w-3" />
                                    Design or filters changed since this preview
                                </span>
                            )}
                            <Button
                                size="sm"
                                className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => executeRun(0, limit)}
                                disabled={isRunning}
                            >
                                {isRunning ? (
                                    <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                                ) : isStale ? (
                                    <RefreshCw className="h-3 w-3 mr-1" />
                                ) : (
                                    <Play className="h-3 w-3 mr-1" />
                                )}
                                {isRunning ? 'Executing…' : isStale ? 'Refresh Preview' : 'Apply & Run'}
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
                            ) : previewColumns.length === 0 ? (
                                <div className="flex flex-col items-center justify-center h-full p-8 text-center text-neutral-500 text-sm">
                                    <p className="font-medium text-neutral-700">No data columns selected</p>
                                    <p className="text-xs text-neutral-400 mt-1">
                                        Add fields to the report design, then run the preview again.
                                    </p>
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader className="bg-neutral-100 sticky top-0 z-10">
                                        <TableRow>
                                            <TableHead className="w-12 text-center text-xs">#</TableHead>
                                            {previewColumns.map((col) => (
                                                <TableHead
                                                    key={col.key}
                                                    className="text-xs font-semibold whitespace-nowrap"
                                                    title={col.field || col.key}
                                                >
                                                    {col.label || col.key}
                                                </TableHead>
                                            ))}
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {previewRows.length === 0 ? (
                                            <TableRow>
                                                <TableCell
                                                    colSpan={previewColumns.length + 1}
                                                    className="text-center text-xs text-neutral-500 py-6"
                                                >
                                                    No matching rows
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            previewRows.map((row, idx) => (
                                                <TableRow key={idx} className="hover:bg-neutral-50">
                                                    <TableCell className="text-center text-xs text-neutral-400">
                                                        {offset + idx + 1}
                                                    </TableCell>
                                                    {previewColumns.map((col) => (
                                                        <TableCell
                                                            key={col.key}
                                                            className="text-xs text-neutral-800 whitespace-nowrap"
                                                        >
                                                            {getCellValue(row, col.key)}
                                                        </TableCell>
                                                    ))}
                                                </TableRow>
                                            ))
                                        )}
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
                    <div className="flex flex-col gap-1 text-xs text-neutral-500">
                        <div className="flex items-center gap-3">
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
                        {totalRows > 0 && (
                            <span className="text-[11px] text-neutral-400">
                                Previewing rows {offset + 1}–{Math.min(offset + limit, totalRows)} of {totalRows}.
                                Export includes all {totalRows} matching rows.
                            </span>
                        )}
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
