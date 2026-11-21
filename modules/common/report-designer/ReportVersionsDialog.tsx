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
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    useListReportTemplateVersions,
    usePublishReportTemplate,
    useRollbackReportTemplate,
    type ReportTemplateVersion,
    type ReportAuthorRef,
} from '@/api-queries/report-designer';
import { toast } from 'sonner';
import { Loader2, History, CheckCircle2, RotateCcw, ShieldAlert } from 'lucide-react';
import moment from 'moment';

/**
 * Renders a readable author for a revision. Prefers the resolved `*ByName` /
 * `*ByDetails` fields the backend provides and only falls back to the raw id when
 * no readable name is available.
 */
function renderAuthor(name?: string, details?: ReportAuthorRef, fallbackId?: string): React.ReactNode {
    const displayName = name || details?.name;
    const staffNumber = details?.staffNumber;
    if (displayName) {
        return (
            <div className="flex flex-col leading-tight">
                <span className="text-xs text-neutral-700 font-medium">{displayName}</span>
                {staffNumber !== undefined && staffNumber !== null && staffNumber !== '' && (
                    <span className="text-[10px] text-neutral-400">Staff #{staffNumber}</span>
                )}
            </div>
        );
    }
    if (fallbackId) {
        return <span className="text-xs text-neutral-500 font-mono">{fallbackId}</span>;
    }
    return <span className="text-xs text-neutral-400">—</span>;
}

/**
 * Maps a revision action failure to a readable message without collapsing the distinct
 * backend outcomes into one generic error.
 */
function mapVersionActionError(error: any, action: 'publish' | 'rollback'): string {
    const status = error?.response?.status;
    const serverMessage = error?.response?.data?.message || error?.response?.data?.error;
    if (status === 400) {
        return serverMessage || `The revision is not valid and cannot be ${action === 'publish' ? 'published' : 'restored'}.`;
    }
    if (status === 403) {
        return serverMessage || `You do not have permission to ${action} revisions.`;
    }
    if (status === 409) {
        return serverMessage || 'This report changed. Reload and review your changes.';
    }
    if (status === 422) {
        return serverMessage || 'The revision exceeds the supported limits and cannot be applied.';
    }
    return serverMessage || error?.message || `Failed to ${action} revision.`;
}

interface ReportVersionsDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    templateId: string;
    reportName: string;
    currentVersionId?: string;
    publishedVersionId?: string;
    canPublish?: boolean;
    onVersionPublishedOrRolledBack?: () => void;
}

export function ReportVersionsDialog({
    open,
    onOpenChange,
    templateId,
    reportName,
    currentVersionId,
    publishedVersionId,
    canPublish = true,
    onVersionPublishedOrRolledBack,
}: ReportVersionsDialogProps) {
    const { data: versionsResp, isLoading, refetch } = useListReportTemplateVersions(
        templateId,
        open && !!templateId,
    );
    const publishMutation = usePublishReportTemplate();
    const rollbackMutation = useRollbackReportTemplate();

    const [publishConfirm, setPublishConfirm] = React.useState<ReportTemplateVersion | null>(null);
    const [rollbackConfirm, setRollbackConfirm] = React.useState<ReportTemplateVersion | null>(null);

    const versions = React.useMemo<ReportTemplateVersion[]>(() => {
        const raw = versionsResp?.data;
        if (Array.isArray(raw)) return raw;
        if (raw && Array.isArray((raw as any).rows)) return (raw as any).rows;
        return [];
    }, [versionsResp]);

    const handlePublish = async () => {
        if (!publishConfirm) return;
        try {
            await publishMutation.mutateAsync({
                templateId,
                versionId: publishConfirm.id,
                expectedCurrentVersionId: currentVersionId || publishConfirm.id,
            });
            toast.dismiss();
            toast.success(`Published revision v${publishConfirm.version} successfully.`);
            setPublishConfirm(null);
            refetch();
            onVersionPublishedOrRolledBack?.();
        } catch (error: any) {
            toast.dismiss();
            toast.error(mapVersionActionError(error, 'publish'));
        }
    };

    const handleRollback = async () => {
        if (!rollbackConfirm) return;
        try {
            await rollbackMutation.mutateAsync({
                templateId,
                versionId: rollbackConfirm.id,
                expectedCurrentVersionId: currentVersionId || rollbackConfirm.id,
            });
            toast.dismiss();
            toast.success(`Rolled back to revision v${rollbackConfirm.version} successfully.`);
            setRollbackConfirm(null);
            refetch();
            onVersionPublishedOrRolledBack?.();
        } catch (error: any) {
            toast.dismiss();
            toast.error(mapVersionActionError(error, 'rollback'));
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={onOpenChange}>
                <DialogContent className="flex max-h-[85vh] max-w-[min(48rem,calc(100vw-2rem))] flex-col p-4 sm:p-6">
                    <DialogHeader>
                        <div className="flex items-center gap-2">
                            <History className="h-5 w-5 text-neutral-600" />
                            <DialogTitle>Revision History — {reportName}</DialogTitle>
                        </div>
                        <DialogDescription>
                            Review revisions, publish checked drafts, or rollback to a previously published revision.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="flex-1 overflow-auto border rounded-md my-2">
                        {isLoading ? (
                            <div className="flex items-center justify-center p-12">
                                <Loader2 className="h-6 w-6 animate-spin text-neutral-400" />
                                <span className="ml-2 text-sm text-neutral-500">Loading versions…</span>
                            </div>
                        ) : versions.length === 0 ? (
                            <div className="p-8 text-center text-sm text-neutral-500">
                                No version history found for this report.
                            </div>
                        ) : (
                            <Table>
                                <TableHeader className="bg-neutral-50 sticky top-0">
                                    <TableRow>
                                        <TableHead className="w-20">Revision</TableHead>
                                        <TableHead className="w-28">Status</TableHead>
                                        <TableHead>Created By</TableHead>
                                        <TableHead>Created Date</TableHead>
                                        <TableHead>Published By</TableHead>
                                        <TableHead>Published Date</TableHead>
                                        <TableHead className="text-right">Action</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {versions.map((ver) => {
                                        const isCurrent = ver.id === currentVersionId;
                                        const status = String(
                                            ver.status || '',
                                        ).toUpperCase();
                                        // Prefer the explicit published id; fall back to status.
                                        const isCurrentlyPublished = publishedVersionId
                                            ? ver.id === publishedVersionId
                                            : status === 'PUBLISHED';
                                        const isSuperseded = status === 'SUPERSEDED';
                                        // A revision that is (or was) the published one carries
                                        // publication details, including superseded revisions.
                                        const wasPublished =
                                            isCurrentlyPublished ||
                                            isSuperseded ||
                                            status === 'PUBLISHED';
                                        const statusLabel =
                                            status || (isCurrentlyPublished ? 'PUBLISHED' : 'DRAFT');
                                        return (
                                            <TableRow key={ver.id}>
                                                <TableCell className="font-semibold">
                                                    v{ver.version || '1'}
                                                    {isCurrent && (
                                                        <span className="ml-1 text-[10px] text-blue-600 font-normal">
                                                            (current)
                                                        </span>
                                                    )}
                                                </TableCell>
                                                <TableCell>
                                                    {statusLabel === 'PUBLISHED' ? (
                                                        <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs">
                                                            PUBLISHED
                                                        </Badge>
                                                    ) : statusLabel === 'SUPERSEDED' ? (
                                                        <Badge className="bg-amber-500 hover:bg-amber-600 text-white text-xs">
                                                            SUPERSEDED
                                                        </Badge>
                                                    ) : (
                                                        <Badge
                                                            variant="outline"
                                                            className="text-neutral-600 text-xs"
                                                        >
                                                            {statusLabel}
                                                        </Badge>
                                                    )}
                                                </TableCell>
                                                <TableCell className="text-xs text-neutral-700">
                                                    {renderAuthor(ver.createdByName, ver.createdByDetails, ver.createdBy)}
                                                </TableCell>
                                                <TableCell className="text-xs text-neutral-500">
                                                    {ver.createdAt
                                                        ? moment(ver.createdAt).format('YYYY-MM-DD HH:mm')
                                                        : '—'}
                                                </TableCell>
                                                <TableCell className="text-xs text-neutral-700">
                                                    {wasPublished
                                                        ? renderAuthor(
                                                              ver.publishedByName,
                                                              ver.publishedByDetails,
                                                              ver.publishedBy,
                                                          )
                                                        : '—'}
                                                </TableCell>
                                                <TableCell className="text-xs text-neutral-500">
                                                    {ver.publishedAt
                                                        ? moment(ver.publishedAt).format('YYYY-MM-DD HH:mm')
                                                        : '—'}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <div className="flex items-center justify-end gap-1">
                                                        {/* Publish a draft that was never published. */}
                                                        {!wasPublished && canPublish && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-7 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50"
                                                                onClick={() => setPublishConfirm(ver)}
                                                            >
                                                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                                                Publish
                                                            </Button>
                                                        )}
                                                        {/* Roll back to any previously published revision
                                                            (PUBLISHED or SUPERSEDED) that is not current. */}
                                                        {wasPublished && !isCurrentlyPublished && canPublish && (
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="h-7 text-xs text-amber-700 border-amber-300 hover:bg-amber-50"
                                                                onClick={() => setRollbackConfirm(ver)}
                                                            >
                                                                <RotateCcw className="h-3.5 w-3.5 mr-1" />
                                                                Rollback
                                                            </Button>
                                                        )}
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        )}
                    </div>

                    <DialogFooter className="mt-2">
                        <Button variant="outline" onClick={() => onOpenChange(false)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Confirmation dialog for publish */}
            {publishConfirm && (
                <Dialog open={!!publishConfirm} onOpenChange={() => setPublishConfirm(null)}>
                    <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-emerald-700">
                                <CheckCircle2 className="h-5 w-5" />
                                Publish Revision v{publishConfirm.version}?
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
                                onClick={handlePublish}
                                disabled={publishMutation.isPending}
                            >
                                {publishMutation.isPending ? 'Publishing…' : 'Confirm Publish'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}

            {/* Confirmation dialog for rollback */}
            {rollbackConfirm && (
                <Dialog open={!!rollbackConfirm} onOpenChange={() => setRollbackConfirm(null)}>
                    <DialogContent className="max-h-[calc(100vh-2rem)] max-w-[min(28rem,calc(100vw-2rem))] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2 text-amber-700">
                                <ShieldAlert className="h-5 w-5" />
                                Rollback to Revision v{rollbackConfirm.version}?
                            </DialogTitle>
                            <DialogDescription className="pt-2 text-sm text-neutral-600">
                                Restore this previously published revision? Published execution will return to v
                                {rollbackConfirm.version}.
                            </DialogDescription>
                        </DialogHeader>
                        <DialogFooter className="mt-4 gap-2">
                            <Button variant="outline" onClick={() => setRollbackConfirm(null)}>
                                Cancel
                            </Button>
                            <Button
                                className="bg-amber-600 hover:bg-amber-700 text-white"
                                onClick={handleRollback}
                                disabled={rollbackMutation.isPending}
                            >
                                {rollbackMutation.isPending ? 'Rolling back…' : 'Confirm Rollback'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            )}
        </>
    );
}
