'use client';

import * as React from 'react';
import {
    Plus,
    Trash2,
    ArrowUp,
    ArrowDown,
    Image as ImageIcon,
    Table2,
    Type,
    Calculator,
    Move,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type {
    ReportDefinition,
    ReportBand,
    ReportElement,
} from '@/api-queries/report-designer';
import {
    mmToPx,
    pxToMm,
    ptToPx,
    getPageDimensionsMm,
    getPageMargins,
} from './report-designer';
import { cn } from '@/lib/utils';

interface ReportCanvasProps {
    definition: ReportDefinition;
    zoomPercent: number;
    selectedBandId?: string;
    selectedElementId?: string;
    onSelectBand: (bandId: string) => void;
    onSelectElement: (bandId: string, elementId: string) => void;
    onSelectPage: () => void;
    onUpdateElement: (bandId: string, elementId: string, updates: Partial<ReportElement>) => void;
    onAddElementToBand: (bandId: string, type: ReportElement['type'], extra?: Partial<ReportElement>) => void;
    onDeleteBand: (bandId: string) => void;
    onReorderBand: (fromIndex: number, toIndex: number) => void;
}

export function ReportCanvas({
    definition,
    zoomPercent,
    selectedBandId,
    selectedElementId,
    onSelectBand,
    onSelectElement,
    onSelectPage,
    onUpdateElement,
    onAddElementToBand,
    onDeleteBand,
    onReorderBand,
}: ReportCanvasProps) {
    const pageDims = React.useMemo(() => {
        return getPageDimensionsMm(definition.page);
    }, [definition.page]);

    const pageMargins = React.useMemo(() => getPageMargins(definition.page), [definition.page]);

    const printableWidthPx = mmToPx(pageDims.printableWidth, zoomPercent);
    const canvasWidthPx = mmToPx(pageDims.width, zoomPercent);

    // Drag-moving element state
    const [draggingElem, setDraggingElem] = React.useState<{
        bandId: string;
        elementId: string;
        startX: number;
        startY: number;
        origX: number;
        origY: number;
    } | null>(null);

    // Resizing element state
    const [resizingElem, setResizingElem] = React.useState<{
        bandId: string;
        elementId: string;
        startX: number;
        startY: number;
        origW: number;
        origH: number;
    } | null>(null);

    // Global pointer move & up listeners for drag & resize
    React.useEffect(() => {
        if (!draggingElem && !resizingElem) return;

        const handlePointerMove = (e: PointerEvent) => {
            if (draggingElem) {
                const deltaXPx = e.clientX - draggingElem.startX;
                const deltaYPx = e.clientY - draggingElem.startY;
                const deltaXMm = pxToMm(deltaXPx, zoomPercent);
                const deltaYMm = pxToMm(deltaYPx, zoomPercent);

                const newX = Math.max(0, Math.round((draggingElem.origX + deltaXMm) * 10) / 10);
                const newY = Math.max(0, Math.round((draggingElem.origY + deltaYMm) * 10) / 10);

                onUpdateElement(draggingElem.bandId, draggingElem.elementId, {
                    x: newX,
                    y: newY,
                });
            } else if (resizingElem) {
                const deltaXPx = e.clientX - resizingElem.startX;
                const deltaYPx = e.clientY - resizingElem.startY;
                const deltaWMm = pxToMm(deltaXPx, zoomPercent);
                const deltaHMm = pxToMm(deltaYPx, zoomPercent);

                const newW = Math.max(5, Math.round((resizingElem.origW + deltaWMm) * 10) / 10);
                const newH = Math.max(3, Math.round((resizingElem.origH + deltaHMm) * 10) / 10);

                onUpdateElement(resizingElem.bandId, resizingElem.elementId, {
                    width: newW,
                    height: newH,
                });
            }
        };

        const handlePointerUp = () => {
            setDraggingElem(null);
            setResizingElem(null);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerUp);
        return () => {
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerUp);
        };
    }, [draggingElem, resizingElem, zoomPercent, onUpdateElement]);

    return (
        <div
            className="min-w-0 flex-1 overflow-auto overflow-x-auto bg-neutral-200/90 py-6 select-none"
            onClick={onSelectPage}
        >
            {/* Page Outline. mx-auto centres a page that fits, but leaves the origin at x=0
                when the page is wider than the viewport so the ruler/title are reachable. */}
            <div
                className="relative mx-auto flex flex-col border border-neutral-300 bg-white shadow-xl"
                style={{
                    width: canvasWidthPx,
                    minHeight: mmToPx(pageDims.height, zoomPercent),
                    paddingLeft: mmToPx(pageMargins.left, zoomPercent),
                    paddingRight: mmToPx(pageMargins.right, zoomPercent),
                    paddingTop: mmToPx(pageMargins.top, zoomPercent),
                    paddingBottom: mmToPx(pageMargins.bottom, zoomPercent),
                }}
                onClick={(e) => {
                    e.stopPropagation();
                    onSelectPage();
                }}
            >
                {/* Millimeter Ruler */}
                <div className="absolute top-0 left-0 right-0 h-4 border-b border-neutral-200 bg-neutral-50/80 flex text-[9px] text-neutral-400 overflow-hidden">
                    {Array.from({ length: Math.ceil(pageDims.width / 10) }).map((_, i) => (
                        <div
                            key={i}
                            className="border-r border-neutral-200 h-full flex items-center justify-start pl-0.5"
                            style={{ width: mmToPx(10, zoomPercent) }}
                        >
                            {i * 10}
                        </div>
                    ))}
                </div>

                {/* Bands Stack */}
                <div className="flex-1 flex flex-col divide-y divide-neutral-300 mt-3 border border-dashed border-neutral-300">
                    {definition.bands.map((band, bandIdx) => {
                        const isBandSelected = selectedBandId === band.id;
                        const bandHeightPx = mmToPx(band.height, zoomPercent);

                        return (
                            <div
                                key={band.id}
                                className={cn(
                                    'relative flex flex-col bg-white transition-colors',
                                    isBandSelected && 'bg-blue-50/20',
                                )}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onSelectBand(band.id);
                                }}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    const raw = e.dataTransfer.getData('text/plain');
                                    if (!raw) return;
                                    try {
                                        const parsed = JSON.parse(raw);
                                        if (parsed.type === 'field' && parsed.field) {
                                            const rect = e.currentTarget.getBoundingClientRect();
                                            const dropXPx = e.clientX - rect.left;
                                            const dropYPx = e.clientY - rect.top;
                                            const dropXMm = Math.max(0, pxToMm(dropXPx, zoomPercent));
                                            const dropYMm = Math.max(0, pxToMm(dropYPx, zoomPercent));

                                            onAddElementToBand(band.id, 'field', {
                                                field: parsed.field,
                                                x: Math.round(dropXMm),
                                                y: Math.min(band.height - 7, Math.round(dropYMm)),
                                                width: 80,
                                                height: 7,
                                                wordWrap: true,
                                            });
                                        }
                                    } catch {}
                                }}
                            >
                                {/* Band Header */}
                                <div
                                    className={cn(
                                        'flex items-center justify-between px-2 py-0.5 text-[10px] font-semibold border-b select-none cursor-pointer',
                                        isBandSelected
                                            ? 'bg-blue-600 text-white'
                                            : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80',
                                    )}
                                >
                                    <div className="flex items-center gap-1.5 truncate">
                                        <Badge
                                            variant="outline"
                                            className={cn(
                                                'text-[9px] py-0 px-1 uppercase font-mono',
                                                isBandSelected ? 'border-white text-white' : 'border-neutral-300',
                                            )}
                                        >
                                            {band.type}
                                        </Badge>
                                        <span>{band.id}</span>
                                        {band.dataSourceId && (
                                            <span className="opacity-75 font-normal">
                                                [{band.dataSourceId}]
                                            </span>
                                        )}
                                        <span className="opacity-60 font-normal">({band.height}mm)</span>
                                    </div>

                                    {/* Band Toolbar */}
                                    <div className="flex items-center gap-1">
                                        {/* Add Element Quick Menu */}
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-4 px-1 text-[10px] text-inherit hover:bg-black/10"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                onAddElementToBand(band.id, 'text', {
                                                    text: 'Sample Text',
                                                    x: 0,
                                                    y: 0,
                                                    width: 60,
                                                    height: 7,
                                                });
                                            }}
                                            title="Add Text Element"
                                        >
                                            <Plus className="h-3 w-3 mr-0.5" />
                                            Text
                                        </Button>

                                        {/* Reorder Buttons */}
                                        {bandIdx > 0 && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-4 w-4 p-0 text-inherit hover:bg-black/10"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onReorderBand(bandIdx, bandIdx - 1);
                                                }}
                                                title="Move Band Up"
                                            >
                                                <ArrowUp className="h-3 w-3" />
                                            </Button>
                                        )}
                                        {bandIdx < definition.bands.length - 1 && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-4 w-4 p-0 text-inherit hover:bg-black/10"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onReorderBand(bandIdx, bandIdx + 1);
                                                }}
                                                title="Move Band Down"
                                            >
                                                <ArrowDown className="h-3 w-3" />
                                            </Button>
                                        )}

                                        {definition.bands.length > 1 && (
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                className="h-4 w-4 p-0 text-inherit hover:text-red-300"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDeleteBand(band.id);
                                                }}
                                                title="Delete Band"
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {/* Band Canvas Body */}
                                <div
                                    className="relative w-full overflow-hidden"
                                    style={{ height: bandHeightPx }}
                                >
                                    {band.elements.map((el) => {
                                        const isElSelected = selectedElementId === el.id;
                                        const elXPx = mmToPx(el.x, zoomPercent);
                                        const elYPx = mmToPx(el.y, zoomPercent);
                                        const elWPx = mmToPx(el.width, zoomPercent);
                                        const elHPx = mmToPx(el.height, zoomPercent);
                                        const elFontSizePx = ptToPx(el.fontSize || 10) * (zoomPercent / 100);

                                        return (
                                            <div
                                                key={el.id}
                                                className={cn(
                                                    'absolute flex items-center overflow-hidden cursor-move transition-shadow',
                                                    isElSelected
                                                        ? 'ring-2 ring-blue-500 z-20 shadow-md bg-white'
                                                        : 'hover:ring-1 hover:ring-blue-300 z-10',
                                                    el.border && 'border border-neutral-800',
                                                    el.wordWrap && 'whitespace-normal',
                                                )}
                                                style={{
                                                    left: elXPx,
                                                    top: elYPx,
                                                    width: elWPx,
                                                    height: elHPx,
                                                    fontSize: elFontSizePx,
                                                    fontWeight: el.bold ? 'bold' : 'normal',
                                                    fontStyle: el.italic ? 'italic' : 'normal',
                                                    justifyContent:
                                                        el.alignment === 'center'
                                                            ? 'center'
                                                            : el.alignment === 'right'
                                                              ? 'flex-end'
                                                              : 'flex-start',
                                                    textAlign: el.alignment || 'left',
                                                }}
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onSelectElement(band.id, el.id);
                                                }}
                                                onPointerDown={(e) => {
                                                    e.stopPropagation();
                                                    onSelectElement(band.id, el.id);
                                                    setDraggingElem({
                                                        bandId: band.id,
                                                        elementId: el.id,
                                                        startX: e.clientX,
                                                        startY: e.clientY,
                                                        origX: el.x,
                                                        origY: el.y,
                                                    });
                                                }}
                                            >
                                                {/* Element Content Render */}
                                                <ElementRenderer element={el} />

                                                {/* Resize Handle on Selected */}
                                                {isElSelected && (
                                                    <div
                                                        className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-blue-600 cursor-se-resize z-30"
                                                        onPointerDown={(e) => {
                                                            e.stopPropagation();
                                                            setResizingElem({
                                                                bandId: band.id,
                                                                elementId: el.id,
                                                                startX: e.clientX,
                                                                startY: e.clientY,
                                                                origW: el.width,
                                                                origH: el.height,
                                                            });
                                                        }}
                                                    />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}

function ElementRenderer({ element }: { element: ReportElement }) {
    switch (element.type) {
        case 'text':
            return <span className="px-1 truncate w-full">{element.text || 'Text'}</span>;

        case 'field':
            return (
                <span className="px-1 truncate w-full font-mono text-blue-900 bg-blue-50/50">
                    [{element.field || 'unbound.field'}]
                </span>
            );

        case 'expression':
            return (
                <span className="px-1 truncate w-full font-mono text-purple-900 bg-purple-50/50">
                    [{element.expression?.name || 'EXPR'}(
                    {element.expression?.args?.[0]?.field || ''})]
                </span>
            );

        case 'image': {
            // Prefer the current `src` key; still read legacy `imageData`.
            const imageSrc = element.src || element.imageData;
            return imageSrc ? (
                <img
                    src={imageSrc}
                    alt="Embedded Report Image"
                    className="w-full h-full object-contain pointer-events-none"
                />
            ) : (
                <div className="flex items-center justify-center w-full h-full bg-neutral-100 text-neutral-400">
                    <ImageIcon className="h-4 w-4" />
                </div>
            );
        }

        case 'line':
            return <div className="w-full border-b-2 border-neutral-800 my-auto" />;

        case 'rectangle':
            return <div className="w-full h-full border-2 border-neutral-800 bg-neutral-50/30" />;

        case 'table': {
            // Show the real column headings/cells configured on the element instead of a
            // generic "Table Data" placeholder, respecting order, widths and alignment.
            const columns = element.columns || [];
            if (columns.length === 0) {
                return (
                    <div className="w-full h-full flex items-center justify-center border border-dashed border-neutral-400 bg-neutral-50 text-neutral-500 text-xs">
                        <Table2 className="h-4 w-4 mr-1" />
                        No columns configured
                    </div>
                );
            }
            // Respect column order and relative widths (weights), so the table always fits
            // the element box regardless of the unit the widths were authored in.
            const totalWeight = columns.reduce((sum, c) => sum + (c.width || 1), 0) || 1;
            return (
                <div className="w-full h-full overflow-hidden border border-neutral-400 bg-white">
                    <table className="w-full border-collapse text-[9px] table-fixed">
                        <thead>
                            <tr className="bg-neutral-100">
                                {columns.map((col) => (
                                    <th
                                        key={col.id}
                                        className="border border-neutral-300 px-1 py-0.5 font-semibold truncate"
                                        style={{
                                            width: `${((col.width || 1) / totalWeight) * 100}%`,
                                            textAlign: col.style?.alignment || 'left',
                                            fontWeight: col.style?.bold ? 'bold' : undefined,
                                            fontStyle: col.style?.italic ? 'italic' : undefined,
                                        }}
                                    >
                                        {col.header || col.field || col.id}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            <tr className="text-neutral-500">
                                {columns.map((col) => (
                                    <td
                                        key={col.id}
                                        className="border border-neutral-200 px-1 py-0.5 truncate"
                                        style={{
                                            textAlign: col.style?.alignment || 'left',
                                        }}
                                    >
                                        [{col.field}]
                                    </td>
                                ))}
                            </tr>
                        </tbody>
                    </table>
                </div>
            );
        }

        default:
            return <span className="px-1">{element.id}</span>;
    }
}
