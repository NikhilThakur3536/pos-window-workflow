'use client';

import * as React from 'react';
import { useRouter } from 'next/router';
import {
    Plus,
    Search,
    Play,
    Edit3,
    History,
    CheckCircle2,
    RotateCcw,
    FileText,
    FileSpreadsheet,
    Trash2,
    MoreHorizontal,
    FileBarChart,
    ChevronLeft,
    ChevronRight,
    Loader2,
    AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useListReportTemplates,
    useCreateReportTemplate,
    useDeleteReportTemplate,
    usePublishReportTemplate,
    useListReportDataSources,
    downloadReportExport,
    createBlankReportDefinition,
    getReportDataSourceFn,
    getReportApiErrorMessage,
    notifyReportError,
    notifyReportSuccess,
    type ReportField,
    type ReportTemplate,
} from '@/api-queries/report-designer';
import { useReportDesignerPermissions } from './use-report-designer-permissions';
import { ReportVersionsDialog } from './ReportVersionsDialog';
import { ReportPreviewDialog } from './ReportPreviewDialog';
import { toast } from 'sonner';
import moment from 'moment';

export function ReportDesignerHome() {
    const router = useRouter();
    const permissions = useReportDesignerPermissions();

    const [page, setPage] = React.useState(1);
    const [pageSize, setPageSize] = React.useState(25);
    const [search, setSearch] = React.useState('');
    const [debouncedSearch, setDebouncedSearch] = React.useState('');

    React.useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedSearch(search.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(handler);
    }, [search]);

    const {
        data: templatesResp,
        isLoading,
        isError,
        error: listError,
        refetch,
    } = useListReportTemplates(permissions.canAccess, {
        page,
        pageSize,
        search: debouncedSearch || undefined,
    });

    const createMutation = useCreateReportTemplate();
    const deleteMutation = useDeleteReportTemplate();
    const publishMutation = usePublishReportTemplate();
    const { data: sourcesResp } = useListReportDataSources(true);

    // Modals state
    const [newReportOpen, setNewReportOpen] = React.useState(false);
    const [newName, setNewName] = React.useState('');
    const [newCode, setNewCode] = React.useState('');
    const [newDescription, setNewDescription] = React.useState('');
    const [newSourceId, setNewSourceId] = React.useState('');

    const [versionsTarget, setVersionsTarget] = React.useState<ReportTemplate | null>(null);
    const [runTarget, setRunTarget] = React.useState<ReportTemplate | null>(null);
    const [deleteTarget, setDeleteTarget] = React.useState<ReportTemplate | null>(null);
    const [publishConfirm, setPublishConfirm] = React.useState<ReportTemplate | null>(null);
    // Template id whose export is currently downloading, so duplicate exports are blocked.
    const [exportingId, setExportingId] = React.useState<string | null>(null);

    const availableSources = React.useMemo(() => {
        return sourcesResp?.data ?? [];
    }, [sourcesResp]);

    React.useEffect(() => {
        if (availableSources.length > 0 && !newSourceId) {
            setNewSourceId(availableSources[0].id);
        }
    }, [availableSources, newSourceId]);

    const templates = React.useMemo<ReportTemplate[]>(() => {
        const raw = templatesResp?.data;
        if (Array.isArray(raw)) return raw;
        if (raw && Array.isArray((raw as any).rows)) return (raw as any).rows;
        return [];
    }, [templatesResp]);

    const pagination = React.useMemo(() => {
        const raw = templatesResp?.data;
        if (raw && (raw as any).pagination) {
            return (raw as any).pagination;
        }
        // The list endpoint returns `data.count` for the total matching rows.
        const total = typeof (raw as any)?.count === 'number' ? (raw as any).count : templates.length;
        return {
            page,
            pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / pageSize)),
        };
    }, [templatesResp, page, pageSize, templates.length]);

    const handleCreateReport = async () => {
        if (!newName.trim()) {
            notifyReportError('Please enter a report name.');
            return;
        }

        const selectedSource = availableSources.find((s) => s.id === newSourceId);
        const sourceBindingId = (selectedSource?.id || 'stock').toLowerCase().replace(/[^a-z0-9]/g, '');

        // Ask the backend which fields this source exposes instead of hardcoding any
        // field name in the starter template.
        let sourceFields: ReportField[] | undefined;
        if (selectedSource?.id) {
            try {
                const fieldResp = await getReportDataSourceFn(selectedSource.id);
                sourceFields = fieldResp.data?.fields;
            } catch (error: any) {
                notifyReportError(error, 'Failed to load data source fields.');
                return;
            }
        }

        const definitionJson = createBlankReportDefinition({
            id: sourceBindingId,
            sourceId: selectedSource?.id || 'STOCK',
            name: selectedSource?.name,
            fields: sourceFields,
        });

        try {
            const resp = await createMutation.mutateAsync({
                name: newName.trim(),
                code: newCode.trim() || undefined,
                description: newDescription.trim() || undefined,
                definitionJson,
            });

            const createdId = resp?.data?.id ?? (resp as any)?.id;
            notifyReportSuccess('Report created successfully.');
            setNewReportOpen(false);
            setNewName('');
            setNewCode('');
            setNewDescription('');

            if (createdId) {
                router.push(`/report-designer/${encodeURIComponent(createdId)}?mode=DRAFT`);
            } else {
                refetch();
            }
        } catch (error: any) {
            notifyReportError(error, 'Failed to create report.');
        }
    };

    const handleDeleteReport = async () => {
        if (!deleteTarget) return;
        try {
            await deleteMutation.mutateAsync(deleteTarget.id);
            notifyReportSuccess(`Report '${deleteTarget.name}' deleted.`);
            setDeleteTarget(null);
            refetch();
        } catch (error: any) {
            notifyReportError(error, 'Failed to delete report.');
        }
    };

    const handlePublishDirect = async () => {
        if (!publishConfirm) return;
        try {
            // Prefer the explicit current revision summary the backend returns.
            const versionId =
                publishConfirm.currentVersionSummary?.id ||
                publishConfirm.currentVersionId ||
                publishConfirm.currentVersion?.id ||
                publishConfirm.id;

            await publishMutation.mutateAsync({
                templateId: publishConfirm.id,
                versionId,
                expectedCurrentVersionId: versionId,
            });
            toast.dismiss();
            notifyReportSuccess(`Published '${publishConfirm.name}' successfully.`);
            setPublishConfirm(null);
            refetch();
        } catch (error: any) {
            const status = error?.response?.status;
            const fallback =
                status === 409
                    ? 'This report changed. Reload and review your changes.'
                    : status === 403
                      ? 'You do not have permission to publish this report.'
                      : status === 422
                        ? 'This revision cannot be published (invalid layout or limits exceeded).'
                        : status === 400
                          ? 'The revision is not valid and cannot be published.'
                          : 'Failed to publish report.';
            toast.dismiss();
            notifyReportError(error, fallback);
        }
    };

    const handleExportDirect = async (template: ReportTemplate, format: 'pdf' | 'xlsx' | 'csv') => {
        if (!template.publishedVersionId && !template.publishedVersionSummary && !template.publishedVersion) {
            toast.dismiss();
            notifyReportError('Not published yet: Run and export are available for published reports only.');
            return;
        }
        if (exportingId) return;
        setExportingId(template.id);
        try {
            await downloadReportExport({
                templateId: template.id,
                format,
                fileName: `${template.name.replace(/[^a-zA-Z0-9_-]/g, '_')}.${format}`,
            });
            const label = format === 'xlsx' ? 'Excel' : format.toUpperCase();
            toast.dismiss();
            notifyReportSuccess(`Exported ${label} successfully`);
        } catch {
            // Handled in downloadReportExport
        } finally {
            setExportingId(null);
        }
    };

    // Open the designer for an existing report. Draft (design) mode so the user can
    // continue editing; the designer itself falls back to the published version when
    // no draft exists.
    const openDesigner = React.useCallback(
        (template: ReportTemplate) => {
            router.push(`/report-designer/${encodeURIComponent(template.id)}?mode=DRAFT`);
        },
        [router],
    );

    return (
        <div className="space-y-4 p-6 min-h-screen bg-neutral-50/50">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-2 border-b">
                <div>
                    <div className="flex items-center gap-2">
                        <FileBarChart className="h-6 w-6 text-blue-600" />
                        <h1 className="text-2xl font-bold tracking-tight text-neutral-900">Report Designer</h1>
                    </div>
                    <p className="text-sm text-neutral-500 mt-0.5">
                        Create, customize, publish and execute corporate reporting templates.
                    </p>
                </div>
                {permissions.canCreate && (
                    <Button
                        className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
                        onClick={() => setNewReportOpen(true)}
                    >
                        <Plus className="h-4 w-4" />
                        New Report
                    </Button>
                )}
            </div>

            {/* Search and Filters Bar */}
            <div className="flex items-center justify-between gap-4">
                <div className="relative w-full max-w-sm">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-neutral-400" />
                    <Input
                        placeholder="Search by name, code or description…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="pl-9 h-9 bg-white"
                    />
                </div>
                <div className="text-xs text-neutral-500">
                    Showing {templates.length} of {pagination.total ?? templates.length} reports
                </div>
            </div>

            {/* Reports List Table */}
            <div className="border rounded-md bg-white shadow-sm overflow-hidden">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center p-16">
                        <Loader2 className="h-8 w-8 animate-spin text-blue-500 mb-2" />
                        <span className="text-sm text-neutral-500">Loading reports…</span>
                    </div>
                ) : isError ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                        <AlertCircle className="h-8 w-8 text-rose-500 mb-2" />
                        <p className="text-sm font-medium text-neutral-800">Failed to load reports</p>
                        {listError && (
                            <p className="text-xs text-rose-600 mt-1 max-w-md">
                                {getReportApiErrorMessage(listError, 'The report list could not be loaded.')}
                            </p>
                        )}
                        <Button variant="outline" size="sm" onClick={() => refetch()} className="mt-3">
                            Retry
                        </Button>
                    </div>
                ) : templates.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-16 text-center text-neutral-500">
                        <FileBarChart className="h-10 w-10 text-neutral-300 mb-2" />
                        <p className="font-medium text-neutral-700">No reports found</p>
                        <p className="text-xs text-neutral-400 mt-1 max-w-sm">
                            {debouncedSearch
                                ? 'No report templates match your search criteria.'
                                : 'Get started by creating your first custom report template.'}
                        </p>
                        {permissions.canCreate && !debouncedSearch && (
                            <Button
                                size="sm"
                                className="mt-4 bg-blue-600 hover:bg-blue-700 text-white"
                                onClick={() => setNewReportOpen(true)}
                            >
                                <Plus className="h-4 w-4 mr-1" />
                                Create New Report
                            </Button>
                        )}
                    </div>
                ) : (
                    <Table>
                        <TableHeader className="bg-neutral-50/80">
                            <TableRow>
                                <TableHead className="min-w-[200px]">Report Name & Code</TableHead>
                                <TableHead className="hidden md:table-cell">Description</TableHead>
                                <TableHead className="w-24">Status</TableHead>
                                <TableHead className="w-48">Revisions</TableHead>
                                <TableHead className="w-36">Last Updated</TableHead>
                                <TableHead className="text-right w-44">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templates.map((tpl) => {
                                const currentSummary = tpl.currentVersionSummary;
                                const publishedSummary = tpl.publishedVersionSummary;
                                // A null published summary means nothing is published yet.
                                const isPublished =
                                    Boolean(
                                        publishedSummary ||
                                            tpl.publishedVersionId ||
                                            tpl.publishedVersion,
                                    ) && tpl.status !== 'ARCHIVED';
                                const currentRev =
                                    currentSummary?.version ??
                                    tpl.currentVersion?.version ??
                                    tpl.currentRevision ??
                                    1;
                                const publishedRev =
                                    publishedSummary?.version ??
                                    tpl.publishedVersion?.version ??
                                    tpl.publishedRevision;

                                return (
                                    <TableRow
                                        key={tpl.id}
                                        className="hover:bg-neutral-50/60 cursor-pointer"
                                        onClick={() => openDesigner(tpl)}
                                        title="Open Designer"
                                    >
                                        {/* Name & Code */}
                                        <TableCell>
                                            <div className="flex flex-col">
                                                <span className="font-semibold text-neutral-900 leading-tight">
                                                    {tpl.name}
                                                </span>
                                                <span className="text-xs font-mono text-neutral-500 mt-0.5">
                                                    {tpl.code || 'NO_CODE'}
                                                </span>
                                            </div>
                                        </TableCell>

                                        {/* Description */}
                                        <TableCell className="hidden md:table-cell text-xs text-neutral-600 max-w-xs truncate">
                                            {tpl.description || '—'}
                                        </TableCell>

                                        {/* Status */}
                                        <TableCell>
                                            {isPublished ? (
                                                <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-[11px]">
                                                    PUBLISHED
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-neutral-600 text-[11px]">
                                                    DRAFT
                                                </Badge>
                                            )}
                                        </TableCell>

                                        {/* Current and Published Revision */}
                                        <TableCell className="text-xs text-neutral-700">
                                            <div className="flex flex-col gap-0.5">
                                                <span>
                                                    Current: <strong>v{currentRev}</strong>
                                                </span>
                                                <span className="text-neutral-500 text-[11px]">
                                                    Published:{' '}
                                                    {publishedRev ? (
                                                        <strong className="text-emerald-700">v{publishedRev}</strong>
                                                    ) : (
                                                        <span className="italic text-neutral-400">
                                                            Not published yet
                                                        </span>
                                                    )}
                                                </span>
                                            </div>
                                        </TableCell>

                                        {/* Last Updated Date */}
                                        <TableCell className="text-xs text-neutral-500">
                                            {tpl.updatedAt
                                                ? moment(tpl.updatedAt).format('YYYY-MM-DD HH:mm')
                                                : tpl.createdAt
                                                  ? moment(tpl.createdAt).format('YYYY-MM-DD')
                                                  : '—'}
                                        </TableCell>

                                        {/* Actions */}
                                        <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                                            <div className="flex items-center justify-end gap-1">
                                                {/* Edit Design */}
                                                {permissions.canUpdate && (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-8 px-2 text-xs text-blue-700 hover:bg-blue-50"
                                                        onClick={() => openDesigner(tpl)}
                                                        title="Edit Design (DRAFT)"
                                                    >
                                                        <Edit3 className="h-3.5 w-3.5 mr-1" />
                                                        Design
                                                    </Button>
                                                )}

                                                {/* Run Report (published only) */}
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-8 px-2 text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-40"
                                                    disabled={!isPublished}
                                                    onClick={() => setRunTarget(tpl)}
                                                    title={
                                                        isPublished
                                                            ? 'Run published report'
                                                            : 'Not published yet (Run is unavailable)'
                                                    }
                                                >
                                                    <Play className="h-3.5 w-3.5 mr-1" />
                                                    Run
                                                </Button>

                                                {/* More Row Actions Menu */}
                                                <DropdownMenu>
                                                    <DropdownMenuTrigger asChild>
                                                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                                            <MoreHorizontal className="h-4 w-4" />
                                                        </Button>
                                                    </DropdownMenuTrigger>
                                                    <DropdownMenuContent align="end" className="w-48 text-xs">
                                                        {/* Versions history */}
                                                        <DropdownMenuItem
                                                            onClick={() => setVersionsTarget(tpl)}
                                                            className="cursor-pointer"
                                                        >
                                                            <History className="h-3.5 w-3.5 mr-2 text-neutral-500" />
                                                            Revision History
                                                        </DropdownMenuItem>

                                                        {/* Publish current revision */}
                                                        {permissions.canPublish && (
                                                            <DropdownMenuItem
                                                                onClick={() => setPublishConfirm(tpl)}
                                                                className="cursor-pointer text-emerald-700"
                                                            >
                                                                <CheckCircle2 className="h-3.5 w-3.5 mr-2" />
                                                                Publish Revision
                                                            </DropdownMenuItem>
                                                        )}

                                                        <DropdownMenuSeparator />

                                                        {/* Export Published */}
                                                        {permissions.canExport && isPublished && (
                                                            <>
                                                                <DropdownMenuItem
                                                                    onClick={() => handleExportDirect(tpl, 'pdf')}
                                                                    disabled={exportingId === tpl.id}
                                                                    className="cursor-pointer"
                                                                >
                                                                    <FileText className="h-3.5 w-3.5 mr-2 text-rose-500" />
                                                                    PDF (designed layout)
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onClick={() => handleExportDirect(tpl, 'xlsx')}
                                                                    disabled={exportingId === tpl.id}
                                                                    className="cursor-pointer"
                                                                >
                                                                    <FileSpreadsheet className="h-3.5 w-3.5 mr-2 text-emerald-600" />
                                                                    Excel (data)
                                                                </DropdownMenuItem>
                                                                <DropdownMenuItem
                                                                    onClick={() => handleExportDirect(tpl, 'csv')}
                                                                    disabled={exportingId === tpl.id}
                                                                    className="cursor-pointer"
                                                                >
                                                                    <FileSpreadsheet className="h-3.5 w-3.5 mr-2 text-teal-600" />
                                                                    CSV (data)
                                                                </DropdownMenuItem>
                                                                <DropdownMenuSeparator />
                                                            </>
                                                        )}

                                                        {/* Delete */}
                                                        {permissions.canDelete && (
                                                            <DropdownMenuItem
                                                                onClick={() => setDeleteTarget(tpl)}
                                                                className="cursor-pointer text-rose-600 focus:text-rose-600"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5 mr-2" />
                                                                Delete Report
                                                            </DropdownMenuItem>
                                                        )}
                                                    </DropdownMenuContent>
                                                </DropdownMenu>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                )}
            </div>

            {/* Pagination Controls */}
            {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-neutral-500">
                        Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <div className="flex items-center gap-1">
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            disabled={page <= 1}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0"
                            onClick={() => setPage((p) => p + 1)}
                            disabled={page >= pagination.totalPages}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}

            {/* Dialog: Create New Report */}
            <Dialog open={newReportOpen} onOpenChange={setNewReportOpen}>
                <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create New Report</DialogTitle>
                        <DialogDescription>
                            Define the name, code, and primary data source to initialize the designer canvas.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-3 py-2">
                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">
                                Report Name <span className="text-red-500">*</span>
                            </Label>
                            <Input
                                placeholder="e.g. Simple Stock Listing"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">Report Code</Label>
                            <Input
                                placeholder="e.g. STOCK_LIST_BASIC"
                                value={newCode}
                                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                            />
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">Primary Table / Data Source</Label>
                            <Select value={newSourceId} onValueChange={setNewSourceId}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Primary Table / Data Source" />
                                </SelectTrigger>
                                <SelectContent>
                                    {availableSources.map((src) => (
                                        <SelectItem key={src.id} value={src.id}>
                                            {src.name} ({src.id})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1">
                            <Label className="text-xs font-semibold">Description</Label>
                            <Input
                                placeholder="Brief summary of report purpose"
                                value={newDescription}
                                onChange={(e) => setNewDescription(e.target.value)}
                            />
                        </div>
                    </div>

                    <DialogFooter className="mt-2">
                        <Button variant="outline" onClick={() => setNewReportOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700 text-white"
                            onClick={handleCreateReport}
                            disabled={createMutation.isPending}
                        >
                            {createMutation.isPending ? 'Creating…' : 'Initialize & Design'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Dialog: Run Published Report */}
            {runTarget && (
                <ReportPreviewDialog
                    open={Boolean(runTarget)}
                    onOpenChange={(open) => !open && setRunTarget(null)}
                    templateId={runTarget.id}
                    reportName={runTarget.name}
                    mode="PUBLISHED_RUN"
                    canExport={permissions.canExport}
                />
            )}

            {/* Dialog: Revision History & Rollback */}
            {versionsTarget && (
                <ReportVersionsDialog
                    open={Boolean(versionsTarget)}
                    onOpenChange={(open) => !open && setVersionsTarget(null)}
                    templateId={versionsTarget.id}
                    reportName={versionsTarget.name}
                    currentVersionId={
                        versionsTarget.currentVersionSummary?.id ||
                        versionsTarget.currentVersionId
                    }
                    publishedVersionId={
                        versionsTarget.publishedVersionSummary?.id ||
                        versionsTarget.publishedVersionId
                    }
                    canPublish={permissions.canPublish}
                    onVersionPublishedOrRolledBack={refetch}
                />
            )}

            {/* Dialog: Direct Publish Confirmation */}
            {publishConfirm && (
                <Dialog open={Boolean(publishConfirm)} onOpenChange={() => setPublishConfirm(null)}>
                    <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-emerald-700">
                                <CheckCircle2 className="h-5 w-5" />
                                Publish Report &apos;{publishConfirm.name}&apos;?
                            </DialogTitle>
                            <DialogDescription className="pt-2 text-sm text-neutral-600">
                                Publish this revision? Users will run this version of the report.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="mt-4 gap-2">
                            <Button variant="outline" onClick={() => setPublishConfirm(null)}>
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
            )}

            {/* Dialog: Delete Confirmation */}
            {deleteTarget && (
                <Dialog open={Boolean(deleteTarget)} onOpenChange={() => setDeleteTarget(null)}>
                    <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="text-rose-600 flex items-center gap-2">
                                <Trash2 className="h-5 w-5" />
                                Delete Report?
                            </DialogTitle>
                            <DialogDescription className="pt-2 text-sm text-neutral-600">
                                Are you sure you want to soft-delete report <strong>{deleteTarget.name}</strong>?
                                This action cannot be undone.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="mt-4 gap-2">
                            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                                Cancel
                            </Button>
                            <Button
                                variant="destructive"
                                onClick={handleDeleteReport}
                                disabled={deleteMutation.isPending}
                            >
                                {deleteMutation.isPending ? 'Deleting…' : 'Delete Report'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </div>
    );
}
