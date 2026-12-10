'use client';

import * as React from 'react';
import {
    Table2,
    Hash,
    Type,
    ToggleLeft,
    Calendar,
    DollarSign,
    Plus,
    Filter,
    ArrowDownAZ,
    SlidersHorizontal,
    FolderTree,
    Trash2,
    Layers,
    ChevronDown,
    ChevronRight,
    RefreshCw,
    AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    useListReportDataSources,
    useGetReportDataSource,
    useGetAvailableDataSources,
    getReportDataSourceFn,
    notifyReportError,
    notifyReportSuccess,
    type ReportDefinition,
    type ReportDataSourceSummary,
    type ReportField,
    type ReportParameter,
    type ReportFilter,
    type ReportSort,
    type ReportGroup,
} from '@/api-queries/report-designer';
import { mapReportFieldType } from './report-designer';

interface DataTreePanelProps {
    definition: ReportDefinition;
    onChangeDefinition: (updater: (prev: ReportDefinition) => ReportDefinition) => void;
    onAddFieldToCanvas?: (fieldId: string, label: string) => void;
    filterOperators?: string[];
    controlledFunctions?: string[];
    /** Approved field metadata per source (sourceId -> fields) from the backend. */
    dataSourceFields?: Record<string, ReportField[]>;
    /** Forces a metadata refetch (for example after a backend deploy). */
    onRefreshMetadata?: () => void;
}

/** True when a `binding.field` reference points at the given source binding. */
function fieldBelongsToSource(ref: string | undefined, bindingId: string): boolean {
    return !!ref && ref.startsWith(`${bindingId}.`);
}

/** True when a `binding.field` reference points at any of the given source bindings. */
function fieldBelongsToAnySource(ref: string | undefined, bindingIds: Set<string>): boolean {
    if (!ref) return false;
    const dot = ref.indexOf('.');
    if (dot <= 0) return false;
    return bindingIds.has(ref.slice(0, dot));
}

/** True when an expression (including binary operands) references the removed source. */
function expressionReferencesSource(expr: any, bindingId: string): boolean {
    if (!expr || typeof expr !== 'object') return false;
    if (expr.type === 'field') return fieldBelongsToSource(expr.field, bindingId);
    if (expr.type === 'binary') {
        return (
            expressionReferencesSource(expr.left, bindingId) ||
            expressionReferencesSource(expr.right, bindingId)
        );
    }
    if (Array.isArray(expr.args)) {
        return expr.args.some((arg: any) => expressionReferencesSource(arg, bindingId));
    }
    return false;
}

/**
 * Lists every definition location that references the given source binding so the user
 * can be shown exactly what will be removed before confirming.
 */
function collectSourceReferences(definition: ReportDefinition, bindingId: string): string[] {
    const refs: string[] = [];
    for (const band of definition.bands) {
        if (band.dataSourceId === bindingId) {
            refs.push(`Band "${band.id}" uses this source as its master data`);
        }
        for (const el of band.elements) {
            if (fieldBelongsToSource(el.field, bindingId)) {
                refs.push(`Element "${el.id}" binds ${el.field}`);
            }
            if (el.expression && expressionReferencesSource(el.expression, bindingId)) {
                refs.push(`Element "${el.id}" expression`);
            }
            for (const col of el.columns || []) {
                if (fieldBelongsToSource(col.field, bindingId)) {
                    refs.push(`Table "${el.id}" column "${col.header || col.id}"`);
                }
            }
        }
    }
    for (const f of definition.filters) {
        if (fieldBelongsToSource(f.field, bindingId)) refs.push(`Filter on ${f.field}`);
    }
    for (const s of definition.sorting) {
        if (fieldBelongsToSource(s.field, bindingId)) refs.push(`Sort on ${s.field}`);
    }
    for (const g of definition.groups) {
        if (fieldBelongsToSource(g.field, bindingId)) refs.push(`Group on ${g.field}`);
    }
    return refs;
}

/**
 * Recursively removes field references that belong to the removed sources from an
 * expression. Returns null when the whole expression no longer has any valid
 * argument, so the caller can drop the element.
 */
function pruneExpressionForSource(expr: any, bindingIds: Set<string>): any | null {
    if (!expr || typeof expr !== 'object') return expr ?? null;
    if (expr.type === 'field') {
        return fieldBelongsToAnySource(expr.field, bindingIds) ? null : expr;
    }
    if (expr.type === 'binary') {
        const left = pruneExpressionForSource(expr.left, bindingIds);
        const right = pruneExpressionForSource(expr.right, bindingIds);
        if (!left || !right) return null;
        return { ...expr, left, right };
    }
    if (expr.type === 'function') {
        const args = Array.isArray(expr.args) ? expr.args : [];
        const pruned = args
            .map((arg: any) => pruneExpressionForSource(arg, bindingIds))
            .filter((arg: any) => arg !== null);
        // IF requires exactly three arguments (condition, true value, false value). If
        // pruning removes one, the expression is invalid and the element must be dropped
        // rather than saved as a one-argument IF.
        if (String(expr.name).toUpperCase() === 'IF' && pruned.length < 3) return null;
        if (pruned.length === 0) return null;
        return { ...expr, args: pruned };
    }
    return expr;
}

/**
 * Operators that make sense for each field type. The final list offered in the UI is the
 * intersection of this and the operators the backend advertises, so a filter can never be
 * built with an operator the field type does not support.
 */
const OPERATORS_BY_FIELD_TYPE: Record<string, string[]> = {
    string: ['=', '!=', 'CONTAINS', 'IN', 'NOT_IN', 'IS_NULL', 'IS_NOT_NULL'],
    number: ['=', '!=', '>', '<', '>=', '<=', 'BETWEEN', 'IN', 'NOT_IN', 'IS_NULL', 'IS_NOT_NULL'],
    currency: ['=', '!=', '>', '<', '>=', '<=', 'BETWEEN', 'IN', 'NOT_IN', 'IS_NULL', 'IS_NOT_NULL'],
    boolean: ['=', '!=', 'IS_NULL', 'IS_NOT_NULL'],
    date: ['=', '!=', '>', '<', '>=', '<=', 'BETWEEN', 'IS_NULL', 'IS_NOT_NULL'],
};

export function DataTreePanel({
    definition,
    onChangeDefinition,
    onAddFieldToCanvas,
    filterOperators = [
        '=',
        '!=',
        '>',
        '<',
        '>=',
        '<=',
        'CONTAINS',
        'BETWEEN',
        'IN',
        'NOT_IN',
        'IS_NULL',
        'IS_NOT_NULL',
    ],
    dataSourceFields,
    onRefreshMetadata,
}: DataTreePanelProps) {
    const [tab, setTab] = React.useState('fields');

    // Data sources list
    const { data: sourcesResp } = useListReportDataSources(true);
    const availableMutation = useGetAvailableDataSources();

    // Related source dialog state
    const [relatedModalOpen, setRelatedModalOpen] = React.useState(false);
    const [relatedCandidates, setRelatedCandidates] = React.useState<ReportDataSourceSummary[]>([]);
    const [selectedRelatedId, setSelectedRelatedId] = React.useState('');
    const [loadingRelated, setLoadingRelated] = React.useState(false);

    // Fields come from the parent-provided metadata so a single fetch feeds the field
    // pickers, filter typing and this panel. Refreshing is explicit (see header button).
    const getFields = React.useCallback(
        (sourceId: string): ReportField[] => dataSourceFields?.[sourceId] || [],
        [dataSourceFields],
    );

    const [expandedSources, setExpandedSources] = React.useState<Record<string, boolean>>({
        [definition.dataSources[0]?.sourceId || 'STOCK']: true,
    });

    // Source removal confirmation. Holds the affected references and any sources that
    // would become unreachable (disconnected descendants) so the user can see exactly
    // what will be removed before confirming.
    const [pendingRemoval, setPendingRemoval] = React.useState<{
        bindingId: string;
        sourceId: string;
        references: string[];
        descendants: { id: string; sourceId: string }[];
    } | null>(null);

    const handleOpenRelatedModal = async () => {
        setRelatedModalOpen(true);
        setLoadingRelated(true);
        setSelectedRelatedId('');
        try {
            const selectedSourceIds = definition.dataSources.map((ds) => ds.sourceId);
            const res = await availableMutation.mutateAsync({
                selectedDataSources: selectedSourceIds,
            });
            const raw = res.data;
            const items = Array.isArray(raw)
                ? raw
                : Array.isArray((raw as any)?.dataSources)
                  ? (raw as any).dataSources
                  : [];
            setRelatedCandidates(items);
            if (items.length > 0) {
                setSelectedRelatedId(items[0].id);
            }
        } catch (error: any) {
            notifyReportError(error, 'Failed to fetch related data sources.');
        } finally {
            setLoadingRelated(false);
        }
    };

    const handleAddRelatedSource = async () => {
        if (!selectedRelatedId) return;
        const exists = definition.dataSources.some((d) => d.sourceId === selectedRelatedId);
        if (exists) {
            notifyReportError('This data source is already added.');
            return;
        }

        const candidate = relatedCandidates.find((c) => c.id === selectedRelatedId);
        const bindingId = (candidate?.name || selectedRelatedId)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');

        // Validate the approved field metadata for the new source first. When the
        // backend rejects the relationship, surface its message and do not add the source.
        try {
            await getReportDataSourceFn(selectedRelatedId);
        } catch (error: any) {
            notifyReportError(
                error,
                `This relationship is not supported: ${candidate?.name || selectedRelatedId}`,
            );
            return;
        }

        onChangeDefinition((prev) => ({
            ...prev,
            dataSources: [
                ...prev.dataSources,
                { id: bindingId, sourceId: selectedRelatedId },
            ],
        }));

        setExpandedSources((prev) => ({ ...prev, [selectedRelatedId]: true }));
        setRelatedModalOpen(false);
        notifyReportSuccess(`Added related source ${candidate?.name || selectedRelatedId}`);
    };

    const applySourceRemoval = (bindings: { id: string; sourceId: string }[]) => {
        const bindingIds = new Set(bindings.map((b) => b.id));
        // Remove the sources and every dependent field, filter, expression, sort and
        // group reference so the definition never points at a removed binding.
        onChangeDefinition((prev) => ({
            ...prev,
            dataSources: prev.dataSources.filter((d) => !bindingIds.has(d.id)),
            bands: prev.bands
                .filter((b) => !(b.dataSourceId && bindingIds.has(b.dataSourceId)))
                .map((b) => ({
                    ...b,
                    elements: b.elements
                        .map((el) => {
                            const next: any = { ...el };
                            if (fieldBelongsToAnySource(next.field, bindingIds)) {
                                delete next.field;
                            }
                            if (next.expression) {
                                next.expression =
                                    pruneExpressionForSource(next.expression, bindingIds) ?? undefined;
                            }
                            if (Array.isArray(next.columns)) {
                                next.columns = next.columns.filter(
                                    (c: any) => !fieldBelongsToAnySource(c.field, bindingIds),
                                );
                            }
                            return next;
                        })
                        .filter((el) => {
                            if (el.type === 'field' && !el.field) return false;
                            if (el.type === 'expression' && !el.expression) return false;
                            if (el.type === 'table' && Array.isArray(el.columns) && el.columns.length === 0) {
                                return false;
                            }
                            return true;
                        }),
                })),
            filters: prev.filters.filter((f) => !fieldBelongsToAnySource(f.field, bindingIds)),
            sorting: prev.sorting.filter((s) => !fieldBelongsToAnySource(s.field, bindingIds)),
            groups: prev.groups.filter((g) => !fieldBelongsToAnySource(g.field, bindingIds)),
        }));
        setExpandedSources((prev) => {
            const next = { ...prev };
            for (const b of bindings) delete next[b.sourceId];
            return next;
        });
    };

    /**
     * Uses the backend relationship graph to find sources that would no longer be
     * reachable from the primary source once `remaining` becomes the full selection.
     * The graph is discovered by repeatedly asking for the sources related to the
     * sources already known to be reachable, until the reachable set stops growing.
     */
    const findDisconnectedSources = async (
        remaining: { id: string; sourceId: string }[],
    ): Promise<{ id: string; sourceId: string }[]> => {
        if (remaining.length <= 1) return [];
        const primary = remaining[0];
        // Only sources that remain selected can act as a join path, so traversal is
        // restricted to them. This is what makes removing a bridge source correctly
        // report its descendants as disconnected.
        const remainingSet = new Set(remaining.map((d) => d.sourceId));
        const reachable = new Set<string>([primary.sourceId]);
        try {
            for (let guard = 0; guard <= remaining.length + 1; guard++) {
                const res = await availableMutation.mutateAsync({
                    selectedDataSources: Array.from(reachable),
                });
                const raw = res.data;
                const items = Array.isArray(raw)
                    ? raw
                    : Array.isArray((raw as any)?.dataSources)
                      ? (raw as any).dataSources
                      : [];
                let grew = false;
                for (const item of items) {
                    const sid = item?.id;
                    if (sid && remainingSet.has(sid) && !reachable.has(sid)) {
                        reachable.add(sid);
                        grew = true;
                    }
                }
                if (!grew) break;
            }
        } catch {
            // If the graph cannot be queried, fall back to reference-only removal rather
            // than blocking the user. The backend still validates the saved definition.
            return [];
        }
        return remaining.filter((d) => !reachable.has(d.sourceId));
    };

    const handleRemoveSource = async (bindingId: string, sourceId: string) => {
        if (definition.dataSources.length <= 1) {
            notifyReportError('At least one data source is required.');
            return;
        }
        const references = collectSourceReferences(definition, bindingId);
        const remaining = definition.dataSources.filter((d) => d.id !== bindingId);
        const descendants = await findDisconnectedSources(remaining);

        if (references.length > 0 || descendants.length > 0) {
            // Show the affected references and disconnected descendants, and require the
            // user to confirm before anything is removed, so no broken bindings remain.
            setPendingRemoval({ bindingId, sourceId, references, descendants });
            return;
        }
        applySourceRemoval([{ id: bindingId, sourceId }]);
        notifyReportSuccess('Removed source.');
    };

    const confirmRemoveSource = () => {
        if (!pendingRemoval) return;
        const bindings = [
            { id: pendingRemoval.bindingId, sourceId: pendingRemoval.sourceId },
            ...pendingRemoval.descendants,
        ];
        applySourceRemoval(bindings);
        setPendingRemoval(null);
        notifyReportSuccess('Removed source and its dependent references.');
    };

    // Parameter Add Form State
    const [paramId, setParamId] = React.useState('');
    const [paramType, setParamType] = React.useState<'string' | 'number' | 'boolean' | 'date'>('string');
    const [paramDefault, setParamDefault] = React.useState('');

    const handleAddParameter = () => {
        if (!paramId.trim()) return;
        const cleanId = paramId.trim().replace(/[^a-zA-Z0-9_]/g, '');
        if (definition.parameters.some((p) => p.id === cleanId)) {
            notifyReportError('Parameter identifier already exists.');
            return;
        }

        // The default input is text, but the backend requires the declared type. Keep 0 and
        // false (they are real values), and only omit the field when the box is empty.
        const hasDefault = paramDefault !== '';
        let defaultValue: any = paramDefault;
        if (hasDefault && paramType === 'number') {
            defaultValue = Number(paramDefault.trim());
            if (!Number.isFinite(defaultValue)) {
                notifyReportError('Number parameter default must be a valid number.');
                return;
            }
        } else if (hasDefault && paramType === 'boolean') {
            defaultValue = paramDefault.trim() === 'true';
        }

        onChangeDefinition((prev) => ({
            ...prev,
            parameters: [
                ...prev.parameters,
                {
                    id: cleanId,
                    type: paramType,
                    required: false,
                    ...(hasDefault ? { defaultValue } : {}),
                },
            ],
        }));
        setParamId('');
        setParamDefault('');
    };

    const handleRemoveParameter = (id: string) => {
        onChangeDefinition((prev) => ({
            ...prev,
            parameters: prev.parameters.filter((p) => p.id !== id),
        }));
    };

    // Filter Add Form State
    const [filterField, setFilterField] = React.useState('');
    const [filterOp, setFilterOp] = React.useState('CONTAINS');
    const [filterValueMode, setFilterValueMode] = React.useState<'literal' | 'parameter'>('literal');
    const [filterLiteral, setFilterLiteral] = React.useState('');
    const [filterLiteralTo, setFilterLiteralTo] = React.useState('');
    const [filterParam, setFilterParam] = React.useState('');

    // Group Add Form State
    const [groupField, setGroupField] = React.useState('');
    const [groupDir, setGroupDir] = React.useState<'ASC' | 'DESC'>('ASC');

    const allApprovedFields = React.useMemo(() => {
        const list: { fullId: string; label: string; type: string }[] = [];
        for (const ds of definition.dataSources) {
            const fields = getFields(ds.sourceId);
            for (const f of fields) {
                list.push({
                    fullId: `${ds.id}.${f.id}`,
                    label: `${ds.id}.${f.name || f.id}`,
                    type: String(f.type || 'string'),
                });
            }
        }
        return list;
    }, [definition.dataSources, getFields]);

    const selectedFilterFieldMeta = React.useMemo(
        () => allApprovedFields.find((f) => f.fullId === filterField),
        [allApprovedFields, filterField],
    );

    React.useEffect(() => {
        if (allApprovedFields.length > 0 && !filterField) {
            setFilterField(allApprovedFields[0].fullId);
        }
    }, [allApprovedFields, filterField]);

    // Operators offered for the selected field's type, intersected with the operators the
    // backend advertises so an unsupported operator is never offered or sent.
    const availableFilterOperators = React.useMemo(() => {
        const type = String(selectedFilterFieldMeta?.type || 'string').toLowerCase();
        const allowed = OPERATORS_BY_FIELD_TYPE[type] || OPERATORS_BY_FIELD_TYPE.string;
        const supported = new Set(filterOperators.map((op) => op.toUpperCase()));
        const list = allowed.filter((op) => supported.has(op));
        return list.length > 0 ? list : allowed;
    }, [selectedFilterFieldMeta, filterOperators]);

    // Reset the selected operator when the newly selected field type does not support it.
    React.useEffect(() => {
        if (!availableFilterOperators.includes(filterOp.toUpperCase())) {
            setFilterOp(availableFilterOperators[0] || '=');
        }
    }, [availableFilterOperators, filterOp]);

    // Operators that never take a value.
    const isNullOperator = (op: string) => op === 'IS_NULL' || op === 'IS_NOT_NULL';
    const isBetweenOperator = (op: string) => op === 'BETWEEN';
    const isListOperator = (op: string) => op === 'IN' || op === 'NOT_IN';

    // Coerce a raw literal string to the type advertised by the field metadata.
    const coerceFilterValue = (raw: string): any => {
        const t = String(selectedFilterFieldMeta?.type || 'string').toLowerCase();
        if (t === 'number' || t === 'currency') {
            const n = Number(raw);
            return Number.isNaN(n) ? raw : n;
        }
        if (t === 'boolean') {
            return raw === 'true' || raw === '1';
        }
        return raw;
    };

    const handleAddFilter = () => {
        if (!filterField) {
            notifyReportError('Select a field for the filter.');
            return;
        }
        const op = filterOp.toUpperCase();
        let value: any;

        if (isNullOperator(op)) {
            // IS_NULL / IS_NOT_NULL take no value. Send null directly (never wrapped).
            value = null;
        } else if (filterValueMode === 'parameter') {
            if (!filterParam) {
                notifyReportError('Select a parameter to bind to this filter.');
                return;
            }
            value = { parameter: filterParam };
        } else if (isBetweenOperator(op)) {
            if (filterLiteral === '' || filterLiteralTo === '') {
                notifyReportError('BETWEEN requires two values (from and to).');
                return;
            }
            value = [coerceFilterValue(filterLiteral), coerceFilterValue(filterLiteralTo)];
        } else if (isListOperator(op)) {
            const tokens = filterLiteral
                .split(',')
                .map((s) => s.trim())
                .filter((s) => s !== '');
            if (tokens.length === 0) {
                notifyReportError(`${op} requires at least one value (comma-separated).`);
                return;
            }
            const t = String(selectedFilterFieldMeta?.type || 'string').toLowerCase();
            if (t === 'number' || t === 'currency') {
                const invalid = tokens.filter((tok) => Number.isNaN(Number(tok)));
                if (invalid.length > 0) {
                    notifyReportError(`Invalid numeric value(s): ${invalid.join(', ')}.`);
                    return;
                }
            }
            value = tokens.map((tok) => coerceFilterValue(tok));
        } else {
            if (filterLiteral === '') {
                notifyReportError('Enter a value for the filter.');
                return;
            }
            value = coerceFilterValue(filterLiteral);
        }

        const newFilterId = `filter_${Date.now().toString(36)}`;
        onChangeDefinition((prev) => ({
            ...prev,
            filters: [
                ...prev.filters,
                {
                    id: newFilterId,
                    field: filterField,
                    operator: op,
                    value,
                },
            ],
        }));
        setFilterLiteral('');
        setFilterLiteralTo('');
    };

    const handleRemoveFilter = (id: string) => {
        onChangeDefinition((prev) => ({
            ...prev,
            filters: prev.filters.filter((f) => f.id !== id),
        }));
    };

    React.useEffect(() => {
        if (allApprovedFields.length > 0 && !groupField) {
            setGroupField(allApprovedFields[0].fullId);
        }
    }, [allApprovedFields, groupField]);

    const handleAddGroup = () => {
        if (!groupField) return;
        onChangeDefinition((prev) => ({
            ...prev,
            groups: [
                ...prev.groups.filter((g) => g.field !== groupField),
                { field: groupField, direction: groupDir },
            ],
        }));
    };

    const handleRemoveGroup = (field: string) => {
        onChangeDefinition((prev) => ({
            ...prev,
            groups: prev.groups.filter((g) => g.field !== field),
        }));
    };

    // Sorting State
    const [sortField, setSortField] = React.useState('');
    const [sortDir, setSortDir] = React.useState<'ASC' | 'DESC'>('ASC');

    React.useEffect(() => {
        if (allApprovedFields.length > 0 && !sortField) {
            setSortField(allApprovedFields[0].fullId);
        }
    }, [allApprovedFields, sortField]);

    const handleAddSort = () => {
        if (!sortField) return;
        onChangeDefinition((prev) => ({
            ...prev,
            sorting: [
                ...prev.sorting.filter((s) => s.field !== sortField),
                { field: sortField, direction: sortDir },
            ],
        }));
    };

    const handleRemoveSort = (field: string) => {
        onChangeDefinition((prev) => ({
            ...prev,
            sorting: prev.sorting.filter((s) => s.field !== field),
        }));
    };

    const formatFilterLiteral = (literal: any): string => {
        if (literal === null || literal === undefined || literal === '') return '(empty)';
        if (Array.isArray(literal)) return `[${literal.map((v) => String(v)).join(', ')}]`;
        if (typeof literal === 'object') return JSON.stringify(literal);
        return String(literal);
    };

    /** True when a filter value is a parameter reference `{ parameter: 'id' }`. */
    const isParameterRef = (value: any): value is { parameter: string } =>
        !!value && typeof value === 'object' && !Array.isArray(value) && typeof value.parameter === 'string';

    // Renders the value control matching the selected field's metadata type.
    const renderFilterLiteralInput = (which: 'single' | 'from' | 'to') => {
        const t = String(selectedFilterFieldMeta?.type || 'string').toLowerCase();
        const value = which === 'to' ? filterLiteralTo : filterLiteral;
        const setValue = which === 'to' ? setFilterLiteralTo : setFilterLiteral;
        const placeholder = isListOperator(filterOp.toUpperCase()) ? 'A,B,C' : '';

        if (t === 'boolean') {
            return (
                <Select value={value} onValueChange={setValue}>
                    <SelectTrigger className="h-7 text-xs bg-white">
                        <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="true">true</SelectItem>
                        <SelectItem value="false">false</SelectItem>
                    </SelectContent>
                </Select>
            );
        }

        // IN / NOT_IN always use a text control so a comma-separated numeric list such as
        // "12,5000" can be typed (a number input would block the comma). The tokens are
        // parsed and validated by type in `handleAddFilter`.
        const isList = isListOperator(filterOp.toUpperCase());
        const inputType = isList
            ? 'text'
            : t === 'date'
              ? 'date'
              : t === 'number' || t === 'currency'
                ? 'number'
                : 'text';

        return (
            <Input
                type={inputType}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={placeholder}
                className="h-7 text-xs bg-white"
            />
        );
    };

    return (
        <div className="flex h-full flex-col bg-white border-r border-neutral-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b px-3 py-2 bg-neutral-50">
                <span className="text-xs font-semibold text-neutral-800 flex items-center gap-1.5">
                    <FolderTree className="h-4 w-4 text-blue-600" />
                    Data & Schema Explorer
                </span>
                <div className="flex items-center gap-1">
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-1.5 text-neutral-600 border-neutral-200 hover:bg-neutral-50"
                        onClick={() => onRefreshMetadata?.()}
                        title="Refresh field metadata from the backend"
                    >
                        <RefreshCw className="h-3 w-3" />
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-1.5 text-blue-600 border-blue-200 hover:bg-blue-50"
                        onClick={handleOpenRelatedModal}
                        title="Discover approved related tables via foreign keys"
                    >
                        <Plus className="h-3 w-3 mr-1" />
                        Related Source
                    </Button>
                </div>
            </div>

            {/* Navigation Tabs */}
            <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col">
                <TabsList className="grid grid-cols-5 h-8 bg-neutral-100 rounded-none border-b p-0.5 text-xs">
                    <TabsTrigger value="fields" className="text-[11px] py-1 px-1">
                        Fields
                    </TabsTrigger>
                    <TabsTrigger value="params" className="text-[11px] py-1 px-1">
                        Params
                    </TabsTrigger>
                    <TabsTrigger value="filters" className="text-[11px] py-1 px-1">
                        Filters
                    </TabsTrigger>
                    <TabsTrigger value="groups" className="text-[11px] py-1 px-1">
                        Groups
                    </TabsTrigger>
                    <TabsTrigger value="sort" className="text-[11px] py-1 px-1">
                        Sort
                    </TabsTrigger>
                </TabsList>

                {/* Tab: Fields & Sources Tree */}
                <TabsContent value="fields" className="flex-1 overflow-hidden m-0 p-0 flex flex-col">
                    <div className="p-2 border-b bg-neutral-50/50 flex items-center justify-between text-xs text-neutral-500">
                        <span>Selected Data Sources ({definition.dataSources.length})</span>
                    </div>

                    <ScrollArea className="flex-1 p-2">
                        <div className="space-y-3">
                            {definition.dataSources.map((ds) => {
                                const fields = getFields(ds.sourceId);
                                const isExpanded = Boolean(expandedSources[ds.sourceId]);

                                return (
                                    <div key={ds.id} className="border rounded-md overflow-hidden bg-white">
                                        {/* Source Header */}
                                        <div
                                            className="flex items-center justify-between px-2.5 py-1.5 bg-neutral-100 hover:bg-neutral-200/70 cursor-pointer select-none text-xs"
                                            onClick={() =>
                                                setExpandedSources((prev) => ({
                                                    ...prev,
                                                    [ds.sourceId]: !prev[ds.sourceId],
                                                }))
                                            }
                                        >
                                            <div className="flex items-center gap-1.5 font-semibold text-neutral-800 truncate">
                                                {isExpanded ? (
                                                    <ChevronDown className="h-3.5 w-3.5 text-neutral-500" />
                                                ) : (
                                                    <ChevronRight className="h-3.5 w-3.5 text-neutral-500" />
                                                )}
                                                <Table2 className="h-3.5 w-3.5 text-emerald-600" />
                                                <span>{ds.id}</span>
                                                <span className="text-[10px] text-neutral-500 font-normal">
                                                    ({ds.sourceId})
                                                </span>
                                            </div>

                                            {definition.dataSources.length > 1 && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-5 w-5 p-0 text-neutral-400 hover:text-red-600"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        void handleRemoveSource(ds.id, ds.sourceId);
                                                    }}
                                                    title="Remove source"
                                                >
                                                    <Trash2 className="h-3 w-3" />
                                                </Button>
                                            )}
                                        </div>

                                        {/* Fields List */}
                                        {isExpanded && (
                                            <div className="divide-y divide-neutral-100 py-1">
                                                {fields.length === 0 ? (
                                                    <div className="p-2 text-center text-xs text-neutral-400">
                                                        Loading approved fields…
                                                    </div>
                                                ) : (
                                                    fields.map((f) => {
                                                        const fullFieldId = `${ds.id}.${f.id}`;
                                                        const fieldType = mapReportFieldType(f.type);
                                                        return (
                                                            <div
                                                                key={f.id}
                                                                draggable
                                                                onDragStart={(e) => {
                                                                    e.dataTransfer.setData(
                                                                        'text/plain',
                                                                        JSON.stringify({
                                                                            type: 'field',
                                                                            field: fullFieldId,
                                                                            label: f.name || f.id,
                                                                        }),
                                                                    );
                                                                }}
                                                                onDoubleClick={() =>
                                                                    onAddFieldToCanvas?.(fullFieldId, f.name || f.id)
                                                                }
                                                                className="flex items-center justify-between px-3 py-1 hover:bg-blue-50/60 cursor-grab active:cursor-grabbing text-xs text-neutral-700 select-none group"
                                                                title="Double-click to insert into band, or drag onto canvas"
                                                            >
                                                                <div className="flex items-center gap-2 truncate">
                                                                    <FieldTypeIcon type={fieldType} />
                                                                    <span className="font-medium truncate">
                                                                        {f.name || f.id}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100">
                                                                    <Badge
                                                                        variant="outline"
                                                                        className="text-[9px] py-0 px-1 border-neutral-300 text-neutral-500 uppercase"
                                                                    >
                                                                        {f.type}
                                                                    </Badge>
                                                                </div>
                                                            </div>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </ScrollArea>
                </TabsContent>

                {/* Tab: Parameters */}
                <TabsContent value="params" className="flex-1 overflow-hidden m-0 p-3 flex flex-col space-y-3">
                    <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                        <span className="text-xs font-semibold text-neutral-700 block">Add Parameter</span>
                        <div className="space-y-1">
                            <Label className="text-[11px] text-neutral-600">Identifier</Label>
                            <Input
                                placeholder="e.g. searchText"
                                value={paramId}
                                onChange={(e) => setParamId(e.target.value)}
                                className="h-7 text-xs bg-white"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">Type</Label>
                                <Select value={paramType} onValueChange={(v: any) => setParamType(v)}>
                                    <SelectTrigger className="h-7 text-xs bg-white">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="string">string</SelectItem>
                                        <SelectItem value="number">number</SelectItem>
                                        <SelectItem value="boolean">boolean</SelectItem>
                                        <SelectItem value="date">date</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">Default Value</Label>
                                <Input
                                    placeholder="Optional"
                                    value={paramDefault}
                                    onChange={(e) => setParamDefault(e.target.value)}
                                    className="h-7 text-xs bg-white"
                                />
                            </div>
                        </div>
                        <Button
                            size="sm"
                            className="w-full h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white mt-1"
                            onClick={handleAddParameter}
                        >
                            <Plus className="h-3 w-3 mr-1" />
                            Add Parameter
                        </Button>
                    </div>

                    <ScrollArea className="flex-1 border rounded-md bg-white p-2">
                        {definition.parameters.length === 0 ? (
                            <div className="text-center text-xs text-neutral-400 py-4">No parameters declared.</div>
                        ) : (
                            <div className="space-y-1.5">
                                {definition.parameters.map((p) => (
                                    <div
                                        key={p.id}
                                        className="flex items-center justify-between p-1.5 border rounded bg-neutral-50/60 text-xs"
                                    >
                                        <div>
                                            <span className="font-semibold text-neutral-800">{p.id}</span>
                                            <span className="text-neutral-500 text-[10px] ml-1">({p.type})</span>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-5 w-5 p-0 text-neutral-400 hover:text-red-600"
                                            onClick={() => handleRemoveParameter(p.id)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </TabsContent>

                {/* Tab: Filters */}
                <TabsContent value="filters" className="flex-1 overflow-hidden m-0 p-3 flex flex-col space-y-3">
                    <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                        <span className="text-xs font-semibold text-neutral-700 block">Add Template Filter</span>
                        <div className="space-y-1">
                            <Label className="text-[11px] text-neutral-600">Field</Label>
                            <Select value={filterField} onValueChange={setFilterField}>
                                <SelectTrigger className="h-7 text-xs bg-white">
                                    <SelectValue placeholder="Select Field" />
                                </SelectTrigger>
                                <SelectContent>
                                    {allApprovedFields.map((f) => (
                                        <SelectItem key={f.fullId} value={f.fullId}>
                                            {f.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">Operator</Label>
                                <Select value={filterOp} onValueChange={setFilterOp}>
                                    <SelectTrigger className="h-7 text-xs bg-white">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableFilterOperators.map((op) => (
                                            <SelectItem key={op} value={op}>
                                                {op}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">Value Source</Label>
                                <Select
                                    value={filterValueMode}
                                    onValueChange={(v: any) => setFilterValueMode(v)}
                                    disabled={isNullOperator(filterOp.toUpperCase())}
                                >
                                    <SelectTrigger className="h-7 text-xs bg-white">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="literal">Literal Value</SelectItem>
                                        <SelectItem value="parameter">Parameter Binding</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {isNullOperator(filterOp.toUpperCase()) ? (
                            <p className="text-[10px] text-neutral-500">
                                This operator does not require a value.
                            </p>
                        ) : filterValueMode === 'parameter' ? (
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">Parameter</Label>
                                <Select value={filterParam} onValueChange={setFilterParam}>
                                    <SelectTrigger className="h-7 text-xs bg-white">
                                        <SelectValue placeholder="Select parameter" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {definition.parameters.length === 0 ? (
                                            <div className="px-2 py-1.5 text-[11px] text-neutral-400">
                                                No parameters declared
                                            </div>
                                        ) : (
                                            definition.parameters.map((p) => (
                                                <SelectItem key={p.id} value={p.id}>
                                                    {p.id}
                                                </SelectItem>
                                            ))
                                        )}
                                    </SelectContent>
                                </Select>
                            </div>
                        ) : isBetweenOperator(filterOp.toUpperCase()) ? (
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label className="text-[11px] text-neutral-600">From</Label>
                                    {renderFilterLiteralInput('from')}
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[11px] text-neutral-600">To</Label>
                                    {renderFilterLiteralInput('to')}
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">
                                    {isListOperator(filterOp.toUpperCase()) ? 'Values (comma separated)' : 'Value'}
                                </Label>
                                {renderFilterLiteralInput('single')}
                            </div>
                        )}

                        <Button
                            size="sm"
                            className="w-full h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white mt-1"
                            onClick={handleAddFilter}
                        >
                            <Plus className="h-3 w-3 mr-1" />
                            Add Filter
                        </Button>
                    </div>

                    <ScrollArea className="flex-1 border rounded-md bg-white p-2">
                        {definition.filters.length === 0 ? (
                            <div className="text-center text-xs text-neutral-400 py-4">No filters declared.</div>
                        ) : (
                            <div className="space-y-1.5">
                                {definition.filters.map((f) => (
                                    <div
                                        key={f.id}
                                        className="flex items-center justify-between p-1.5 border rounded bg-neutral-50/60 text-xs"
                                    >
                                        <div className="truncate mr-1">
                                            <span className="font-semibold text-neutral-800">{f.field}</span>
                                            <span className="text-neutral-500 ml-1 font-mono text-[11px]">
                                                {f.operator}
                                            </span>
                                            {isParameterRef(f.value) ? (
                                                <span className="ml-1 text-[10px] text-blue-600 font-mono">
                                                    :{f.value.parameter}
                                                </span>
                                            ) : (
                                                <span className="ml-1 text-[10px] text-neutral-600 font-mono">
                                                    {formatFilterLiteral(f.value)}
                                                </span>
                                            )}
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-5 w-5 p-0 text-neutral-400 hover:text-red-600"
                                            onClick={() => handleRemoveFilter(f.id)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </TabsContent>

                {/* Tab: Grouping */}
                <TabsContent value="groups" className="flex-1 overflow-hidden m-0 p-3 flex flex-col space-y-3">
                    <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                        <span className="text-xs font-semibold text-neutral-700 block">Add Grouping</span>
                        <div className="space-y-1">
                            <Label className="text-[11px] text-neutral-600">Grouping Field</Label>
                            <Select value={groupField} onValueChange={setGroupField}>
                                <SelectTrigger className="h-7 text-xs bg-white">
                                    <SelectValue placeholder="Select Field" />
                                </SelectTrigger>
                                <SelectContent>
                                    {allApprovedFields.map((f) => (
                                        <SelectItem key={f.fullId} value={f.fullId}>
                                            {f.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[11px] text-neutral-600">Direction</Label>
                            <Select value={groupDir} onValueChange={(v: any) => setGroupDir(v)}>
                                <SelectTrigger className="h-7 text-xs bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ASC">Ascending (ASC)</SelectItem>
                                    <SelectItem value="DESC">Descending (DESC)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button
                            size="sm"
                            className="w-full h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white mt-1"
                            onClick={handleAddGroup}
                        >
                            <Plus className="h-3 w-3 mr-1" />
                            Add Group
                        </Button>
                    </div>

                    <ScrollArea className="flex-1 border rounded-md bg-white p-2">
                        {definition.groups.length === 0 ? (
                            <div className="text-center text-xs text-neutral-400 py-4">No grouping declared.</div>
                        ) : (
                            <div className="space-y-1.5">
                                {definition.groups.map((g) => (
                                    <div
                                        key={g.field}
                                        className="flex items-center justify-between p-1.5 border rounded bg-neutral-50/60 text-xs"
                                    >
                                        <div>
                                            <span className="font-semibold text-neutral-800">{g.field}</span>
                                            <Badge variant="outline" className="ml-1.5 text-[9px]">
                                                {g.direction || 'ASC'}
                                            </Badge>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-5 w-5 p-0 text-neutral-400 hover:text-red-600"
                                            onClick={() => handleRemoveGroup(g.field)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </TabsContent>

                {/* Tab: Sorting */}
                <TabsContent value="sort" className="flex-1 overflow-hidden m-0 p-3 flex flex-col space-y-3">
                    <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                        <span className="text-xs font-semibold text-neutral-700 block">Add Sort Rule</span>
                        <div className="space-y-1">
                            <Label className="text-[11px] text-neutral-600">Field</Label>
                            <Select value={sortField} onValueChange={setSortField}>
                                <SelectTrigger className="h-7 text-xs bg-white">
                                    <SelectValue placeholder="Select Field" />
                                </SelectTrigger>
                                <SelectContent>
                                    {allApprovedFields.map((f) => (
                                        <SelectItem key={f.fullId} value={f.fullId}>
                                            {f.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[11px] text-neutral-600">Direction</Label>
                            <Select value={sortDir} onValueChange={(v: any) => setSortDir(v)}>
                                <SelectTrigger className="h-7 text-xs bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ASC">Ascending (ASC)</SelectItem>
                                    <SelectItem value="DESC">Descending (DESC)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <Button
                            size="sm"
                            className="w-full h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white mt-1"
                            onClick={handleAddSort}
                        >
                            <Plus className="h-3 w-3 mr-1" />
                            Add Sort
                        </Button>
                    </div>

                    <ScrollArea className="flex-1 border rounded-md bg-white p-2">
                        {definition.sorting.length === 0 ? (
                            <div className="text-center text-xs text-neutral-400 py-4">No sorting declared.</div>
                        ) : (
                            <div className="space-y-1.5">
                                {definition.sorting.map((s) => (
                                    <div
                                        key={s.field}
                                        className="flex items-center justify-between p-1.5 border rounded bg-neutral-50/60 text-xs"
                                    >
                                        <div>
                                            <span className="font-semibold text-neutral-800">{s.field}</span>
                                            <Badge variant="outline" className="ml-1.5 text-[9px]">
                                                {s.direction}
                                            </Badge>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-5 w-5 p-0 text-neutral-400 hover:text-red-600"
                                            onClick={() => handleRemoveSort(s.field)}
                                        >
                                            <Trash2 className="h-3 w-3" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </TabsContent>
            </Tabs>

            {/* Modal: Add Related Source */}
            <Dialog open={relatedModalOpen} onOpenChange={setRelatedModalOpen}>
                <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Add Related Data Source</DialogTitle>
                        <DialogDescription>
                            BE discovers relationships from existing foreign keys. Select an approved related table to bind.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="py-2">
                        {loadingRelated ? (
                            <div className="p-8 text-center text-xs text-neutral-500">
                                Discovering related sources…
                            </div>
                        ) : relatedCandidates.length === 0 ? (
                            <div className="p-6 text-center text-xs text-neutral-500">
                                No additional related sources found for current tables.
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <Label className="text-xs font-semibold">Select Related Source</Label>
                                <Select value={selectedRelatedId} onValueChange={setSelectedRelatedId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Choose table" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {relatedCandidates.map((cand) => (
                                            <SelectItem key={cand.id} value={cand.id}>
                                                {cand.name || cand.id} ({cand.id})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRelatedModalOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={handleAddRelatedSource}
                            disabled={!selectedRelatedId || loadingRelated}
                        >
                            Add Source
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Modal: Remove Source with dependent references */}
            <Dialog open={!!pendingRemoval} onOpenChange={(open) => !open && setPendingRemoval(null)}>
                <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle className="text-amber-700 flex items-center gap-2">
                            <AlertCircle className="h-5 w-5" />
                            Confirm removing this source
                        </DialogTitle>
                        <DialogDescription>
                            Removing this source also removes the references below so no broken bindings remain.
                            {pendingRemoval && pendingRemoval.descendants.length > 0
                                ? ' The sources listed as disconnected are only reachable through this one, so they will be removed with it.'
                                : ''}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2 max-h-64 overflow-auto space-y-3">
                        {pendingRemoval && pendingRemoval.references.length > 0 && (
                            <div>
                                <p className="text-[11px] font-semibold text-neutral-700 mb-1">
                                    References that will be removed
                                </p>
                                <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-5">
                                    {pendingRemoval.references.map((ref, idx) => (
                                        <li key={idx}>{ref}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {pendingRemoval && pendingRemoval.descendants.length > 0 && (
                            <div>
                                <p className="text-[11px] font-semibold text-rose-700 mb-1">
                                    Sources that become disconnected and will also be removed
                                </p>
                                <ul className="space-y-1 text-xs text-neutral-700 list-disc pl-5">
                                    {pendingRemoval.descendants.map((d) => (
                                        <li key={d.id}>
                                            {d.id} <span className="text-neutral-500">({d.sourceId})</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPendingRemoval(null)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-rose-600 hover:bg-rose-700 text-white"
                            onClick={confirmRemoveSource}
                        >
                            Remove Source & Dependents
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}

function FieldTypeIcon({ type }: { type: string }) {
    switch (type) {
        case 'number':
            return <Hash className="h-3.5 w-3.5 text-blue-500 shrink-0" />;
        case 'currency':
            return <DollarSign className="h-3.5 w-3.5 text-emerald-600 shrink-0" />;
        case 'boolean':
            return <ToggleLeft className="h-3.5 w-3.5 text-amber-500 shrink-0" />;
        case 'date':
            return <Calendar className="h-3.5 w-3.5 text-rose-500 shrink-0" />;
        default:
            return <Type className="h-3.5 w-3.5 text-purple-500 shrink-0" />;
    }
}
