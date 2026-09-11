'use client';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { InvoiceCheckingSession } from '@/api-queries/invoice-checking';

interface ViewCheckDialogProps {
    session: InvoiceCheckingSession | null;
    open: boolean;
    onClose: () => void;
}

const detailRow = (label: string, value?: string | number | null) => (
    <div className="flex items-center justify-between gap-4 border-b py-1.5 text-sm last:border-0">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{value || '—'}</span>
    </div>
);

const ViewCheckDialog = ({ session, open, onClose }: ViewCheckDialogProps) => {
    if (!session) return null;

    const partyName = session.companyDebtorName || session.companyCreditorName || '—';
    const partyType = session.companyDebtorId ? 'Store' : session.companyCreditorId ? 'Supplier' : 'Party';

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                        Invoice Check
                        <Badge variant="default" className="text-xs">
                            {session.status}
                        </Badge>
                    </DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Source</div>
                        {detailRow('Document Type', session.sourceDocumentType)}
                        {detailRow('Document Number', session.sourceDocumentNumber)}
                        {detailRow('Document Id', session.sourceDocumentId)}
                        {detailRow('Direction', session.direction)}
                    </div>
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Parties</div>
                        {detailRow(partyType, partyName)}
                        {detailRow('Warehouse', session.warehouseName || session.warehouseId)}
                        {detailRow('Created By', session.createdByName || session.createdByUserId)}
                        {detailRow('Created At', session.createdAt ? new Date(session.createdAt).toLocaleString() : null)}
                        {detailRow('Notes', session.notes)}
                    </div>
                </div>

                {session.items?.length ? (
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Items</div>
                        <div className="max-h-[34vh] overflow-y-auto rounded-md border">
                            <table className="w-full text-sm">
                                <thead className="border-b text-xs text-muted-foreground">
                                    <tr className="text-left">
                                        <th className="p-2">Description</th>
                                        <th className="p-2 text-right">Expected</th>
                                        <th className="p-2 text-right">Actual</th>
                                        <th className="p-2 text-right">Accepted</th>
                                        <th className="p-2 text-right">Rejected</th>
                                        <th className="p-2 text-right">Unresolved</th>
                                        <th className="p-2">Discrepancy</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {session.items.map((it, index) => (
                                        <tr key={it.sequenceNo ?? index} className="border-b align-top">
                                            <td className="max-w-[220px] truncate p-2">{it.description || it.companyStockDetailId}</td>
                                            <td className="p-2 text-right">{it.expectedQuantity ?? '—'}</td>
                                            <td className="p-2 text-right">{it.actualQuantity ?? '—'}</td>
                                            <td className="p-2 text-right">{it.acceptedQuantity ?? '—'}</td>
                                            <td className="p-2 text-right">{it.rejectedQuantity ?? '—'}</td>
                                            <td className="p-2 text-right">{it.unresolvedQuantity ?? '—'}</td>
                                            <td className="p-2">{it.discrepancyType || '—'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                ) : null}

                {session.discrepancies?.length ? (
                    <div>
                        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Discrepancies</div>
                        {session.discrepancies.map((d) => (
                            <Badge key={d.id} variant="secondary" className="mr-1 text-xs">
                                {d.discrepancyType || 'DISCREPANCY'} · {d.quantity ?? 0}
                            </Badge>
                        ))}
                    </div>
                ) : null}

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