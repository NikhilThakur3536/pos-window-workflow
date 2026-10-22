'use client';

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
    ApprovalCountdown,
    ApprovalStatusBadge,
    approvalActionName,
    approvalDocumentLabel,
    approvalEffectiveStatus,
    approvalRequester,
    approvalUserName,
    formatApprovalDate,
} from '@/components/approval/approval-status';
import type { ApprovalRecord } from '@/api-queries/security';
import { CheckCircle2, XCircle } from 'lucide-react';

interface RequestDetailsDialogProps {
    open: boolean;
    onClose: () => void;
    request: ApprovalRecord | null;
    loading?: boolean;
    error?: string | null;
    mode: 'inbox' | 'history';
    onApprove?: () => void;
    onReject?: () => void;
}

const DetailRow = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div className="grid grid-cols-[150px_1fr] gap-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="min-w-0 break-words">{value ?? '—'}</span>
    </div>
);

const RequestDetailsDialog = ({
    open,
    onClose,
    request,
    loading,
    error,
    mode,
    onApprove,
    onReject,
}: RequestDetailsDialogProps) => {
    const status = approvalEffectiveStatus(request);
    const requester = approvalRequester(request);
    const canDecide = mode === 'inbox' && !!request?.canDecide && status === 'PENDING';

    return (
        <Dialog open={open} onOpenChange={(value) => !value && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-[720px]">
                <DialogHeader>
                    <DialogTitle className="flex flex-wrap items-center gap-2">
                        <span>{approvalActionName(request)}</span>
                        <ApprovalStatusBadge status={status} />
                    </DialogTitle>
                    <DialogDescription className="font-mono text-xs">
                        {request?.requestReference || request?.id || 'Approval request'}
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="py-10 text-center text-sm text-muted-foreground">Loading request…</div>
                ) : error ? (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>
                ) : request ? (
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <DetailRow label="Action" value={approvalActionName(request)} />
                            <DetailRow label="Requester" value={approvalUserName(requester)} />
                            <DetailRow label="Document" value={approvalDocumentLabel(request)} />
                            <DetailRow
                                label="Resource"
                                value={
                                    request.resourceType
                                        ? `${request.resourceType}${request.resourceId ? ` · ${request.resourceId}` : ''}`
                                        : '—'
                                }
                            />
                            <DetailRow
                                label="Scope"
                                value={
                                    [
                                        request.companyStoreId ? `Store ${request.companyStoreId}` : null,
                                        request.warehouseId ? `Warehouse ${request.warehouseId}` : null,
                                        request.companyDebtorId ? `Debtor ${request.companyDebtorId}` : null,
                                    ]
                                        .filter(Boolean)
                                        .join(' · ') || '—'
                                }
                            />
                            <DetailRow label="Terminal" value={request.terminalId || '—'} />
                            <DetailRow label="Requested" value={formatApprovalDate(request.createdAt)} />
                            <DetailRow
                                label={status === 'APPROVED' ? 'Complete within' : 'Expires'}
                                value={
                                    <span className="flex items-center gap-2">
                                        <span>{formatApprovalDate(request.expiresAt)}</span>
                                        <ApprovalCountdown
                                            expiresAt={request.expiresAt}
                                            fallbackSeconds={request.secondsRemaining}
                                        />
                                    </span>
                                }
                            />
                            {request.reason ? <DetailRow label="Reason" value={request.reason} /> : null}
                            {request.decision ? <DetailRow label="Decision" value={request.decision} /> : null}
                            {request.decisionReason ? <DetailRow label="Decision reason" value={request.decisionReason} /> : null}
                            {request.decidedAt ? <DetailRow label="Decided at" value={formatApprovalDate(request.decidedAt)} /> : null}
                            {request.approvedByUser ? (
                                <DetailRow label="Decided by" value={approvalUserName(request.approvedByUser)} />
                            ) : null}
                            {request.approvalGroup ? <DetailRow label="Group" value={request.approvalGroup} /> : null}
                        </div>

                        {request.context && Object.keys(request.context).length ? (
                            <div className="space-y-1">
                                <div className="text-xs font-medium text-muted-foreground">Request context</div>
                                <pre className="max-h-40 overflow-auto rounded-md border bg-muted/40 p-2 text-[11px] leading-relaxed">
                                    {JSON.stringify(request.context, null, 2)}
                                </pre>
                            </div>
                        ) : null}

                        <Separator />

                        <div className="space-y-2">
                            <div className="text-sm font-medium">Timeline</div>
                            {request.timeline?.length ? (
                                <ol className="space-y-2">
                                    {request.timeline.map((entry, index) => (
                                        <li key={`${entry.event || 'event'}-${entry.timestamp || index}`} className="flex gap-3">
                                            <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-blue-500" />
                                            <div className="min-w-0 text-sm">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-medium">
                                                        {String(entry.event || 'EVENT').replace(/_/g, ' ')}
                                                    </span>
                                                    <span className="text-xs text-muted-foreground">
                                                        {formatApprovalDate(entry.timestamp)}
                                                    </span>
                                                </div>
                                                {entry.reason ? (
                                                    <div className="text-xs text-muted-foreground">{entry.reason}</div>
                                                ) : null}
                                                {entry.actorUser ? (
                                                    <div className="text-xs text-muted-foreground">
                                                        {approvalUserName(entry.actorUser)}
                                                    </div>
                                                ) : null}
                                                {entry.terminalId ? (
                                                    <div className="font-mono text-[11px] text-muted-foreground">
                                                        Terminal {entry.terminalId}
                                                    </div>
                                                ) : null}
                                            </div>
                                        </li>
                                    ))}
                                </ol>
                            ) : (
                                <div className="text-sm text-muted-foreground">No timeline entries.</div>
                            )}
                        </div>
                    </div>
                ) : null}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Close
                    </Button>
                    {canDecide ? (
                        <>
                            <Button type="button" variant="destructive" onClick={onReject}>
                                <XCircle className="mr-1 h-4 w-4" />
                                Reject
                            </Button>
                            <Button
                                type="button"
                                className="bg-green-600 text-white hover:bg-green-700"
                                onClick={onApprove}
                            >
                                <CheckCircle2 className="mr-1 h-4 w-4" />
                                Approve
                            </Button>
                        </>
                    ) : null}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default RequestDetailsDialog;
