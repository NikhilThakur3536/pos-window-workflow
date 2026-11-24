'use client';

import * as React from 'react';
import {
    Settings,
    Layers,
    Type,
    FileText,
    Image as ImageIcon,
    Table2,
    Trash2,
    Sliders,
    Maximize2,
    AlignLeft,
    AlignCenter,
    AlignRight,
    Bold,
    Italic,
    Calculator,
    Plus,
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { notifyReportError, notifyReportSuccess } from '@/api-queries/report-designer';
import type {
    ReportDefinition,
    ReportElement,
    ReportBand,
    ReportPageConfig,
    ReportExpression,
    ReportField,
    ReportTableColumn,
} from '@/api-queries/report-designer';
import { getPageMargins } from './report-designer';

/** Display-only numeric formats offered for field/expression/table cells. */
const DISPLAY_FORMAT_OPTIONS: Array<{ value: string; label: string }> = [
    { value: 'default', label: 'Default' },
    { value: 'number', label: 'number' },
    { value: 'currency', label: 'currency' },
    { value: '0.00', label: '0.00' },
    { value: '0.000', label: '0.000' },
];

interface FieldOption {
    value: string;
    label: string;
    aggregations: string[];
}

const AGGREGATE_FUNCTIONS = new Set(['SUM', 'AVG', 'MIN', 'MAX']);

function isAggregateFunction(functionName?: string): boolean {
    return AGGREGATE_FUNCTIONS.has(String(functionName || '').toUpperCase());
}

function supportsAggregation(option: FieldOption, functionName: string): boolean {
    const wanted = functionName.toLowerCase();
    return option.aggregations.some((aggregation) => aggregation.toLowerCase() === wanted);
}

interface ObjectInspectorPanelProps {
    definition: ReportDefinition;
    selectedBandId?: string;
    selectedElementId?: string;
    onUpdateElement: (bandId: string, elementId: string, updates: Partial<ReportElement>) => void;
    onDeleteElement: (bandId: string, elementId: string) => void;
    onUpdateBand: (bandId: string, updates: Partial<ReportBand>) => void;
    onDeleteBand: (bandId: string) => void;
    onUpdatePage: (updates: Partial<ReportPageConfig>) => void;
    controlledFunctions?: string[];
    /** Field metadata per data source (sourceId -> fields) from the backend. */
    dataSourceFields?: Record<string, ReportField[]>;
}

export function ObjectInspectorPanel({
    definition,
    selectedBandId,
    selectedElementId,
    onUpdateElement,
    onDeleteElement,
    onUpdateBand,
    onDeleteBand,
    onUpdatePage,
    controlledFunctions = ['SUM', 'AVG', 'COUNT', 'MIN', 'MAX', 'ROUND', 'IF'],
    dataSourceFields,
}: ObjectInspectorPanelProps) {
    // Find selected element and its band
    const selectedInfo = React.useMemo(() => {
        if (!selectedElementId) return null;
        for (const band of definition.bands) {
            const el = band.elements.find((e) => e.id === selectedElementId);
            if (el) return { band, element: el };
        }
        return null;
    }, [definition.bands, selectedElementId]);

    // Find selected band if no element selected
    const selectedBand = React.useMemo(() => {
        if (selectedInfo) return selectedInfo.band;
        if (!selectedBandId) return null;
        return definition.bands.find((b) => b.id === selectedBandId) || null;
    }, [definition.bands, selectedBandId, selectedInfo]);

    // Normalised page margins (supports both `margin` and legacy `margins`).
    const pageMargins = React.useMemo(() => getPageMargins(definition.page), [definition.page]);

    // Bindable field options grouped by data source binding, built from backend metadata.
    // Values use the logical binding id so the backend resolves <bindingId>.<fieldId>.
    const fieldGroups = React.useMemo(
        () =>
            definition.dataSources.map((ds) => ({
                bindingId: ds.id,
                options: (dataSourceFields?.[ds.sourceId] || []).map((field) => ({
                    value: `${ds.id}.${field.id}`,
                    label: field.name || field.id,
                    aggregations: (field.aggregations || []).map((name) => String(name).toLowerCase()),
                })),
            })),
        [definition.dataSources, dataSourceFields],
    );

    const allFieldOptions = React.useMemo(() => fieldGroups.flatMap((group) => group.options), [fieldGroups]);

    // Grouping options for group header/footer bands: prefer the declared groups so the
    // band binds to a real grouping, otherwise fall back to all bindable fields.
    const groupingOptions = React.useMemo(() => {
        if (definition.groups.length > 0) {
            return definition.groups.map((g) => {
                const option = allFieldOptions.find((o) => o.value === g.field);
                return { value: g.field, label: option?.label || g.field };
            });
        }
        return allFieldOptions;
    }, [definition.groups, allFieldOptions]);

    // ---- Table column helpers ----
    const handleAddTableColumn = () => {
        if (!selectedInfo) return;
        const columns = selectedInfo.element.columns || [];
        if (columns.length >= 50) {
            notifyReportError('A table can have at most 50 columns.');
            return;
        }
        onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
            columns: [
                ...columns,
                {
                    id: `col_${Date.now().toString(36)}`,
                    header: `Heading ${columns.length + 1}`,
                    field: allFieldOptions[0]?.value || '',
                    width: 30,
                },
            ],
        });
    };

    const handleUpdateTableColumn = (
        colId: string,
        updates: Partial<ReportTableColumn>,
    ) => {
        if (!selectedInfo) return;
        onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
            columns: (selectedInfo.element.columns || []).map((c) =>
                c.id === colId ? { ...c, ...updates } : c,
            ),
        });
    };

    const handleRemoveTableColumn = (colId: string) => {
        if (!selectedInfo) return;
        onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
            columns: (selectedInfo.element.columns || []).filter((c) => c.id !== colId),
        });
    };

    // Renders a dropdown of backend fields. A value that is not in the metadata (for
    // example from an older template) is still shown so it is never silently dropped.
    // Aggregate functions additionally filter by the backend `fields[].aggregations` list;
    // COUNT and all non-aggregate pickers continue to offer every field.
    const renderFieldSelect = (
        value: string | undefined,
        onChange: (next: string) => void,
        className = 'h-8 text-xs font-mono bg-white',
        allowedFunction?: string,
    ) => {
        const restrictToAggregates = allowedFunction && isAggregateFunction(allowedFunction);
        const optionGroups = restrictToAggregates
            ? fieldGroups.map((group) => ({
                  ...group,
                  options: group.options.filter((option) => supportsAggregation(option, allowedFunction!)),
              }))
            : fieldGroups;
        const availableCount = optionGroups.reduce((count, group) => count + group.options.length, 0);
        const isKnown = !!value && allFieldOptions.some((option) => option.value === value);
        const isAllowed = !!value && optionGroups.some((group) => group.options.some((o) => o.value === value));
        const showLegacyValue = !!value && !isKnown;
        const singleGroup = optionGroups.length === 1;

        return (
            <Select value={isAllowed || showLegacyValue ? value || '' : ''} onValueChange={onChange}>
                <SelectTrigger className={className}>
                    <SelectValue placeholder="Select a field" />
                </SelectTrigger>
                <SelectContent>
                    {showLegacyValue && <SelectItem value={value!}>{value}</SelectItem>}
                    {availableCount === 0 && !showLegacyValue && (
                        <SelectItem value="__none__" disabled>
                            No fields available
                        </SelectItem>
                    )}
                    {singleGroup
                        ? optionGroups[0].options.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                  {option.label}
                              </SelectItem>
                          ))
                        : optionGroups.map((group) => (
                              <SelectGroup key={group.bindingId}>
                                  <SelectLabel>{group.bindingId}</SelectLabel>
                                  {group.options.length === 0 ? (
                                      <SelectItem value={`__empty__${group.bindingId}`} disabled>
                                          No fields available
                                      </SelectItem>
                                  ) : (
                                      group.options.map((option) => (
                                          <SelectItem key={option.value} value={option.value}>
                                              {option.label}
                                          </SelectItem>
                                      ))
                                  )}
                              </SelectGroup>
                          ))}
                </SelectContent>
            </Select>
        );
    };

    // Image file upload handler (<750KB)
    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !selectedInfo) return;

        if (file.size > 750 * 1024) {
            notifyReportError('Image must be under 750KB. Resize or compress the image before uploading.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target?.result as string;
            if (base64) {
                // Use `src` consistently for new embedded images.
                onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                    src: base64,
                });
                notifyReportSuccess('Embedded image updated');
            }
        };
        reader.readAsDataURL(file);
    };

    /**
     * Renders the controlled-expression editor. IF needs exactly three arguments
     * (condition, true value, false value), so it gets dedicated controls instead of the
     * single-argument form that always produced an invalid expression.
     */
    const renderExpressionEditor = () => {
        if (!selectedInfo) return null;
        const expr = selectedInfo.element.expression;
        const fn = expr?.name || 'COUNT';
        const args = Array.isArray(expr?.args) ? expr!.args! : [];

        const applyExpression = (next: ReportExpression) => {
            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, { expression: next });
        };

        const handleFunctionChange = (nextFn: string) => {
            const aggregate = isAggregateFunction(nextFn);
            const firstAllowedField = aggregate
                ? allFieldOptions.find((option) => supportsAggregation(option, nextFn))?.value || ''
                : allFieldOptions[0]?.value || '';
            const currentArg = args[0]?.field || firstAllowedField;

            if (aggregate && currentArg) {
                const chosen = allFieldOptions.find((option) => option.value === currentArg);
                if (chosen && !supportsAggregation(chosen, nextFn)) {
                    notifyReportError(
                        `${nextFn.toUpperCase()} cannot use "${chosen.label}". Choose a field that supports ${nextFn.toUpperCase()}.`,
                    );
                    applyExpression({
                        type: 'function',
                        name: nextFn,
                        args: [{ type: 'field', field: '' }],
                    });
                    return;
                }
            }

            if (nextFn === 'IF') {
                applyExpression({
                    type: 'function',
                    name: 'IF',
                    args: [
                        {
                            type: 'binary',
                            operator: '=',
                            left: { type: 'field', field: currentArg },
                            right: { type: 'literal', value: '' },
                        },
                        { type: 'field', field: '' },
                        { type: 'field', field: '' },
                    ],
                });
                return;
            }
            applyExpression({
                type: 'function',
                name: nextFn,
                args: [{ type: 'field', field: currentArg }],
            });
        };

        const functionSelect = (
            <div className="space-y-1">
                <Label className="text-[10px] text-neutral-500">Function</Label>
                <Select value={fn} onValueChange={handleFunctionChange}>
                    <SelectTrigger className="h-7 text-xs bg-white">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        {controlledFunctions.map((name) => (
                            <SelectItem key={name} value={name}>
                                {name}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>
        );

        if (fn === 'IF') {
            const condition = args[0]?.type === 'binary' ? args[0] : undefined;
            const leftField = condition?.left?.field || '';
            const operator = condition?.operator || '=';
            const rightValue = condition?.right?.value ?? '';
            const trueField = args[1]?.field || '';
            const falseField = args[2]?.field || '';

            const buildIf = (parts: {
                leftField?: string;
                operator?: string;
                value?: any;
                trueField?: string;
                falseField?: string;
            }): ReportExpression => ({
                type: 'function',
                name: 'IF',
                args: [
                    {
                        type: 'binary',
                        operator: parts.operator ?? operator,
                        left: { type: 'field', field: parts.leftField ?? leftField },
                        right: { type: 'literal', value: parts.value ?? rightValue },
                    },
                    { type: 'field', field: parts.trueField ?? trueField },
                    { type: 'field', field: parts.falseField ?? falseField },
                ],
            });

            return (
                <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                    <span className="text-[11px] font-semibold text-neutral-700 flex items-center gap-1">
                        <Calculator className="h-3 w-3 text-blue-600" />
                        IF (condition, true value, false value)
                    </span>
                    {functionSelect}
                    <div className="space-y-1">
                        <Label className="text-[10px] text-neutral-500">Condition — Field</Label>
                        {renderFieldSelect(
                            leftField,
                            (next) => applyExpression(buildIf({ leftField: next })),
                            'h-7 text-xs bg-white font-mono',
                        )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <Label className="text-[10px] text-neutral-500">Operator</Label>
                            <Select
                                value={operator}
                                onValueChange={(op) => applyExpression(buildIf({ operator: op }))}
                            >
                                <SelectTrigger className="h-7 text-xs bg-white">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {['=', '!=', '>', '<', '>=', '<='].map((op) => (
                                        <SelectItem key={op} value={op}>
                                            {op}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[10px] text-neutral-500">Compare Value</Label>
                            <Input
                                value={rightValue ?? ''}
                                onChange={(e) => applyExpression(buildIf({ value: e.target.value }))}
                                className="h-7 text-xs bg-white"
                            />
                        </div>
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[10px] text-neutral-500">True Result — Field</Label>
                        {renderFieldSelect(
                            trueField,
                            (next) => applyExpression(buildIf({ trueField: next })),
                            'h-7 text-xs bg-white font-mono',
                        )}
                    </div>
                    <div className="space-y-1">
                        <Label className="text-[10px] text-neutral-500">False Result — Field</Label>
                        {renderFieldSelect(
                            falseField,
                            (next) => applyExpression(buildIf({ falseField: next })),
                            'h-7 text-xs bg-white font-mono',
                        )}
                    </div>
                    {(!leftField || !trueField || !falseField) && (
                        <p className="text-[10px] text-rose-600">
                            Select a condition field and both result fields before saving.
                        </p>
                    )}
                </div>
            );
        }

        return (
            <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                <span className="text-[11px] font-semibold text-neutral-700 block flex items-center gap-1">
                    <Calculator className="h-3 w-3 text-blue-600" />
                    Controlled Expression
                </span>
                {functionSelect}
                <div className="space-y-1">
                    <Label className="text-[10px] text-neutral-500">Argument Field</Label>
                    {renderFieldSelect(
                        args[0]?.field,
                        (next) =>
                            applyExpression({
                                type: 'function',
                                name: fn,
                                args: [{ type: 'field', field: next }],
                            }),
                        'h-7 text-xs bg-white font-mono',
                        fn,
                    )}
                </div>
                {!args[0]?.field && (
                    <p className="text-[10px] text-rose-600">
                        Select a function and an argument field before saving.
                    </p>
                )}
            </div>
        );
    };

    return (
        <div className="flex h-full flex-col bg-white border-l border-neutral-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b px-3 py-2 bg-neutral-50">
                <span className="text-xs font-semibold text-neutral-800 flex items-center gap-1.5">
                    <Sliders className="h-4 w-4 text-blue-600" />
                    Properties Inspector
                </span>
                <span className="text-[11px] font-mono text-neutral-500">
                    {selectedInfo ? 'Element' : selectedBand ? 'Band' : 'Page'}
                </span>
            </div>

            <ScrollArea className="flex-1 p-3">
                {/* 1. Element Properties */}
                {selectedInfo ? (
                    <div className="space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b">
                            <div>
                                <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                                    {selectedInfo.element.type}
                                </span>
                                <span className="text-[10px] text-neutral-500 block">
                                    ID: {selectedInfo.element.id}
                                </span>
                            </div>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-rose-600 hover:bg-rose-50 px-2"
                                onClick={() =>
                                    onDeleteElement(selectedInfo.band.id, selectedInfo.element.id)
                                }
                            >
                                <Trash2 className="h-3.5 w-3.5 mr-1" />
                                Delete
                            </Button>
                        </div>

                        {/* Content Configuration */}
                        {selectedInfo.element.type === 'text' && (
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-neutral-700">Text Content</Label>
                                <Input
                                    value={selectedInfo.element.text || ''}
                                    onChange={(e) =>
                                        onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                            text: e.target.value,
                                        })
                                    }
                                    className="h-8 text-xs"
                                />
                            </div>
                        )}

                        {selectedInfo.element.type === 'field' && (
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-neutral-700">Bound Field</Label>
                                {renderFieldSelect(selectedInfo.element.field, (next) =>
                                    onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                        field: next,
                                    }),
                                )}
                                <span className="text-[10px] text-neutral-400">
                                    Sent as logicalBinding.fieldName
                                </span>
                            </div>
                        )}

                        {selectedInfo.element.type === 'expression' && renderExpressionEditor()}

                        {selectedInfo.element.type === 'table' && (
                            <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-semibold text-neutral-700 flex items-center gap-1">
                                        <Table2 className="h-3.5 w-3.5 text-emerald-600" />
                                        Table Columns
                                    </span>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-6 text-[10px] px-2"
                                        onClick={handleAddTableColumn}
                                    >
                                        <Plus className="h-3 w-3 mr-1" />
                                        Add
                                    </Button>
                                </div>
                                {(selectedInfo.element.columns || []).length === 0 ? (
                                    <p className="text-[10px] text-neutral-400">
                                        No columns configured. Add a column, set a heading and bind a field.
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {(selectedInfo.element.columns || []).map((col, idx) => (
                                            <div key={col.id} className="space-y-1 border rounded p-1.5 bg-white">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-semibold text-neutral-500">
                                                        Column {idx + 1}
                                                    </span>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-5 w-5 p-0 text-neutral-400 hover:text-red-600"
                                                        onClick={() => handleRemoveTableColumn(col.id)}
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                                <Input
                                                    value={col.header || ''}
                                                    placeholder="Column heading"
                                                    onChange={(e) =>
                                                        handleUpdateTableColumn(col.id, { header: e.target.value })
                                                    }
                                                    className="h-7 text-xs"
                                                />
                                                {renderFieldSelect(
                                                    col.field,
                                                    (next) => handleUpdateTableColumn(col.id, { field: next }),
                                                    'h-7 text-xs bg-white font-mono',
                                                )}
                                                <div className="flex items-center gap-2">
                                                    <Label className="text-[10px] text-neutral-500 w-12">Width</Label>
                                                    <Input
                                                        type="number"
                                                        value={col.width ?? 30}
                                                        onChange={(e) =>
                                                            handleUpdateTableColumn(col.id, {
                                                                width: Math.max(5, Number(e.target.value)),
                                                            })
                                                        }
                                                        className="h-7 text-xs"
                                                    />
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <div className="space-y-1">
                                                        <Label className="text-[10px] text-neutral-500">
                                                            Format
                                                        </Label>
                                                        <Select
                                                            value={col.displayFormat || 'default'}
                                                            onValueChange={(v) =>
                                                                handleUpdateTableColumn(col.id, {
                                                                    displayFormat:
                                                                        v === 'default' ? undefined : v,
                                                                })
                                                            }
                                                        >
                                                            <SelectTrigger className="h-7 text-xs bg-white">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {DISPLAY_FORMAT_OPTIONS.map((opt) => (
                                                                    <SelectItem
                                                                        key={opt.value}
                                                                        value={opt.value}
                                                                    >
                                                                        {opt.label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <Label className="text-[10px] text-neutral-500">
                                                            Align
                                                        </Label>
                                                        <Select
                                                            value={col.style?.alignment || 'left'}
                                                            onValueChange={(v) =>
                                                                handleUpdateTableColumn(col.id, {
                                                                    style: {
                                                                        ...(col.style || {}),
                                                                        alignment: v as
                                                                            | 'left'
                                                                            | 'center'
                                                                            | 'right',
                                                                    },
                                                                })
                                                            }
                                                        >
                                                            <SelectTrigger className="h-7 text-xs bg-white">
                                                                <SelectValue />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                <SelectItem value="left">Left</SelectItem>
                                                                <SelectItem value="center">Center</SelectItem>
                                                                <SelectItem value="right">Right</SelectItem>
                                                            </SelectContent>
                                                        </Select>
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {selectedInfo.element.type === 'image' && (
                            <div className="space-y-2 p-2 bg-neutral-50 border rounded-md">
                                <Label className="text-[11px] font-semibold text-neutral-700 flex items-center gap-1">
                                    <ImageIcon className="h-3.5 w-3.5 text-blue-600" />
                                    Embedded Image Data
                                </Label>
                                {(selectedInfo.element.src || selectedInfo.element.imageData) && (
                                    <img
                                        src={selectedInfo.element.src || selectedInfo.element.imageData}
                                        alt="Embedded report image preview"
                                        className="max-h-24 w-auto border rounded bg-white object-contain"
                                    />
                                )}
                                <input
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleImageUpload}
                                    className="text-xs w-full file:mr-2 file:py-1 file:px-2 file:rounded file:border file:text-xs"
                                />
                                <span className="text-[10px] text-neutral-400 block">
                                    Embedded PNG/JPEG/WebP under 750KB. External URLs are not supported.
                                </span>
                            </div>
                        )}

                        {/* Coordinates & Geometry (in mm) */}
                        <div className="space-y-2">
                            <span className="text-[11px] font-semibold text-neutral-700 block">
                                Position & Dimensions (mm)
                            </span>
                            <div className="grid grid-cols-2 gap-2">
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-neutral-500">X (mm)</Label>
                                    <Input
                                        type="number"
                                        value={selectedInfo.element.x}
                                        onChange={(e) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                x: Number(e.target.value),
                                            })
                                        }
                                        className="h-7 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-neutral-500">Y (mm)</Label>
                                    <Input
                                        type="number"
                                        value={selectedInfo.element.y}
                                        onChange={(e) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                y: Number(e.target.value),
                                            })
                                        }
                                        className="h-7 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-neutral-500">Width (mm)</Label>
                                    <Input
                                        type="number"
                                        value={selectedInfo.element.width}
                                        onChange={(e) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                width: Math.max(5, Number(e.target.value)),
                                            })
                                        }
                                        className="h-7 text-xs"
                                    />
                                </div>
                                <div className="space-y-1">
                                    <Label className="text-[10px] text-neutral-500">Height (mm)</Label>
                                    <Input
                                        type="number"
                                        value={selectedInfo.element.height}
                                        onChange={(e) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                height: Math.max(3, Number(e.target.value)),
                                            })
                                        }
                                        className="h-7 text-xs"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Typography */}
                        <div className="space-y-2">
                            <span className="text-[11px] font-semibold text-neutral-700 block">Typography</span>
                            <div className="flex items-center gap-2">
                                <div className="space-y-1 flex-1">
                                    <Label className="text-[10px] text-neutral-500">Font Size (pt)</Label>
                                    <Input
                                        type="number"
                                        value={selectedInfo.element.fontSize || 10}
                                        onChange={(e) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                fontSize: Number(e.target.value),
                                            })
                                        }
                                        className="h-7 text-xs"
                                    />
                                </div>
                                <div className="flex items-end gap-1 pb-0.5">
                                    <Button
                                        size="sm"
                                        variant={selectedInfo.element.bold ? 'default' : 'outline'}
                                        className="h-7 w-7 p-0"
                                        onClick={() =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                bold: !selectedInfo.element.bold,
                                            })
                                        }
                                        title="Bold"
                                    >
                                        <Bold className="h-3.5 w-3.5" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant={selectedInfo.element.italic ? 'default' : 'outline'}
                                        className="h-7 w-7 p-0"
                                        onClick={() =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                italic: !selectedInfo.element.italic,
                                            })
                                        }
                                        title="Italic"
                                    >
                                        <Italic className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </div>

                            {/* Alignment */}
                            <div className="space-y-1">
                                <Label className="text-[10px] text-neutral-500">Alignment</Label>
                                <div className="flex items-center gap-1">
                                    {(['left', 'center', 'right'] as const).map((align) => (
                                        <Button
                                            key={align}
                                            size="sm"
                                            variant={
                                                (selectedInfo.element.alignment || 'left') === align
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                            className="h-7 flex-1 text-xs"
                                            onClick={() =>
                                                onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                    alignment: align,
                                                })
                                            }
                                        >
                                            {align === 'left' ? (
                                                <AlignLeft className="h-3.5 w-3.5" />
                                            ) : align === 'center' ? (
                                                <AlignCenter className="h-3.5 w-3.5" />
                                            ) : (
                                                <AlignRight className="h-3.5 w-3.5" />
                                            )}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Numeric Format (display-only) */}
                        {(selectedInfo.element.type === 'field' ||
                            selectedInfo.element.type === 'expression') && (
                            <div className="space-y-1">
                                <Label className="text-[11px] font-semibold text-neutral-700">
                                    Numeric Format
                                </Label>
                                <Select
                                    value={selectedInfo.element.displayFormat || 'default'}
                                    onValueChange={(v) =>
                                        onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                            displayFormat: v === 'default' ? undefined : v,
                                        })
                                    }
                                >
                                    <SelectTrigger className="h-8 text-xs bg-white">
                                        <SelectValue placeholder="Default" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {DISPLAY_FORMAT_OPTIONS.map((opt) => (
                                            <SelectItem key={opt.value} value={opt.value}>
                                                {opt.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <span className="text-[10px] text-neutral-400 block">
                                    Display only — values stay numeric in the definition.
                                </span>
                            </div>
                        )}

                        {/* Formatting & Behavior */}
                        <div className="space-y-2 pt-2 border-t">
                            <span className="text-[11px] font-semibold text-neutral-700 block">Behavior</span>
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs text-neutral-600">Border</Label>
                                    <Switch
                                        checked={Boolean(selectedInfo.element.border)}
                                        onCheckedChange={(checked) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                border: checked,
                                            })
                                        }
                                    />
                                </div>
                                <div className="flex items-center justify-between">
                                    <Label className="text-xs text-neutral-600">Word Wrap</Label>
                                    <Switch
                                        checked={Boolean(selectedInfo.element.wordWrap)}
                                        onCheckedChange={(checked) =>
                                            onUpdateElement(selectedInfo.band.id, selectedInfo.element.id, {
                                                wordWrap: checked,
                                            })
                                        }
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                ) : selectedBand ? (
                    /* 2. Band Properties */
                    <div className="space-y-4">
                        <div className="flex items-center justify-between pb-2 border-b">
                            <div>
                                <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                                    Band: {selectedBand.type}
                                </span>
                                <span className="text-[10px] text-neutral-500 block">ID: {selectedBand.id}</span>
                            </div>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 text-xs text-rose-600 hover:bg-rose-50 px-2"
                                onClick={() => onDeleteBand(selectedBand.id)}
                            >
                                <Trash2 className="h-3.5 w-3.5 mr-1" />
                                Delete Band
                            </Button>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold text-neutral-700">Band Height (mm)</Label>
                            <Input
                                type="number"
                                value={selectedBand.height}
                                onChange={(e) =>
                                    onUpdateBand(selectedBand.id, {
                                        height: Math.max(4, Number(e.target.value)),
                                    })
                                }
                                className="h-8 text-xs"
                            />
                        </div>

                        {selectedBand.type === 'masterData' && (
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold text-neutral-700">
                                    Data Source Binding
                                </Label>
                                <Select
                                    value={selectedBand.dataSourceId || definition.dataSources[0]?.id || ''}
                                    onValueChange={(dsId) =>
                                        onUpdateBand(selectedBand.id, { dataSourceId: dsId })
                                    }
                                >
                                    <SelectTrigger className="h-8 text-xs">
                                        <SelectValue placeholder="Select Data Source" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {definition.dataSources.map((ds) => (
                                            <SelectItem key={ds.id} value={ds.id}>
                                                {ds.id} ({ds.sourceId})
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        {(selectedBand.type === 'groupHeader' || selectedBand.type === 'groupFooter') && (
                            <div className="space-y-1">
                                <Label className="text-xs font-semibold text-neutral-700">
                                    Grouping Field
                                </Label>
                                <Select
                                    value={selectedBand.groupField || ''}
                                    onValueChange={(field) =>
                                        onUpdateBand(selectedBand.id, { groupField: field })
                                    }
                                >
                                    <SelectTrigger className="h-8 text-xs">
                                        <SelectValue placeholder="Select grouping field" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {groupingOptions.length === 0 ? (
                                            <SelectItem value="__none__" disabled>
                                                No grouping fields available
                                            </SelectItem>
                                        ) : (
                                            groupingOptions.map((option) => (
                                                <SelectItem key={option.value} value={option.value}>
                                                    {option.label}
                                                </SelectItem>
                                            ))
                                        )}
                                    </SelectContent>
                                </Select>
                                <span className="text-[10px] text-neutral-400 block">
                                    Declare the grouping under the Groups tab, then bind this band to it.
                                </span>
                            </div>
                        )}

                        <div className="text-xs text-neutral-500 pt-2 border-t">
                            Contains <strong>{selectedBand.elements.length}</strong> elements.
                        </div>
                    </div>
                ) : (
                    /* 3. Page Properties */
                    <div className="space-y-4">
                        <div className="pb-2 border-b">
                            <span className="text-xs font-bold text-neutral-800 uppercase tracking-wider">
                                Page Settings
                            </span>
                            <span className="text-[10px] text-neutral-500 block">
                                Paper dimensions, orientation and layout bounds
                            </span>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold text-neutral-700">Paper Size</Label>
                            <Select
                                value={definition.page?.size || 'A4'}
                                onValueChange={(size) => onUpdatePage({ size })}
                            >
                                <SelectTrigger className="h-8 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="A4">A4 (210 × 297 mm)</SelectItem>
                                    <SelectItem value="Letter">Letter (216 × 279 mm)</SelectItem>
                                    <SelectItem value="Legal">Legal (216 × 356 mm)</SelectItem>
                                    <SelectItem value="A3">A3 (297 × 420 mm)</SelectItem>
                                    <SelectItem value="A5">A5 (148 × 210 mm)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold text-neutral-700">Orientation</Label>
                            <Select
                                value={definition.page?.orientation || 'portrait'}
                                onValueChange={(orientation: any) => onUpdatePage({ orientation })}
                            >
                                <SelectTrigger className="h-8 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="portrait">Portrait</SelectItem>
                                    <SelectItem value="landscape">Landscape</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Margins */}
                        <div className="space-y-2">
                            <Label className="text-xs font-semibold text-neutral-700">Margins (mm)</Label>
                            <div className="grid grid-cols-2 gap-2">
                                {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
                                    <div key={side} className="space-y-1">
                                        <Label className="text-[10px] text-neutral-500 capitalize">{side}</Label>
                                        <Input
                                            type="number"
                                            value={pageMargins[side]}
                                            onChange={(e) =>
                                                onUpdatePage({
                                                    margin: {
                                                        ...pageMargins,
                                                        [side]: Number(e.target.value),
                                                    },
                                                })
                                            }
                                            className="h-7 text-xs"
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="space-y-1 pt-2 border-t">
                            <Label className="text-xs font-semibold text-neutral-700">
                                Max Data Rows Per Page
                            </Label>
                            <Input
                                type="number"
                                value={definition.page?.maxRowsPerPage ?? 20}
                                onChange={(e) =>
                                    onUpdatePage({ maxRowsPerPage: Number(e.target.value) })
                                }
                                className="h-8 text-xs"
                            />
                            <span className="text-[10px] text-neutral-400 block">
                                Reduce rows per page if BE reports overflow.
                            </span>
                        </div>
                    </div>
                )}
            </ScrollArea>
        </div>
    );
}
