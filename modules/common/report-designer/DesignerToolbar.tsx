'use client';

import * as React from 'react';
import {
    ArrowLeft,
    Save,
    Play,
    CheckCircle2,
    History,
    FileSpreadsheet,
    FileText,
    Undo2,
    Redo2,
    ZoomIn,
    Plus,
    Type,
    Tag,
    Table2,
    Image as ImageIcon,
    Minus,
    Square,
    Calculator,
    Layers,
    Loader2,
    PanelLeft,
    PanelRight,
    MoreHorizontal,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import type { ReportElement, ReportBand } from '@/api-queries/report-designer';
import { cn } from '@/lib/utils';

interface DesignerToolbarProps {
    reportName: string;
    onChangeReportName: (name: string) => void;
    reportCode?: string;
    isPublished: boolean;
    currentRevision?: number;
    publishedRevision?: number;
    isSaving: boolean;
    isPublishing?: boolean;
    isExporting?: boolean;
    hasUnsavedChanges?: boolean;
    onBack: () => void;
    onSaveDraft: () => void;
    onOpenPreview: () => void;
    onOpenPublish: () => void;
    onOpenVersions: () => void;
    onOpenRun: () => void;
    onExport: (format: 'pdf' | 'xlsx' | 'csv') => void;
    zoomPercent: number;
    onChangeZoom: (zoom: number) => void;
    canUndo: boolean;
    canRedo: boolean;
    onUndo: () => void;
    onRedo: () => void;
    onAddElement: (type: ReportElement['type']) => void;
    onAddBand: (type: ReportBand['type']) => void;
    canUpdate?: boolean;
    canPublish?: boolean;
    canExport?: boolean;
    /** Collapsible side-panel visibility + toggles (keeps the canvas usable when narrow). */
    leftPanelOpen?: boolean;
    rightPanelOpen?: boolean;
    onToggleLeftPanel?: () => void;
    onToggleRightPanel?: () => void;
}

export function DesignerToolbar({
    reportName,
    onChangeReportName,
    reportCode,
    isPublished,
    currentRevision = 1,
    publishedRevision,
    isSaving,
    isPublishing = false,
    isExporting = false,
    hasUnsavedChanges = false,
    onBack,
    onSaveDraft,
    onOpenPreview,
    onOpenPublish,
    onOpenVersions,
    onOpenRun,
    onExport,
    zoomPercent,
    onChangeZoom,
    canUndo,
    canRedo,
    onUndo,
    onRedo,
    onAddElement,
    onAddBand,
    canUpdate = true,
    canPublish = true,
    canExport = true,
    leftPanelOpen = true,
    rightPanelOpen = true,
    onToggleLeftPanel,
    onToggleRightPanel,
}: DesignerToolbarProps) {
    return (
        <div className="flex flex-col border-b border-neutral-200 bg-white shadow-xs">
            {/* Top Row: Navigation, Report Title & Main Actions */}
            <div className="flex flex-wrap items-center justify-between px-3 py-1.5 border-b border-neutral-100 gap-2">
                {/* Left: Back & Title */}
                <div className="flex items-center gap-2 min-w-0">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 px-2 text-neutral-600 hover:bg-neutral-100"
                        onClick={onBack}
                        title="Back to Reports List"
                    >
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        Reports
                    </Button>

                    <div className="h-4 w-px bg-neutral-200" />

                    <div className="flex items-center gap-2">
                        <Input
                            value={reportName}
                            onChange={(e) => onChangeReportName(e.target.value)}
                            disabled={!canUpdate}
                            className="h-7 text-xs font-semibold w-[120px] sm:w-[180px] lg:max-w-[220px] bg-transparent hover:bg-neutral-50 border-transparent hover:border-neutral-200 focus:border-blue-500 focus:bg-white"
                        />
                        {reportCode && (
                            <Badge variant="outline" className="text-[10px] py-0 px-1 font-mono text-neutral-500">
                                {reportCode}
                            </Badge>
                        )}
                        {/* Show the current draft and the published revision separately so a
                            newer draft is never hidden behind the publication status. */}
                        {isPublished && publishedRevision != null && currentRevision === publishedRevision ? (
                            <Badge className="bg-emerald-600 text-white text-[10px] py-0 whitespace-nowrap">
                                Published v{publishedRevision}
                            </Badge>
                        ) : (
                            <>
                                <Badge
                                    variant="outline"
                                    className="text-neutral-600 border-neutral-300 text-[10px] py-0 whitespace-nowrap"
                                >
                                    Draft v{currentRevision}
                                </Badge>
                                {isPublished && publishedRevision != null && (
                                    <Badge className="bg-emerald-600 text-white text-[10px] py-0 whitespace-nowrap">
                                        Published v{publishedRevision}
                                    </Badge>
                                )}
                            </>
                        )}
                        {hasUnsavedChanges && (
                            <Badge
                                variant="outline"
                                className="text-amber-700 border-amber-300 bg-amber-50 text-[10px] py-0"
                                title="You have unsaved changes"
                            >
                                Unsaved
                            </Badge>
                        )}
                    </div>
                </div>

                {/* Right: Primary Toolbar Actions (inline on wide screens) */}
                <div className="hidden lg:flex items-center gap-1.5 shrink-0">
                    {/* Undo / Redo */}
                    <div className="flex items-center gap-0.5 mr-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={onUndo}
                            disabled={!canUndo}
                            title="Undo"
                        >
                            <Undo2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={onRedo}
                            disabled={!canRedo}
                            title="Redo"
                        >
                            <Redo2 className="h-3.5 w-3.5" />
                        </Button>
                    </div>

                    <div className="h-4 w-px bg-neutral-200" />

                    {/* Preview (Designer preview before saving) */}
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs text-neutral-700 hover:bg-neutral-50"
                        onClick={onOpenPreview}
                        title="Preview canvas before saving"
                    >
                        <Play className="h-3.5 w-3.5 mr-1 text-blue-600" />
                        Preview
                    </Button>

                    {/* Save Draft */}
                    {canUpdate && (
                        <Button
                            size="sm"
                            className="h-7 text-xs bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={onSaveDraft}
                            disabled={isSaving}
                        >
                            {isSaving ? (
                                <>
                                    <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    Saving…
                                </>
                            ) : (
                                <>
                                    <Save className="h-3.5 w-3.5 mr-1" />
                                    Save Draft
                                </>
                            )}
                        </Button>
                    )}

                    {/* Publish */}
                    {canPublish && (
                        <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                            onClick={onOpenPublish}
                            disabled={isPublishing}
                        >
                            {isPublishing ? (
                                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                            ) : (
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                            )}
                            Publish
                        </Button>
                    )}

                    {/* Versions */}
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-neutral-600 hover:bg-neutral-100"
                        onClick={onOpenVersions}
                        title="Revision history and rollback"
                    >
                        <History className="h-3.5 w-3.5 mr-1" />
                        Versions
                    </Button>

                    {/* Run Report */}
                    <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                        onClick={onOpenRun}
                        disabled={!isPublished}
                        title={
                            isPublished
                                ? 'Execute published version'
                                : 'Not published yet (Save draft and publish first)'
                        }
                    >
                        <Play className="h-3.5 w-3.5 mr-1" />
                        Run
                    </Button>

                    {/* Export Menu */}
                    {canExport && (
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-7 text-xs text-neutral-700"
                                    disabled={isExporting}
                                >
                                    {isExporting && (
                                        <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
                                    )}
                                    Export
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52 text-xs">
                                <DropdownMenuItem
                                    onClick={() => onExport('pdf')}
                                    disabled={isExporting}
                                    className="cursor-pointer"
                                >
                                    <FileText className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                    PDF (designed layout)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => onExport('xlsx')}
                                    disabled={isExporting}
                                    className="cursor-pointer"
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                    Excel (data)
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => onExport('csv')}
                                    disabled={isExporting}
                                    className="cursor-pointer"
                                >
                                    <FileSpreadsheet className="h-3.5 w-3.5 mr-2 text-teal-600" />
                                    CSV (data)
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    )}
                </div>

                {/* Narrow screens: keep the main actions reachable in a compact menu so
                    Publish, Versions, Run and Export never fall off the visible width. */}
                <div className="flex lg:hidden items-center gap-1.5 shrink-0">
                    <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs text-neutral-700"
                        onClick={onOpenPreview}
                    >
                        <Play className="h-3.5 w-3.5 mr-1 text-blue-600" />
                        Preview
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button variant="outline" size="sm" className="h-7 text-xs">
                                <MoreHorizontal className="h-4 w-4 mr-1" />
                                Actions
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 text-xs">
                            {canUpdate && (
                                <DropdownMenuItem onClick={onSaveDraft} disabled={isSaving}>
                                    <Save className="h-3.5 w-3.5 mr-2" />
                                    {isSaving ? 'Saving…' : 'Save Draft'}
                                </DropdownMenuItem>
                            )}
                            {canPublish && (
                                <DropdownMenuItem onClick={onOpenPublish} disabled={isPublishing}>
                                    <CheckCircle2 className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                    Publish
                                </DropdownMenuItem>
                            )}
                            <DropdownMenuItem onClick={onOpenVersions}>
                                <History className="h-3.5 w-3.5 mr-2" />
                                Versions
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={onOpenRun} disabled={!isPublished}>
                                <Play className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                Run Published
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={onUndo} disabled={!canUndo}>
                                <Undo2 className="h-3.5 w-3.5 mr-2" />
                                Undo
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={onRedo} disabled={!canRedo}>
                                <Redo2 className="h-3.5 w-3.5 mr-2" />
                                Redo
                            </DropdownMenuItem>
                            {canExport && (
                                <>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                        onClick={() => onExport('pdf')}
                                        disabled={isExporting}
                                    >
                                        <FileText className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                        PDF (designed layout)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => onExport('xlsx')}
                                        disabled={isExporting}
                                    >
                                        <FileSpreadsheet className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                        Excel (data)
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                        onClick={() => onExport('csv')}
                                        disabled={isExporting}
                                    >
                                        <FileSpreadsheet className="h-3.5 w-3.5 mr-2 text-teal-600" />
                                        CSV (data)
                                    </DropdownMenuItem>
                                </>
                            )}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>

            {/* Bottom Row: Design Tools & Canvas Controls */}
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 px-3 py-1 bg-neutral-50/70 text-xs">
                {/* Element Tools */}
                <div className="flex flex-wrap items-center gap-1">
                    <span className="text-[11px] font-semibold text-neutral-500 mr-1">Add:</span>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('text')}
                        title="Add Text Label"
                    >
                        <Type className="h-3 w-3 mr-1 text-purple-600" />
                        Text
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('field')}
                        title="Add Bound Field"
                    >
                        <Tag className="h-3 w-3 mr-1 text-blue-600" />
                        Field
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('expression')}
                        title="Add Calculated Expression"
                    >
                        <Calculator className="h-3 w-3 mr-1 text-amber-600" />
                        Expression
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('table')}
                        title="Add Table"
                    >
                        <Table2 className="h-3 w-3 mr-1 text-emerald-600" />
                        Table
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('image')}
                        title="Add Embedded Image"
                    >
                        <ImageIcon className="h-3 w-3 mr-1 text-pink-600" />
                        Image
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('line')}
                        title="Add Line"
                    >
                        <Minus className="h-3 w-3 mr-1 text-neutral-600" />
                        Line
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className="h-6 text-[11px] px-2 bg-white"
                        onClick={() => onAddElement('rectangle')}
                        title="Add Rectangle"
                    >
                        <Square className="h-3 w-3 mr-1 text-neutral-600" />
                        Rect
                    </Button>

                    <div className="h-3 w-px bg-neutral-300 mx-1" />

                    {/* Add Band Menu */}
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button size="sm" variant="outline" className="h-6 text-[11px] px-2 bg-white">
                                <Layers className="h-3 w-3 mr-1 text-indigo-600" />
                                Add Band
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="w-44 text-xs">
                            <DropdownMenuItem onClick={() => onAddBand('reportHeader')}>
                                Report Header
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('pageHeader')}>
                                Page Header
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('columnHeader')}>
                                Column Header
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('groupHeader')}>
                                Group Header
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('masterData')}>
                                Master Data (Rows)
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('groupFooter')}>
                                Group Footer
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('columnFooter')}>
                                Column Footer
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('pageFooter')}>
                                Page Footer
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => onAddBand('reportSummary')}>
                                Report Summary
                            </DropdownMenuItem>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                {/* Zoom & Panel Controls */}
                <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                        size="sm"
                        variant="outline"
                        className={cn(
                            'h-6 text-[11px] px-2 bg-white',
                            leftPanelOpen && 'text-blue-700 border-blue-300 bg-blue-50',
                        )}
                        onClick={onToggleLeftPanel}
                        title={leftPanelOpen ? 'Hide data panel' : 'Show data panel'}
                    >
                        <PanelLeft className="h-3 w-3 mr-1" />
                        Data
                    </Button>
                    <Button
                        size="sm"
                        variant="outline"
                        className={cn(
                            'h-6 text-[11px] px-2 bg-white',
                            rightPanelOpen && 'text-blue-700 border-blue-300 bg-blue-50',
                        )}
                        onClick={onToggleRightPanel}
                        title={rightPanelOpen ? 'Hide properties panel' : 'Show properties panel'}
                    >
                        <PanelRight className="h-3 w-3 mr-1" />
                        Properties
                    </Button>

                    <div className="h-3 w-px bg-neutral-300 mx-1" />

                    <ZoomIn className="h-3.5 w-3.5 text-neutral-400" />
                    <Select
                        value={String(zoomPercent)}
                        onValueChange={(v) => onChangeZoom(Number(v))}
                    >
                        <SelectTrigger className="h-6 w-20 text-[11px] bg-white">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="50">50%</SelectItem>
                            <SelectItem value="75">75%</SelectItem>
                            <SelectItem value="100">100%</SelectItem>
                            <SelectItem value="125">125%</SelectItem>
                            <SelectItem value="150">150%</SelectItem>
                            <SelectItem value="200">200%</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </div>
    );
}
