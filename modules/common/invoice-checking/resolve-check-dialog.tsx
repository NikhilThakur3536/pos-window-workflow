'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
    useResolveInvoiceCheck,
    useGetReasonMasterList,
    useGetInvoiceCheckById,
    type InvoiceCheckingSession,
    type InvoiceCheckResolution,
    type InvoiceCheckResolutionInput,
    type ResolveInvoiceCheckInput,
    INVOICE_DISCREPANCY_ACTIONS,
} from '@/api-queries/invoice-checking';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import ApprovalDialog from '@/components/approval/ApprovalDialog';

interface ResolveRow {
    discrepancyId?: string;
    sequenceNo?: number;
    description?: string;
    expectedQuantity?: number;
    action: string;
    availableQty: number;
    quantity: number;
    reasonId?: string;
    reason: string;
    linkedDocumentType?: string;
    linkedDocumentId?: string;
}

interface ResolveCheckDialogProps {
    session: InvoiceCheckingSession | null;
    open: boolean;
    onClose: () => void;
}

const LINKED_DOCUMENT_TYPES = ['CREDIT_NOTE_REQ', 'RETURN_NOTE', 'CREDIT_NOTE', 'RETURN_ORDER', 'OTHER'] as const;

const ResolveCheckDialog = ({ session, open, onClose }: ResolveCheckDialogProps) => {
    const resolveMutation = useResolveInvoiceCheck();
    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();

    const { data: detailRes } = useGetInvoiceCheckById(open && session?.id ? session.id : null);
    const detailSession = detailRes?.data || session;

    const { data: reasonRes } = useGetReasonMasterList({ limit: 200, status: 'ACTIVE' });
    const reasonOptions = useMemo(
        () => (reasonRes?.data || []).filter((r) => r.id && r.status !== 'INACTIVE'),
        [reasonRes],
    );

    const [rows, setRows] = useState<ResolveRow[]>([]);
    const [reason, setReason] = useState('');
    const [isPending, setIsPending] = useState(false);

    const pendingMetaRef = useRef<ResolveInvoiceCheckInput | null>(null);

    const buildRows = (): ResolveRow[] => {
        const priorQty = (d: { resolutions?: InvoiceCheckResolution[] }) =>
            (d.resolutions || []).reduce((sum, r) => sum + (Number(r.quantity) || 0), 0);

        const rows = (detailSession?.discrepancies || []).map((d) => {
            const expected = Number(d.expectedQuantity) || 0;
            const accepted = Number(d.acceptedQuantity) || 0;
            const variance = expected - accepted;
            const rejected = Number(d.rejectedQuantity) || 0;
            const unresolved = Number(d.unresolvedQuantity) || 0;
            const other = Number(d.quantity) || 0;
            const total = variance > 0 ? variance : rejected || unresolved || other;
            const resolvedSoFar = priorQty({ resolutions: d.resolutions || [] });
            const availableQty = Math.max(total - resolvedSoFar, 0);
            const existingResolution = (d.resolutions || []).find((r) => r.linkedDocumentType);

            return {
                discrepancyId: d.id,
                sequenceNo: d.sequenceNo,
                description: d.stockDetail?.description || d.description || d.itemCode || d.companyStockDetailId || '',
                expectedQuantity: expected || Number(d.actualQuantity) || 0,
                action: 'RETURN' as string,
                availableQty,
                quantity: availableQty,
                reasonId: d.reasonId || '',
                reason: d.reason || '',
                linkedDocumentType: existingResolution?.linkedDocumentType || '',
                linkedDocumentId: existingResolution?.linkedDocumentId || '',
            };
        });

        return rows.filter((r) => r.discrepancyId && r.availableQty > 0);
    };

    const totalResolved = useMemo(() => rows.reduce((sum, r) => sum + (r.quantity || 0), 0), [rows]);

    useEffect(() => {
        if (open && session) {
            setRows(buildRows());
            setReason('');
            pendingMetaRef.current = null;
        }
    }, [open, session?.id, detailSession?.id]);

    const updateRow = (index: number, patch: Partial<ResolveRow>) => {
        setRows((prev) => prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row)));
    };

    const buildPayload = (): ResolveInvoiceCheckInput => ({
        id: session?.id || '',
        ...(reason ? { reason } : {}),
        resolutions: rows.map((r) => {
            const resolution: InvoiceCheckResolutionInput = {
                ...(r.discrepancyId ? { discrepancyId: r.discrepancyId } : {}),
                action: r.action,
                quantity: r.quantity || 0,
                reasonId: r.reasonId,
                ...(r.reason ? { reason: r.reason } : {}),
                ...(r.linkedDocumentType ? { linkedDocumentType: r.linkedDocumentType } : {}),
                ...(r.linkedDocumentId ? { linkedDocumentId: r.linkedDocumentId } : {}),
            };
            return resolution;
        }),
    });

    const handleSuccess = (data: { success: boolean; message?: string }) => {
        if (data?.success) {
            toast.success('Discrepancies resolved');
            setIsPending(false);
            pendingMetaRef.current = null;
            onClose();
        } else {
            toast.error(data?.message || 'Resolve failed');
        }
    };

    const submitWithToken = (payload: ResolveInvoiceCheckInput) => {
        resolveMutation
            .mutateAsync(payload)
            .then((data) => {
                setIsPending(false);
                handleSuccess(data);
            })
            .catch((error) => {
                setIsPending(false);
                const info = isApprovalRequiredError(error);
                if (info) {
                    pendingMetaRef.current = payload;
                    setApproval({ ...info, actionLabel: 'Resolve Invoice Check' });
                } else {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                }
            });
    };

    const handleSubmit = () => {
        if (!session) return;
        if (!rows.length) return toast.error('No discrepancies to resolve');
        for (const r of rows) {
            const label = r.description || `discrepancy ${r.sequenceNo ?? ''}`.trim() || 'a discrepancy';
            if (!r.quantity || r.quantity <= 0) return toast.error(`Enter the quantity to resolve for ${label}`);
            if (r.quantity > r.availableQty) return toast.error(`Quantity exceeds the resolvable quantity for ${label}`);
            if (!r.reasonId) return toast.error(`Select a resolution reason for ${label}`);
            if (r.action === 'RETURN' && !r.linkedDocumentType)
                return toast.error(`A linked document type (e.g. Return Note) is required for ${label}`);
        }
        setIsPending(true);
        submitWithToken(buildPayload());
    };

    const handleApproved = (token: string) => {
        const meta = pendingMetaRef.current;
        if (!meta) {
            closeApproval();
            return;
        }
        setIsPending(true);
        resolveMutation
            .mutateAsync({ ...meta, approvalToken: token })
            .then((data) => {
                setIsPending(false);
                pendingMetaRef.current = null;
                closeApproval();
                handleSuccess(data);
            })
            .catch((error) => {
                setIsPending(false);
                const info = isApprovalRequiredError(error);
                if (info) {
                    setApproval({ ...info, actionLabel: 'Resolve Invoice Check' });
                } else {
                    closeApproval();
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                }
            });
    };

    const handleOpenChange = (next: boolean) => {
        if (!next && !isPending) onClose();
    };

    return (
        <>
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="sm:max-w-4xl">
                    <DialogHeader>
                        <DialogTitle>Resolve Discrepancies</DialogTitle>
                        <DialogDescription>
                            {session?.sourceDocumentNumber || session?.sourceDocumentId || session?.id} ·{' '}
                            {rows.length ? `${rows.length} discrepancy(ies) · ${totalResolved} unit(s) to resolve` : 'No discrepancies'}
                        </DialogDescription>
                    </DialogHeader>

                    {rows.length ? (
                        <div className="max-h-[55vh] overflow-y-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="border-b text-xs text-muted-foreground">
                                    <tr className="text-left">
                                        <th className="p-2">Description</th>
                                        <th className="p-2">Action</th>
                                        <th className="p-2 text-right">Qty</th>
                                        <th className="p-2">Reason</th>
                                        <th className="p-2">Reason Note</th>
                                        <th className="p-2">Linked Doc Type</th>
                                        <th className="p-2">Linked Doc Id</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((row, index) => (
                                        <tr key={`${row.discrepancyId || ''}-${row.sequenceNo || index}`} className="border-b align-top">
                                            <td className="max-w-[200px] truncate p-2">
                                                <div className="truncate">{row.description || '—'}</div>
                                                <div className="text-xs text-muted-foreground">
                                                    {row.expectedQuantity ? `Expected ${row.expectedQuantity}` : ''}
                                                    {row.availableQty ? ` · To resolve ${row.availableQty}` : ''}
                                                </div>
                                            </td>
                                            <td className="p-2">
                                                <Select value={row.action} onValueChange={(value) => updateRow(index, { action: value })}>
                                                    <SelectTrigger className="h-8 w-32">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {INVOICE_DISCREPANCY_ACTIONS.map((action) => (
                                                            <SelectItem key={action} value={action}>
                                                                {action.replace(/_/g, ' ')}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </td>
                                            <td className="p-2">
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    max={row.availableQty}
                                                    className="h-8 w-24 text-right"
                                                    value={row.quantity || ''}
                                                    onChange={(e) => updateRow(index, { quantity: Number(e.target.value) || 0 })}
                                                />
                                            </td>
                                            <td className="p-2">
                                                <Select
                                                    value={row.reasonId || ''}
                                                    onValueChange={(value) =>
                                                        updateRow(index, { reasonId: value === 'none' ? '' : value })
                                                    }
                                                >
                                                    <SelectTrigger className="h-8 w-40">
                                                        <SelectValue placeholder="No reason" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="none">No reason</SelectItem>
                                                        {reasonOptions.map((r) => (
                                                            <SelectItem key={r.id} value={r.id}>
                                                                {r.reason || r.name || r.description || r.id}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </td>
                                            <td className="p-2">
                                                <Input
                                                    className="h-8 w-36"
                                                    placeholder="Reason"
                                                    value={row.reason || ''}
                                                    onChange={(e) => updateRow(index, { reason: e.target.value })}
                                                />
                                            </td>
                                            <td className="p-2">
                                                <Select
                                                    value={row.linkedDocumentType || ''}
                                                    onValueChange={(value) => updateRow(index, { linkedDocumentType: value })}
                                                >
                                                    <SelectTrigger className="h-8 w-40">
                                                        <SelectValue placeholder="Select doc" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {LINKED_DOCUMENT_TYPES.map((type) => (
                                                            <SelectItem key={type} value={type}>
                                                                {type.replace(/_/g, ' ')}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </td>
                                            <td className="p-2">
                                                <Input
                                                    className="h-8 w-36"
                                                    placeholder="Doc id"
                                                    value={row.linkedDocumentId || ''}
                                                    onChange={(e) => updateRow(index, { linkedDocumentId: e.target.value })}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="py-6 text-center text-sm text-muted-foreground">
                            This check has no rejected or unresolved quantities to resolve.
                        </p>
                    )}

                    <div>
                        <Label className="text-sm font-medium">Overall Note</Label>
                        <Input
                            className="mt-1"
                            placeholder="Optional overall note for this resolution"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={handleSubmit}
                            disabled={isPending || resolveMutation.isPending || !rows.length}
                        >
                            {isPending || resolveMutation.isPending ? (
                                <>
                                    <Loader2 className="mr-1 h-4 w-4 animate-spin" /> Submitting…
                                </>
                            ) : (
                                'Submit Resolution'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={handleApproved}
            />
        </>
    );
};

export default ResolveCheckDialog;