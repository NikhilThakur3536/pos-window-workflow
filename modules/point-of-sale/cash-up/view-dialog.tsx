import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAuthUser } from '@/stores/auth-user.store';
import { CashUpDetails, CashUpDenomination } from '@/api-queries/till-management/cash-up';
import moment from 'moment';

interface CashUpViewDialogProps {
    data: CashUpDetails | null;
    onClose: () => void;
}

const CashUpViewDialog = ({ data, onClose }: CashUpViewDialogProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const formatMoney = (value?: string | null) => {
        const num = Number(value || 0) || 0;
        return `${currencySymbol} ${num.toFixed(2)}`;
    };

    const total = (data?.denominations || []).reduce((sum, d) => {
        if (d.value) return sum + (Number(d.value) || 0);
        const conv = Number(d.denomination?.conversionValue || d.Denomination?.conversionValue || 0) || 0;
        return sum + conv * d.count;
    }, 0);

    const denomLabel = (d: CashUpDenomination) =>
        d.denomination?.label || d.Denomination?.label || d.denominationId;

    const denomValue = (d: CashUpDenomination) =>
        Number(d.value) ||
        (Number(d.denomination?.conversionValue || d.Denomination?.conversionValue || 0) || 0) * d.count;

    return (
        <Dialog open={!!data} onOpenChange={() => onClose()}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle>Cash Up Details</DialogTitle>
                </DialogHeader>

                {data ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <span className="text-muted-foreground">Cash Up Date: </span>
                                <span>{data.cashUpDate ? moment(data.cashUpDate).format('DD/MM/YYYY') : 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Till: </span>
                                <span>{data.till?.name || data.till?.tillNumber || data.tillId || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Store: </span>
                                <span>{data.store?.name || 'N/A'}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Shift: </span>
                                <span>
                                    {data.shift?.currentShiftNumber ? `Shift ${data.shift.currentShiftNumber}` : 'N/A'}
                                    {data.shift?.status ? ` (${data.shift.status})` : ''}
                                </span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Cash Float: </span>
                                <span>{formatMoney(data.cashFloat)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Status: </span>
                                <span>{data.shift?.status || data.status || 'N/A'}</span>
                            </div>
                        </div>

                        <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border p-3">
                            {(data.denominations || []).length === 0 && (
                                <div className="text-center text-sm text-muted-foreground">No denominations recorded.</div>
                            )}
                            {(data.denominations || []).map((d, idx) => (
                                <div key={d.id || idx} className="flex items-center justify-between border-b pb-2 last:border-0">
                                    <span className="text-sm">{denomLabel(d)}</span>
                                    <span className="text-sm">
                                        {d.count} x {formatMoney(String(d.denomination?.conversionValue || d.Denomination?.conversionValue || 0))} ={' '}
                                        <strong>{formatMoney(String(denomValue(d)))}</strong>
                                    </span>
                                </div>
                            ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <span className="text-muted-foreground">Discount: </span>
                                <span>{formatMoney(data.discountAmount)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Coupon: </span>
                                <span>{formatMoney(data.couponAmount)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Cheques: </span>
                                <span>{formatMoney(data.cheques)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Bank Transfers: </span>
                                <span>{formatMoney(data.bankTransfers)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Vouchers Cashed In: </span>
                                <span>{formatMoney(data.vouchersCashedIn)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Safe Drop: </span>
                                <span>{formatMoney(data.safeDrop)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">Other: </span>
                                <span>{formatMoney(data.other)}</span>
                            </div>
                            <div>
                                <span className="text-muted-foreground">EPOS: </span>
                                <span>{formatMoney(data.epos)}</span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-md bg-muted px-4 py-3">
                            <span className="text-sm font-medium">Total</span>
                            <span className="text-lg font-bold">{formatMoney(String(total))}</span>
                        </div>

                        <div className="flex justify-end">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Close
                            </Button>
                        </div>
                    </div>
                ) : null}
            </DialogContent>
        </Dialog>
    );
};

export default CashUpViewDialog;