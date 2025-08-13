import { useState, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CalendarIcon, Trash2Icon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { CouponVoucherSelection } from './coupon-voucher-selection';
import { CouponsDataType, VouchersDataType } from '../../../../../dummy-data/product-details-dummy-data';

interface PaymentScreenProps {
    cartTotal: number;
    screenHeight: string;
    onBack: () => void;
    onPaymentSuccess: () => void;
}

export default function PaymentScreen({ cartTotal, onBack, onPaymentSuccess, screenHeight }: PaymentScreenProps) {
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'cash' | 'cheque' | 'card' | null>(null);
    const [cashAmountTendered, setCashAmountTendered] = useState<string>('');
    const [bankAccountNumber, setBankAccountNumber] = useState<string>('');
    const [reference, setReference] = useState<string>('');
    const [cardNumber, setCardNumber] = useState<string>('');
    const [expiryDate, setExpiryDate] = useState<Date | undefined>(undefined);

    // Discount

    const [manualDiscount, setManualDiscount] = useState<number>(0);

    const [appliedCouponVoucherDiscounts, setAppliedCouponVoucherDiscounts] = useState<
        { id: number; code: string; value: number; description: string }[]
    >([]);

    const totalAppliedDiscount = useMemo(() => {
        const couponVoucherSum = appliedCouponVoucherDiscounts.reduce((sum, d) => sum + d.value, 0);
        return manualDiscount + couponVoucherSum;
    }, [manualDiscount, appliedCouponVoucherDiscounts]);

    const handleManualDiscountChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            let value = parseFloat(e.target.value);
            if (isNaN(value) || value < 0) {
                value = 0;
            }

            const currentCouponVoucherSum = appliedCouponVoucherDiscounts.reduce((sum, d) => sum + d.value, 0);
            const potentialTotalDiscount = value + currentCouponVoucherSum;

            if (potentialTotalDiscount > cartTotal) {
                toast.error('Total discount cannot be greater than the cart total amount.');
                value = cartTotal - currentCouponVoucherSum;
                if (value < 0) value = 0;
            }
            setManualDiscount(value);
        },
        [cartTotal, appliedCouponVoucherDiscounts],
    );

    // Coupon Selection

    const [isCouponSelectionModalOpen, setIsCouponSelectionModalOpen] = useState(false);

    const handleSelectCoupon = useCallback(
        (item: CouponsDataType | VouchersDataType) => {
            let calculatedDiscount = 0;
            let description = item.description;

            if (item.code.startsWith('SAVE') && item.discountType === 'fixed') {
                calculatedDiscount = 2;
                description = `Coupon (${item.code}): $2 fixed`;
            } else if (item.discountType === 'percentage') {
                calculatedDiscount = (item.discountValue / 100) * cartTotal;
                if (item.maxDiscount && calculatedDiscount > item.maxDiscount) {
                    calculatedDiscount = item.maxDiscount;
                }
                description = `${item.description} (${item.discountValue}%)`;
            } else if (item.discountType === 'fixed') {
                calculatedDiscount = item.discountValue;
                description = `${item.description} ($${item.discountValue.toFixed(2)})`;
            }

            if (item.minCartAmount && cartTotal < item.minCartAmount) {
                toast.error(
                    `Cart total must be at least $${item.minCartAmount.toFixed(2)} to use this ${item.code.startsWith('GIFT') || item.code.startsWith('BIRTHDAY') || item.code.startsWith('HOLIDAY') ? 'voucher' : 'coupon'}.`,
                );
                return;
            }

            const currentNet =
                cartTotal - (manualDiscount + appliedCouponVoucherDiscounts.reduce((sum, d) => sum + d.value, 0));
            if (calculatedDiscount > currentNet) {
                toast.error(`Discount for ${item.code} cannot exceed the remaining amount to pay.`);
                calculatedDiscount = currentNet;
            }
            if (calculatedDiscount < 0) calculatedDiscount = 0;

            setAppliedCouponVoucherDiscounts((prev) => [
                ...prev,
                { id: item.id, code: item.code, value: calculatedDiscount, description: description },
            ]);
            setIsCouponSelectionModalOpen(false);
            toast.success(`${item.description} applied!`);
        },
        [cartTotal, manualDiscount, appliedCouponVoucherDiscounts],
    );

    const handleRemoveAppliedCouponVoucher = useCallback((idToRemove: number) => {
        setAppliedCouponVoucherDiscounts((prev) => prev.filter((discount) => discount.id !== idToRemove));
        toast.info('Discount removed.');
    }, []);

    // Net Amount To Pay
    const netAmountToPay = useMemo(() => {
        return Math.max(0, cartTotal - totalAppliedDiscount);
    }, [cartTotal, totalAppliedDiscount]);

    const changeDue = useMemo(() => {
        const cashPaid = parseFloat(cashAmountTendered);
        if (selectedPaymentMethod === 'cash' && !isNaN(cashPaid)) {
            const calculatedChange = cashPaid - netAmountToPay;
            return Math.max(0, calculatedChange);
        }
        return 0;
    }, [selectedPaymentMethod, cashAmountTendered, netAmountToPay]);

    const handleCheckout = useCallback(() => {
        let paymentValid = true;

        if (selectedPaymentMethod === 'cash') {
            const cashPaid = parseFloat(cashAmountTendered);
            if (isNaN(cashPaid) || cashPaid < netAmountToPay) {
                toast.error(
                    `Remaining amount of $${(netAmountToPay - (isNaN(cashPaid) ? 0 : cashPaid)).toFixed(2)} is still due.`,
                );
                paymentValid = false;
            }
        } else if (selectedPaymentMethod === 'cheque') {
            if (!bankAccountNumber || !reference) {
                toast.error('Please enter Bank Account Number and Reference for Cheque payment.');
                paymentValid = false;
            }
        } else if (selectedPaymentMethod === 'card') {
            if (!cardNumber || !expiryDate) {
                toast.error('Please enter Card Number and Expiry Date for Card payment.');
                paymentValid = false;
            }
        } else {
            toast.error('Please select a payment method.');
            paymentValid = false;
        }

        if (!paymentValid) return;

        toast.success('Payment confirmed! Sale completed.');
        onPaymentSuccess();
    }, [
        selectedPaymentMethod,
        cashAmountTendered,
        bankAccountNumber,
        reference,
        cardNumber,
        expiryDate,
        netAmountToPay,
        onPaymentSuccess,
    ]);

    return (
        <div className={`flex ${screenHeight} w-full flex-col rounded-lg bg-white shadow-md`}>
            <div className="flex flex-1">
                <div className="w-1/2 overflow-y-auto border-r p-4">
                    {!selectedPaymentMethod ? (
                        <div className="border-b">
                            <h2 className="text-xl font-semibold">Select Payment Method</h2>
                            <RadioGroup
                                value={selectedPaymentMethod || ''}
                                onValueChange={(value: 'cash' | 'cheque' | 'card') => setSelectedPaymentMethod(value)}
                                className="grid gap-4 py-4"
                            >
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="cash" id="cash" />
                                    <Label htmlFor="cash">Cash</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="cheque" id="cheque" />
                                    <Label htmlFor="cheque">Cheque</Label>
                                </div>
                                <div className="flex items-center space-x-2">
                                    <RadioGroupItem value="card" id="card" />
                                    <Label htmlFor="card">Credit / Debit Card</Label>
                                </div>
                            </RadioGroup>
                        </div>
                    ) : (
                        <>
                            <h2 className="mb-4 text-xl font-semibold">
                                {selectedPaymentMethod === 'cash' && 'Cash Payment'}
                                {selectedPaymentMethod === 'cheque' && 'Cheque Payment'}
                                {selectedPaymentMethod === 'card' && 'Card Payment'}
                            </h2>
                            <div className="grid gap-2">
                                {selectedPaymentMethod === 'cash' && (
                                    <>
                                        <Label htmlFor="cashAmount" className="sr-only">
                                            Cash Amount
                                        </Label>
                                        <Input
                                            id="cashAmount"
                                            type="number"
                                            placeholder="Enter cash amount tendered"
                                            value={cashAmountTendered}
                                            onChange={(e) => setCashAmountTendered(e.target.value)}
                                            className="h-12 p-3 text-xl"
                                        />
                                    </>
                                )}

                                {selectedPaymentMethod === 'cheque' && (
                                    <>
                                        <Label htmlFor="bankAccountNumber" className="sr-only">
                                            Bank Account Number
                                        </Label>
                                        <Input
                                            id="bankAccountNumber"
                                            placeholder="Bank Account Number"
                                            value={bankAccountNumber}
                                            onChange={(e) => setBankAccountNumber(e.target.value)}
                                            className="h-8 text-base"
                                        />
                                        <Label htmlFor="reference" className="sr-only">
                                            Reference
                                        </Label>
                                        <Input
                                            id="reference"
                                            placeholder="Reference"
                                            value={reference}
                                            onChange={(e) => setReference(e.target.value)}
                                            className="h-8 text-base"
                                        />
                                    </>
                                )}

                                {selectedPaymentMethod === 'card' && (
                                    <>
                                        <Label htmlFor="cardNumber" className="sr-only">
                                            Card Number
                                        </Label>
                                        <Input
                                            id="cardNumber"
                                            placeholder="Card Number"
                                            value={cardNumber}
                                            onChange={(e) => setCardNumber(e.target.value)}
                                            className="h-8 text-base"
                                        />
                                        <Label htmlFor="expiryDate" className="sr-only">
                                            Expiry Date
                                        </Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant={'outline'}
                                                    className={cn(
                                                        'h-8 w-full justify-start text-left text-base font-normal',
                                                        !expiryDate && 'text-muted-foreground',
                                                    )}
                                                >
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {expiryDate ? format(expiryDate, 'PPP') : <span>Expiry Date</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0">
                                                <Calendar
                                                    mode="single"
                                                    selected={expiryDate}
                                                    onSelect={setExpiryDate}
                                                    initialFocus
                                                    toDate={new Date()}
                                                />
                                            </PopoverContent>
                                        </Popover>
                                    </>
                                )}
                            </div>
                            <Button
                                variant="outline"
                                className="mt-4 w-full"
                                onClick={() => setSelectedPaymentMethod(null)}
                            >
                                Change Method
                            </Button>
                        </>
                    )}

                    <div className="mt-auto pt-4">
                        <h3 className="mb-2 text-lg font-semibold">Add Discount</h3>

                        <div className="mb-2 flex gap-2">
                            <Label htmlFor="manualDiscountInput" className="sr-only">
                                Discount Amount
                            </Label>
                            <Input
                                id="manualDiscountInput"
                                type="number"
                                placeholder="Enter discount amount"
                                value={manualDiscount === 0 ? '' : manualDiscount}
                                onChange={handleManualDiscountChange}
                                className="h-8 flex-1 text-base"
                                min="0"
                            />
                        </div>

                        <div className="my-2 flex items-center gap-2">
                            <div className="flex-1 border-t border-gray-300" />
                            <span className="text-sm text-gray-500">or</span>
                            <div className="flex-1 border-t border-gray-300" />
                        </div>

                        <Button
                            variant="outline"
                            className="w-full"
                            onClick={() => setIsCouponSelectionModalOpen(true)}
                        >
                            Select Coupon / Voucher
                        </Button>
                    </div>
                </div>

                <div className="flex w-1/2 flex-col overflow-y-auto p-4">
                    <div className="grid flex-none gap-2">
                        <div className="space-y-1">
                            <Label htmlFor="amountToPay" className="text-lg font-medium">
                                Amount to Pay
                            </Label>
                            <Input
                                id="amountToPay"
                                value={`$${netAmountToPay.toFixed(2)}`}
                                readOnly
                                className="h-auto p-2 text-right text-2xl font-bold"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="changeDue" className="text-lg font-medium">
                                Change Due
                            </Label>
                            <Input
                                id="changeDue"
                                value={`$${changeDue.toFixed(2)}`}
                                readOnly
                                className="h-auto p-2 text-right text-2xl font-bold"
                            />
                        </div>
                    </div>

                    <div className="mt-4 flex flex-1 flex-col">
                        <h3 className="mb-2 flex-none text-lg font-semibold">Applied Discounts</h3>

                        <ScrollArea className="h-27 w-full rounded-md border p-2">
                            {totalAppliedDiscount === 0 ? (
                                <p className="text-muted-foreground text-sm">No discounts applied yet.</p>
                            ) : (
                                <ul className="space-y-1">
                                    {manualDiscount > 0 && (
                                        <li className="flex items-center justify-between text-sm">
                                            <span>Manual Discount</span>
                                            <span className="flex items-center gap-1">
                                                -${manualDiscount.toFixed(2)}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-red-500 hover:text-red-700"
                                                    onClick={() => setManualDiscount(0)}
                                                >
                                                    <Trash2Icon className="h-3 w-3" />
                                                </Button>
                                            </span>
                                        </li>
                                    )}

                                    {appliedCouponVoucherDiscounts.map((d) => (
                                        <li key={d.id} className="flex items-center justify-between text-sm">
                                            <span>{d.code}</span>
                                            <span className="flex items-center gap-1">
                                                -${d.value.toFixed(2)}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-red-500 hover:text-red-700"
                                                    onClick={() => handleRemoveAppliedCouponVoucher(d.id)}
                                                >
                                                    <Trash2Icon className="h-3 w-3" />
                                                </Button>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </ScrollArea>
                    </div>
                </div>
            </div>

            <div className="flex w-full flex-none gap-2 border-t p-4">
                <Button className="flex-1" size="lg" onClick={handleCheckout}>
                    Checkout
                </Button>
                <Button variant="outline" className="flex-1" size="lg" onClick={onBack}>
                    Back
                </Button>
            </div>

            <CouponVoucherSelection
                isOpen={isCouponSelectionModalOpen}
                onClose={() => setIsCouponSelectionModalOpen(false)}
                onSelectCoupon={handleSelectCoupon}
                cartTotal={cartTotal}
            />
        </div>
    );
}
