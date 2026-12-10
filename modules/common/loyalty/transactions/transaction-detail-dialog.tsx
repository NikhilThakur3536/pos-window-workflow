import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import moment from 'moment';
import {
    getSignedPoints,
    useGetLoyaltyTransactionById,
    type LoyaltyTransactionDetails,
} from '@/api-queries/loyalty/transactions';

interface LoyaltyTransactionDetailDialogProps {
    open: boolean;
    onClose: () => void;
    transactionId?: string;
    /** Row data already on screen, shown while the detail request is in flight. */
    fallback?: LoyaltyTransactionDetails | null;
}

const typeStyles: Record<string, string> = {
    EARN: 'bg-green-100 text-green-700',
    REDEEM: 'bg-red-100 text-red-700',
    OTHER: 'bg-blue-100 text-blue-700',
    ADJUST: 'bg-amber-100 text-amber-800',
    REVERSAL: 'bg-purple-100 text-purple-700',
};

const typeLabel = (type?: string) => {
    if (!type) return '—';
    return type
        .replaceAll('_', ' ')
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const holderName = (transaction?: LoyaltyTransactionDetails | null) =>
    transaction?.customerLoyaltyCard?.customer?.name ||
    transaction?.debtorLoyaltyCard?.CompanyDebtor?.name ||
    transaction?.customer?.name ||
    transaction?.debtor?.name ||
    '—';

const cardNumber = (transaction?: LoyaltyTransactionDetails | null) =>
    transaction?.customerLoyaltyCard?.loyaltyCard?.cardNumber ||
    transaction?.debtorLoyaltyCard?.loyaltyCard?.cardNumber ||
    '—';

/** Full detail of a single points movement, including the linked reversal when present. */
export default function LoyaltyTransactionDetailDialog({
    open,
    onClose,
    transactionId,
    fallback,
}: LoyaltyTransactionDetailDialogProps) {
    const query = useGetLoyaltyTransactionById(open ? transactionId || '' : '');
    const transaction = query.data?.data || fallback;
    const signed = getSignedPoints(transaction);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[620px]">
                <DialogHeader>
                    <DialogTitle>Points Transaction</DialogTitle>
                </DialogHeader>

                {query.isLoading && !transaction ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-gray-500">
                        <Loader2 className="h-4 w-4 animate-spin" /> Loading transaction…
                    </div>
                ) : transaction ? (
                    <div className="space-y-3 text-sm">
                        <div className="flex items-center justify-between">
                            <Badge className={typeStyles[transaction.transactionType] || 'bg-gray-100 text-gray-700'}>
                                {typeLabel(transaction.transactionType)}
                            </Badge>
                            <span
                                className={
                                    signed < 0 ? 'text-lg font-bold text-red-600' : 'text-lg font-bold text-green-700'
                                }
                            >
                                {signed > 0 ? `+${signed}` : signed} points
                            </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2 rounded-md border bg-gray-50 p-3">
                            <div>
                                <span className="text-gray-500">Date: </span>
                                {transaction.transactionDate
                                    ? moment(transaction.transactionDate).format('DD MMM YYYY HH:mm')
                                    : '—'}
                            </div>
                            <div>
                                <span className="text-gray-500">Holder: </span>
                                {holderName(transaction)}
                            </div>
                            <div>
                                <span className="text-gray-500">Card: </span>
                                <span className="font-mono">{cardNumber(transaction)}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Membership: </span>
                                {transaction.customerLoyaltyCard?.membership?.name ||
                                    transaction.debtorLoyaltyCard?.membership?.name ||
                                    '—'}
                            </div>
                            <div>
                                <span className="text-gray-500">Reference type: </span>
                                {typeLabel(transaction.referenceType)}
                            </div>
                            <div>
                                <span className="text-gray-500">Reference: </span>
                                {transaction.referenceId || '—'}
                            </div>
                            <div className="col-span-2">
                                <span className="text-gray-500">Remarks: </span>
                                {transaction.remarks || '—'}
                            </div>
                        </div>

                        {transaction.reversalOfTransactionId && (
                            <div className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">
                                This movement reverses an earlier transaction ({transaction.reversalOfTransactionId}).
                            </div>
                        )}
                        {transaction.reversedByTransactionId && (
                            <div className="rounded-md bg-purple-50 p-3 text-xs text-purple-800">
                                This movement was later reversed by transaction {transaction.reversedByTransactionId}.
                            </div>
                        )}
                    </div>
                ) : (
                    <p className="py-6 text-sm text-gray-500">Transaction details are unavailable.</p>
                )}
            </DialogContent>
        </Dialog>
    );
}
