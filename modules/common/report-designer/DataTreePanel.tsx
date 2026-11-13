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
    type ReportDefinition,
    type ReportDataSourceSummary,
    type ReportField,
    type ReportParameter,
    type ReportFilter,
    type ReportSort,
    type ReportGroup,
} from '@/api-queries/report-designer';
import { mapReportFieldType } from './report-designer';
import { toast } from 'sonner';

interface DataTreePanelProps {
    definition: ReportDefinition;
    onChangeDefinition: (updater: (prev: ReportDefinition) => ReportDefinition) => void;
    onAddFieldToCanvas?: (fieldId: string, label: string) => void;
    filterOperators?: string[];
    controlledFunctions?: string[];
}

export function DataTreePanel({
    definition,
    onChangeDefinition,
    onAddFieldToCanvas,
    filterOperators = ['=', '!=', '>', '<', '>=', '<=', 'CONTAINS', 'BETWEEN', 'IN'],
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

    // Fields cache: sourceId -> ReportField[]
    const [fieldsCache, setFieldsCache] = React.useState<Record<string, ReportField[]>>({});
    const [expandedSources, setExpandedSources] = React.useState<Record<string, boolean>>({
        [definition.dataSources[0]?.sourceId || 'STOCK']: true,
    });

    // Load fields for all definition dataSources
    React.useEffect(() => {
        definition.dataSources.forEach((ds) => {
            if (!fieldsCache[ds.sourceId]) {
                getReportDataSourceFn(ds.sourceId)
                    .then((resp) => {
                        setFieldsCache((prev) => ({
                            ...prev,
                            [ds.sourceId]: resp.data?.fields || [],
                        }));
                    })
                    .catch(() => {});
            }
        });
    }, [definition.dataSources, fieldsCache]);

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
            toast.error(error?.response?.data?.message || 'Failed to fetch related data sources.');
        } finally {
            setLoadingRelated(false);
        }
    };

    const handleAddRelatedSource = async () => {
        if (!selectedRelatedId) return;
        const exists = definition.dataSources.some((d) => d.sourceId === selectedRelatedId);
        if (exists) {
            toast.error('This data source is already added.');
            return;
        }

        const candidate = relatedCandidates.find((c) => c.id === selectedRelatedId);
        const bindingId = (candidate?.name || selectedRelatedId)
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');

        // Fetch fields
        try {
            const resp = await getReportDataSourceFn(selectedRelatedId);
            setFieldsCache((prev) => ({
                ...prev,
                [selectedRelatedId]: resp.data?.fields || [],
            }));
        } catch {}

        onChangeDefinition((prev) => ({
            ...prev,
            dataSources: [
                ...prev.dataSources,
                { id: bindingId, sourceId: selectedRelatedId },
            ],
        }));

        setExpandedSources((prev) => ({ ...prev, [selectedRelatedId]: true }));
        setRelatedModalOpen(false);
        toast.success(`Added related source ${candidate?.name || selectedRelatedId}`);
    };

    const handleRemoveSource = (bindingId: string, sourceId: string) => {
        if (definition.dataSources.length <= 1) {
            toast.error('At least one data source is required.');
            return;
        }
        onChangeDefinition((prev) => ({
            ...prev,
            dataSources: prev.dataSources.filter((d) => d.id !== bindingId),
        }));
    };

    // Parameter Add Form State
    const [paramId, setParamId] = React.useState('');
    const [paramType, setParamType] = React.useState<'string' | 'number' | 'boolean' | 'date'>('string');
    const [paramDefault, setParamDefault] = React.useState('');

    const handleAddParameter = () => {
        if (!paramId.trim()) return;
        const cleanId = paramId.trim().replace(/[^a-zA-Z0-9_]/g, '');
        if (definition.parameters.some((p) => p.id === cleanId)) {
            toast.error('Parameter identifier already exists.');
            return;
        }
        onChangeDefinition((prev) => ({
            ...prev,
            parameters: [
                ...prev.parameters,
                {
                    id: cleanId,
                    type: paramType,
                    required: false,
                    defaultValue: paramDefault,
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
    const [filterParam, setFilterParam] = React.useState('');

    const allApprovedFields = React.useMemo(() => {
        const list: { fullId: string; label: string }[] = [];
        for (const ds of definition.dataSources) {
            const fields = fieldsCache[ds.sourceId] || [];
            for (const f of fields) {
                list.push({
                    fullId: `${ds.id}.${f.id}`,
                    label: `${ds.id}.${f.name || f.id}`,
                });
            }
        }
        return list;
    }, [definition.dataSources, fieldsCache]);

    React.useEffect(() => {
        if (allApprovedFields.length > 0 && !filterField) {
            setFilterField(allApprovedFields[0].fullId);
        }
    }, [allApprovedFields, filterField]);

    const handleAddFilter = () => {
        if (!filterField) return;
        const newFilterId = `filter_${Date.now().toString(36)}`;
        onChangeDefinition((prev) => ({
            ...prev,
            filters: [
                ...prev.filters,
                {
                    id: newFilterId,
                    field: filterField,
                    operator: filterOp,
                    value: filterParam ? { parameter: filterParam } : '',
                },
            ],
        }));
    };

    const handleRemoveFilter = (id: string) => {
        onChangeDefinition((prev) => ({
            ...prev,
            filters: prev.filters.filter((f) => f.id !== id),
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

    return (
        <div className="flex h-full flex-col bg-white border-r border-neutral-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b px-3 py-2 bg-neutral-50">
                <span className="text-xs font-semibold text-neutral-800 flex items-center gap-1.5">
                    <FolderTree className="h-4 w-4 text-blue-600" />
                    Data & Schema Explorer
                </span>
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

            {/* Navigation Tabs */}
            <Tabs value={tab} onValueChange={setTab} className="flex-1 flex flex-col">
                <TabsList className="grid grid-cols-4 h-8 bg-neutral-100 rounded-none border-b p-0.5 text-xs">
                    <TabsTrigger value="fields" className="text-[11px] py-1 px-1">
                        Fields
                    </TabsTrigger>
                    <TabsTrigger value="params" className="text-[11px] py-1 px-1">
                        Params
                    </TabsTrigger>
                    <TabsTrigger value="filters" className="text-[11px] py-1 px-1">
                        Filters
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
                                const fields = fieldsCache[ds.sourceId] || [];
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
                                                        handleRemoveSource(ds.id, ds.sourceId);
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
                                        {filterOperators.map((op) => (
                                            <SelectItem key={op} value={op}>
                                                {op}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-1">
                                <Label className="text-[11px] text-neutral-600">Parameter Binding</Label>
                                <Select value={filterParam} onValueChange={setFilterParam}>
                                    <SelectTrigger className="h-7 text-xs bg-white">
                                        <SelectValue placeholder="(None)" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="">(Literal)</SelectItem>
                                        {definition.parameters.map((p) => (
                                            <SelectItem key={p.id} value={p.id}>
                                                {p.id}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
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
                                            {f.value?.parameter && (
                                                <span className="ml-1 text-[10px] text-blue-600 font-mono">
                                                    :{f.value.parameter}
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
                <DialogContent className="max-w-md">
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
