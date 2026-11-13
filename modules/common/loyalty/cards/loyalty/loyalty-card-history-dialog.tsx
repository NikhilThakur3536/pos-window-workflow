import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import moment from 'moment';
import { LoyaltyCardDetails, useGetLoyaltyCardHistory } from '@/api-queries/loyalty/loyalty-cards';

interface LoyaltyCardHistoryDialogProps {
    open: boolean;
    onClose: () => void;
    card: LoyaltyCardDetails | null;
}

/** Setup history for a physical card; separate from points history. */
export default function LoyaltyCardHistoryDialog({ open, onClose, card }: LoyaltyCardHistoryDialogProps) {
    const [pageIndex, setPageIndex] = useState(0);
    const pageSize = 25;
    const query = useGetLoyaltyCardHistory(
        { id: card?.id || '', limit: pageSize, offset: pageIndex * pageSize },
        { enabled: open && !!card?.id },
    );

    const rows = query?.data?.data?.rows || [];
    const count = query?.data?.data?.count || 0;
    const pageCount = Math.max(1, Math.ceil(count / pageSize));

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[680px]">
                <DialogHeader>
                    <DialogTitle>Card Setup History</DialogTitle>
                </DialogHeader>

                <div className="text-sm text-gray-600">
                    {card?.name} {card?.cardNumber ? `• ${card.cardNumber}` : ''}
                </div>

                {query.isLoading ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
                        <Loader2 className="h-4 w-4 animate-spin" /> Loading history…
                    </div>
                ) : (
                    <div className="rounded-md border">
                        <table className="w-full text-sm">
                            <thead className="bg-gray-100 text-left text-xs">
                                <tr>
                                    <th className="p-2">Date</th>
                                    <th className="p-2">Action</th>
                                    <th className="p-2">User</th>
                                    <th className="p-2">Remarks</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.length ? (
                                    rows.map((row) => (
                                        <tr key={row.id} className="border-t">
                                            <td className="p-2 whitespace-nowrap">
                                                {moment(row.createdAt).format('DD MMM YYYY HH:mm')}
                                            </td>
                                            <td className="p-2 capitalize">
                                                {(row.action || row.status || row.description || '—')
                                                    .toString()
                                                    .replaceAll('_', ' ')
                                                    .toLowerCase()}
                                            </td>
                                            <td className="p-2">{row.user?.name || row.createdBy || '—'}</td>
                                            <td className="p-2">{row.remarks || row.description || '—'}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} className="p-4 text-center text-gray-500">
                                            No setup history recorded.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

                <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-500">
                        Page {pageIndex + 1} of {pageCount}
                    </span>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={pageIndex === 0}
                            onClick={() => setPageIndex((page) => Math.max(0, page - 1))}
                        >
                            Previous
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={pageIndex + 1 >= pageCount}
                            onClick={() => setPageIndex((page) => page + 1)}
                        >
                            Next
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
