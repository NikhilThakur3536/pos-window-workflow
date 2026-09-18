import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import moment from 'moment';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useGetCashOfficeHandoverReceipt } from '@/api-queries/cash-office';
import { PageLoader } from '@/components/custom-components/PageLoader';

export function CashOfficeHandoverReceiptDialog({
    open,
    handoverId,
    onClose,
}: {
    open: boolean;
    handoverId: string;
    onClose: () => void;
}) {
    const receiptQuery = useGetCashOfficeHandoverReceipt(open ? handoverId : '');
    const receipt = receiptQuery?.data?.data || null;

    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle>Handover Receipt</DialogTitle>
                </DialogHeader>
                <PageLoader isLoading={receiptQuery.isLoading}>
                    {receipt ? (
                        <div className="space-y-3 rounded-md border p-4 text-sm">
                            <div className="text-center">
                                <div className="font-semibold">CASH OFFICE</div>
                                <div className="text-muted-foreground">Till Handover Receipt</div>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Receipt</span>
                                <span className="font-semibold">{receipt.receiptNumber || '—'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Reference</span>
                                <span>{receipt.clientDocumentId || '—'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Clerk</span>
                                <span>{receipt.clerkName || '—'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Declared Cash</span>
                                <span>{formatMoney(receipt.declaredCashAmount || 0)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Counted Cash</span>
                                <span>{formatMoney(receipt.countedCashAmount || 0)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Variance</span>
                                <span className={`font-semibold ${varianceClassName(Number(receipt.variance) || 0)}`}>
                                    {formatMoney(receipt.variance || 0)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Status</span>
                                <span>
                                    <CashOfficeStatusBadge status={receipt.status} />
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Date</span>
                                <span>{formatDateTime(receipt.receivedAt || receipt.countedAt || receipt.createdAt)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Counted By</span>
                                <span>{receipt.countedByName || receipt.countedBy || '—'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Received By</span>
                                <span>{receipt.receivedByName || receipt.receivedBy || '—'}</span>
                            </div>
                        </div>
                    ) : null}
                </PageLoader>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

const STATUS_CLASS: Record<string, string> = {
    ACTIVE: 'bg-emerald-100 text-emerald-800',
    INACTIVE: 'bg-gray-100 text-gray-600',
    OPEN: 'bg-emerald-100 text-emerald-800',
    CLOSED: 'bg-gray-100 text-gray-600',
    REOPENED: 'bg-amber-100 text-amber-800',
    REQUESTED: 'bg-sky-100 text-sky-800',
    CLAIMED: 'bg-indigo-100 text-indigo-800',
    COUNTED: 'bg-violet-100 text-violet-800',
    PENDING_APPROVAL: 'bg-amber-100 text-amber-800',
    RECEIVED: 'bg-blue-100 text-blue-800',
    ACKNOWLEDGED: 'bg-emerald-100 text-emerald-800',
    REJECTED: 'bg-red-100 text-red-800',
    REVERSED: 'bg-red-100 text-red-800',
    DRAFT: 'bg-gray-100 text-gray-600',
    SUBMITTED: 'bg-sky-100 text-sky-800',
    POSTED: 'bg-emerald-100 text-emerald-800',
    IN_TRANSIT: 'bg-indigo-100 text-indigo-800',
    APPROVED: 'bg-emerald-100 text-emerald-800',
    SUBMITTED_RECON: 'bg-violet-100 text-violet-800',
};

export function CashOfficeStatusBadge({ status }: { status?: string | null }) {
    if (!status) return <Badge variant="outline">—</Badge>;
    const label = status.replace(/_/g, ' ');
    return (
        <Badge variant="outline" className={cn('font-medium', STATUS_CLASS[status] || 'bg-gray-100 text-gray-600')}>
            {label}
        </Badge>
    );
}

export function formatMoney(value?: number | string | null, symbol = 'R') {
    const num = Number(value ?? 0);
    return `${symbol} ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDateTime(value?: string | null) {
    return value ? moment(value).format('DD MMM YYYY, HH:mm') : '—';
}

export function formatDate(value?: string | null) {
    return value ? moment(value).format('DD MMM YYYY') : '—';
}

export function varianceClassName(variance: number) {
    return variance > 0 ? 'text-emerald-700' : variance < 0 ? 'text-red-600' : 'text-muted-foreground';
}