'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { InvoiceCheckingSession, InvoiceCheckDiscrepancy, InvoiceCheckUserRef } from '@/api-queries/invoice-checking';

interface ViewCheckDialogProps {
    session: InvoiceCheckingSession | null;
    open: boolean;
    onClose: () => void;
}

const detailRow = (label: string, value?: string | number | null) => (
    <div className="flex items-center justify-between gap-4 border-b py-1.5 text-sm last:border-0">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium text-right">{value || '—'}</span>
    </div>
);

const userName = (user?: InvoiceCheckUserRef | null) => {
    if (!user) return null;
    const parts = [user.firstName, user.surname].filter(Boolean).join(' ');
    if (!parts) return user.id;
    return [`${parts}${user.staffNumber ? ` (#${user.staffNumber})` : ''}`, user.email].filter(Boolean).join(' · ');
};

const fmtQty = (value?: string | number | null) => {
    if (value == null || value === '') return '—';
    const n = Number(value);
    if (!Number.isFinite(n)) return String(value);
    return n.toLocaleString(undefined, { maximumFractionDigits: 3 });
};

const statusBadge = (status?: string) => {
    const tone =
        status === 'RESOLVED'
            ? 'bg-emerald-100 text-emerald-700'
            : status === 'OPEN'
              ? 'bg-amber-100 text-amber-700'
              : status === 'NONE'
                ? 'bg-gray-100 text-gray-600'
                : 'bg-gray-100 text-gray-600';
    return <Badge variant="outline" className={`text-[10px] font-medium ${tone}`}>{status || '—'}</Badge>;
};

const ViewCheckDialog = ({ session, open, onClose }: ViewCheckDialogProps) => {
    if (!session) return null;

    const rows: InvoiceCheckDiscrepancy[] = session.discrepancies?.length
        ? session.discrepancies
        : (session.items || []).map((it) => ({
              sequenceNo: it.sequenceNo,
              companyStockDetailId: it.companyStockDetailId,
              itemCode: it.itemCode,
              description: it.description,
              expectedQuantity: it.expectedQuantity,
              actualQuantity: it.actualQuantity,
              acceptedQuantity: it.acceptedQuantity,
              rejectedQuantity: it.rejectedQuantity,
              unresolvedQuantity: it.unresolvedQuantity,
              discrepancyType: it.discrepancyType,
              reason: it.reason,
              batchNumber: it.batchNumber,
              expiryDate: it.expiryDate,
              stockDetail: { id: it.companyStockDetailId } as InvoiceCheckDiscrepancy['stockDetail'],
          }));

    const checkedBy = userName(session.checkedByUser);
    const approvedBy = userName(session.approvedByUser);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-5xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                        Invoice Check
                        <Badge variant="default" className="text-xs">
                            {session.status}
                        </Badge>
                        {session.direction ? (
                            <Badge variant="secondary" className="text-xs">
                                {session.direction}
                            </Badge>
                        ) : null}
                    </DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Source</div>
                        {detailRow('Document Type', session.sourceDocumentType)}
                        {detailRow('Document Number', session.sourceDocumentNumber)}
                        {detailRow('Document Id', session.sourceDocumentId)}
                        {detailRow('Client Doc Id', session.clientDocumentId)}
                        {detailRow('Stock Movement Doc', session.stockMovementDocumentId)}
                    </div>
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Parties</div>
                        {detailRow('Creditor', session.companyCreditor?.name || session.companyCreditorName)}
                        {detailRow('Creditor Id', session.companyCreditorId)}
                        {detailRow('Debtor', session.companyDebtor?.name || session.companyDebtorName)}
                        {detailRow('Debtor Id', session.companyDebtorId)}
                        {detailRow('Warehouse', session.warehouse?.name || session.warehouseName || session.warehouseId)}
                    </div>
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Activity</div>
                        {detailRow('Status', session.status)}
                        {detailRow('Check Stage', session.checkoutStage)}
                        {detailRow('Checked By', checkedBy)}
                        {detailRow('Approved By', approvedBy)}
                        {detailRow('Posted By', userName(session.postedByUser))}
                        {detailRow('Created By', session.createdByName || session.createdBy || session.createdByUserId)}
                        {detailRow('Started At', session.startedAt ? new Date(session.startedAt).toLocaleString() : null)}
                        {detailRow('Completed At', session.completedAt ? new Date(session.completedAt).toLocaleString() : null)}
                        {detailRow('Notes', session.notes)}
                    </div>
                </div>

                {rows.length ? (
                    <div>
                        <div className="mb-2 flex items-center justify-between">
                            <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                                Items ({rows.length})
                            </div>
                        </div>
                        <div className="max-h-[34vh] overflow-y-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="border-b text-xs text-muted-foreground">
                                    <tr className="text-left">
                                        <th className="p-2">#</th>
                                        <th className="p-2">Description</th>
                                        <th className="p-2 text-right">Expected</th>
                                        <th className="p-2 text-right">Actual</th>
                                        <th className="p-2 text-right">Accepted</th>
                                        <th className="p-2 text-right">Rejected</th>
                                        <th className="p-2 text-right">Unresolved</th>
                                        <th className="p-2">Discrepancy</th>
                                        <th className="p-2">Status</th>
                                        <th className="p-2">Reason</th>
                                        <th className="p-2">Batch</th>
                                        <th className="p-2">Expiry</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map((d, index) => (
                                        <tr key={d.id || `${d.sequenceNo}-${index}`} className="border-b align-top">
                                            <td className="p-2 text-muted-foreground">{d.sequenceNo ?? index + 1}</td>
                                            <td className="max-w-[220px] p-2">
                                                <div className="truncate font-medium">
                                                    {d.stockDetail?.description || d.description || d.itemCode || d.companyStockDetailId || '—'}
                                                </div>
                                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                                                    <span>{d.stockDetail?.itemCode || d.itemCode || ''}</span>
                                                    {(d.stockDetail?.barcode || d.expectedBarcode) ? (
                                                        <span className="font-mono">{d.stockDetail?.barcode || d.expectedBarcode}</span>
                                                    ) : null}
                                                </div>
                                            </td>
                                            <td className="p-2 text-right tabular-nums">{fmtQty(d.expectedQuantity)}</td>
                                            <td className="p-2 text-right tabular-nums">{fmtQty(d.actualQuantity)}</td>
                                            <td className="p-2 text-right tabular-nums">{fmtQty(d.acceptedQuantity)}</td>
                                            <td className="p-2 text-right font-medium text-red-600 tabular-nums">
                                                {fmtQty(d.rejectedQuantity)}
                                            </td>
                                            <td className="p-2 text-right text-amber-600 tabular-nums">
                                                {fmtQty(d.unresolvedQuantity)}
                                            </td>
                                            <td className="whitespace-nowrap p-2">
                                                {d.discrepancyType && d.discrepancyType !== 'NONE' ? (
                                                    <Badge variant="secondary" className="text-[10px]">
                                                        {String(d.discrepancyType).replace(/_/g, ' ')}
                                                    </Badge>
                                                ) : (
                                                    '—'
                                                )}
                                            </td>
                                            <td className="p-2">{statusBadge(d.status)}</td>
                                            <td className="p-2 text-muted-foreground">{d.reason || '—'}</td>
                                            <td className="p-2 text-muted-foreground">{d.batchNumber || '—'}</td>
                                            <td className="p-2 text-muted-foreground">{d.expiryDate || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : (
                    <p className="py-4 text-center text-sm text-muted-foreground">No items recorded for this check.</p>
                )}

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ViewCheckDialog;