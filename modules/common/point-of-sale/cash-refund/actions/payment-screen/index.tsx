import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { CalendarIcon, Trash2Icon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { parse, isValid, format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { TenderDetails, useGetTenders, useGetTendersOffline } from '@/api-queries/point-of-sale/tenders';
import { TENDER_TYPES } from '@/lib/constant';
import { PaymentSuccessType } from '../..';
import moment from 'moment';
import { useAuthUser } from '@/stores/auth-user.store';
import { Textarea } from '@/components/ui/textarea';

export interface SplitPaymentEntry {
    tenderTypeId: string;
    tenderType: string;
    description: string;
    amount: number;
    remarks: string;
    tenderedAmount?: number;
    changeGiven?: number;
}

interface PaymentScreenProps {
    cartTotal: number;
    screenHeight: string;
    onBack: () => void;
    onPaymentSuccess: ({}: PaymentSuccessType) => void;
    isOnline: boolean;
}

export default function PaymentScreen({
    cartTotal,
    onBack,
    onPaymentSuccess,
    screenHeight,
    isOnline,
}: PaymentScreenProps) {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const tenders = isOnline
        ? useGetTenders({ isParentNull: true, isDiscountParent: false })?.data?.data?.rows
        : useGetTendersOffline(isOnline)?.data?.data?.rows?.filter(
              (tender) => !tender?.parentTenderId && !tender?.isDiscountParent,
          );

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<TenderDetails | null>(null);
    const [cashAmountTendered, setCashAmountTendered] = useState<string>('');
    const [bankAccountNumber, setBankAccountNumber] = useState<string>('');
    const [chequeReference, setReference] = useState<string>('');
    const [cardNumber, setCardNumber] = useState<string>('');
    const [cardExpiryDate, setExpiryDate] = useState<Date | undefined>(undefined);
    const [cardExpiryInput, setCardExpiryInput] = useState<string>('');
    const [refundReason, setRefundReason] = useState<string>('');
    const [refundReasonError, setRefundReasonError] = useState(false);

    // ----- Split Payment -----
    const [isSplitPayment, setIsSplitPayment] = useState<boolean>(false);
    const [splitPayments, setSplitPayments] = useState<SplitPaymentEntry[]>([]);
    const [splitSelectedTenderId, setSplitSelectedTenderId] = useState<string>('');
    const [splitAmountInput, setSplitAmountInput] = useState<string>('');

    const isCardPayment = useMemo(() => {
        return selectedPaymentMethod?.type === TENDER_TYPES?.CREDIT_CARD || 
               selectedPaymentMethod?.type === TENDER_TYPES?.DEBIT_CARD;
    }, [selectedPaymentMethod]);

    // Net Amount To Pay
    const netAmountToPay = useMemo(() => {
        return Math.max(0, cartTotal);
    }, [cartTotal]);

    const totalSplitPaid = useMemo(() => {
        const rawTotal = splitPayments.reduce((sum, payment) => sum + payment.amount, 0);
        return Math.round(rawTotal * 100) / 100;
    }, [splitPayments]);

    const splitRemainingBalance = useMemo(() => {
        const rawRemaining = netAmountToPay - totalSplitPaid;
        return Math.max(0, Math.round(rawRemaining * 100) / 100);
    }, [netAmountToPay, totalSplitPaid]);

    // Total change due accumulated from any CASH tenders added to the split payment
    // (e.g. remaining balance is 287.50 but the customer hands over 1000 cash tendered ->
    // 287.50 is applied to the sale, 712.50 is recorded here as change due).
    const splitTotalChangeDue = useMemo(() => {
        const rawChange = splitPayments.reduce((sum, payment) => sum + (payment.changeGiven || 0), 0);
        return Math.round(rawChange * 100) / 100;
    }, [splitPayments]);

    const splitSelectedTender = useMemo(() => {
        return tenders?.find((t) => t.id === splitSelectedTenderId) || null;
    }, [tenders, splitSelectedTenderId]);

    // Live preview of change due for the amount currently being typed into the split
    // amount field, before it's actually added to the split payments list.
    const splitLiveChangeDue = useMemo(() => {
        if (!splitSelectedTender || splitSelectedTender.type !== TENDER_TYPES?.CASH) return 0;
        const amt = parseFloat(splitAmountInput);
        if (isNaN(amt)) return 0;
        const change = amt - splitRemainingBalance;
        return change > 0 ? Math.round(change * 100) / 100 : 0;
    }, [splitSelectedTender, splitAmountInput, splitRemainingBalance]);

    const changeDue = useMemo(() => {
        const cashPaid = parseFloat(cashAmountTendered);
        if (selectedPaymentMethod?.type === TENDER_TYPES?.CASH && !isNaN(cashPaid)) {
            const calculatedChange = cashPaid - netAmountToPay;
            return Math.max(0, calculatedChange);
        }
        return 0;
    }, [selectedPaymentMethod, cashAmountTendered, netAmountToPay]);

    const handleToggleSplitPayment = useCallback(() => {
        setIsSplitPayment((prev) => !prev);
        setSelectedPaymentMethod(null);
        setSplitPayments([]);
        setSplitSelectedTenderId('');
        setSplitAmountInput('');
        setCashAmountTendered('');
        setBankAccountNumber('');
        setReference('');
        setCardNumber('');
        setExpiryDate(undefined);
        setCardExpiryInput('');
    }, []);

    const handleAddSplitPayment = useCallback(() => {
        if (!splitSelectedTenderId) {
            toast.error('Please select a payment method to add.');
            return;
        }

        const tender = tenders?.find((t) => t.id === splitSelectedTenderId);
        if (!tender) {
            toast.error('Please select a valid payment method.');
            return;
        }

        const isAlreadyAdded = splitPayments.some((payment) => payment.tenderTypeId === splitSelectedTenderId);

        if (isAlreadyAdded) {
            toast.error(`${tender?.description || 'This tender type'} has already been added. Each payment method can only be used once.`);
            return;
        }

        let amount = parseFloat(splitAmountInput);
        if (isNaN(amount) || amount <= 0) {
            toast.error('Please enter a valid amount.');
            return;
        }

        amount = Math.round(amount * 100) / 100;

        const isCashTender = tender?.type === TENDER_TYPES?.CASH;

        let appliedAmount = amount;
        let changeForThisEntry = 0;

        if (isCashTender) {
            // Cash tenders are allowed to exceed the remaining balance - only the
            // amount actually owed is applied to the sale, the rest is change due back
            // to the customer.
            if (amount > splitRemainingBalance) {
                appliedAmount = splitRemainingBalance;
                changeForThisEntry = Math.round((amount - splitRemainingBalance) * 100) / 100;
            }
        } else {
            if (amount > splitRemainingBalance + 0.001) {
                toast.error(`Amount cannot exceed the remaining balance of ${currencySymbol} ${splitRemainingBalance.toFixed(2)}.`);
                return;
            }

            if (amount > splitRemainingBalance) {
                appliedAmount = splitRemainingBalance;
            }
        }

        if (appliedAmount <= 0) {
            toast.error('The remaining balance is already fully paid.');
            return;
        }

        setSplitPayments((prev) => [
            ...prev,
            {
                tenderTypeId: tender.id,
                tenderType: tender.type,
                description: tender.description,
                amount: appliedAmount,
                tenderedAmount: amount,
                changeGiven: changeForThisEntry,
                remarks: `${tender.description} payment`,
            },
        ]);

        setSplitSelectedTenderId('');
        setSplitAmountInput('');
    }, [splitSelectedTenderId, splitAmountInput, splitRemainingBalance, tenders, currencySymbol, splitPayments]);

    const handleRemoveSplitPayment = useCallback((index: number) => {
        setSplitPayments((prev) => prev.filter((_, i) => i !== index));
    }, []);

    // const handleExpiryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    //     let value = e.target.value.replace(/\D/g, ''); // Remove non-digits

    //     if (value.length > 8) value = value.slice(0, 8);

    //     let formatted = value;
    //     if (value.length >= 2) {
    //         formatted = value.slice(0, 2) + '/' + value.slice(2);
    //     }
    //     if (value.length >= 4) {
    //         formatted = value.slice(0, 2) + '/' + value.slice(2, 4) + '/' + value.slice(4);
    //     }

    //     setCardExpiryInput(formatted);

    //     // Parse when full date is entered
    //     if (value.length === 8) {
    //         const day = parseInt(value.slice(0, 2), 10);
    //         const month = parseInt(value.slice(2, 4), 10);
    //         const year = parseInt(value.slice(4, 8), 10);

    //         const parsedDate = new Date(year, month - 1, day);

    //         if (isValid(parsedDate) && parsedDate.getFullYear() === year) {
    //             setExpiryDate(parsedDate);
    //         }
    //     } else {
    //         setExpiryDate(undefined);
    //     }
    // };
    const handleExpiryInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let input = e.target.value;

    // Remove all non-digits
    let digits = input.replace(/\D/g, '');

    // Limit to 8 digits (DDMMYYYY)
    if (digits.length > 8) {
        digits = digits.slice(0, 8);
    }

    let formatted = '';

    // Build formatted string intelligently
    if (digits.length > 0) {
        formatted = digits.slice(0, 2);
    }
    if (digits.length > 2) {
        formatted += '/' + digits.slice(2, 4);
    }
    if (digits.length > 4) {
        formatted += '/' + digits.slice(4, 8);
    }

    setCardExpiryInput(formatted);

    // Only set the actual Date when we have a full valid date
    if (digits.length === 8) {
        const day = parseInt(digits.slice(0, 2), 10);
        const month = parseInt(digits.slice(2, 4), 10);
        const year = parseInt(digits.slice(4, 8), 10);

        const parsedDate = new Date(year, month - 1, day);

        if (isValid(parsedDate) && parsedDate.getFullYear() === year) {
            setExpiryDate(parsedDate);
        } else {
            setExpiryDate(undefined);
        }
    } else {
        setExpiryDate(undefined);
    }
};

    const handleCheckout = useCallback(() => {
        if (isSplitPayment) {
            if (splitPayments.length === 0) {
                toast.error('Please add at least one payment method for split payment.');
                return;
            }

            if (splitRemainingBalance > 0) {
                toast.error(`Remaining amount of ${currencySymbol} ${splitRemainingBalance.toFixed(2)} is still due.`);
                return;
            }

            if (!refundReason) {
                setRefundReasonError(true);
                toast.error('Reason is mandatory.');
                return;
            }

            const changeDueForSplit = splitTotalChangeDue;

            onPaymentSuccess({
                netAmountToPay,
                selectedPaymentMethod: {
                    id: splitPayments[0].tenderTypeId,
                    type: splitPayments[0].tenderType,
                    description: splitPayments[0].description,
                } as TenderDetails,
                bankAccountNumber,
                chequeReference,
                cardNumber,
                cardExpiryDate: '',
                changeDue: changeDueForSplit,
                refundReason,
                isSplitPayment: true,
                payments: splitPayments,
            });
            return;
        }

        if (selectedPaymentMethod) {
            let paymentValid = true;

            if (selectedPaymentMethod?.type === TENDER_TYPES?.CASH) {
                const cashPaid = parseFloat(cashAmountTendered);
                if (isNaN(cashPaid) || cashPaid < netAmountToPay) {
                    toast.error(
                        `Remaining amount of ${currencySymbol} ${(netAmountToPay - (isNaN(cashPaid) ? 0 : cashPaid)).toFixed(2)} is still due.`,
                    );
                    paymentValid = false;
                }
            } else if (selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE) {
                if (!bankAccountNumber || !chequeReference) {
                    toast.error('Please enter Bank Account Number and chequeReference for Cheque payment.');
                    paymentValid = false;
                }
            } else if (isCardPayment) {
                if (!cardNumber || !cardExpiryDate) {
                    toast.error(`Please enter Card Number and Expiry Date for ${selectedPaymentMethod.description || 'Card'} payment.`);
                    paymentValid = false;
                }
            } else {
                toast.error('Please select a payment method.');
                paymentValid = false;
            }

            if (!paymentValid) return;

            if (!refundReason) {
                setRefundReasonError(true);
                toast.error('Reason is mandatory.');
                return;
            }

            onPaymentSuccess({
                netAmountToPay,
                selectedPaymentMethod,
                bankAccountNumber,
                chequeReference,
                cardNumber,
                cardExpiryDate: moment(cardExpiryDate).format('DD/MM/YYYY'),
                changeDue,
                refundReason,
            });
        }
    }, [
        selectedPaymentMethod,
        cashAmountTendered,
        bankAccountNumber,
        chequeReference,
        cardNumber,
        cardExpiryDate,
        netAmountToPay,
        refundReason,
        onPaymentSuccess,
        isCardPayment,
        changeDue,
        currencySymbol,
        isSplitPayment,
        splitPayments,
        splitRemainingBalance,
        totalSplitPaid,
        splitTotalChangeDue,
    ]);

    return (
        <div className={`flex ${screenHeight} w-full flex-col rounded-lg bg-white shadow-md`}>
            <div className="flex min-h-0 flex-1">
                <div className="w-1/2 min-h-0 overflow-y-auto border-r p-4">
                    <div className="flex items-center justify-end pb-2">
                        <Button
                            type="button"
                            variant={isSplitPayment ? 'default' : 'outline'}
                            onClick={handleToggleSplitPayment}
                        >
                            {isSplitPayment ? 'Cancel Split Payment' : 'Split Payment'}
                        </Button>
                    </div>

                    {isSplitPayment ? (
                        <div className="border-b pb-4">
                            <h2 className="text-xl font-semibold">Split Payment</h2>

                            <div className="my-4 flex items-center gap-2">
                                <Label htmlFor="splitTenderSelect" className="w-32">Payment Method</Label>
                                <select
                                    id="splitTenderSelect"
                                    value={splitSelectedTenderId}
                                    onChange={(e) => setSplitSelectedTenderId(e.target.value)}
                                    className="h-10 flex-1 rounded-md border px-2 text-sm"
                                >
                                    <option value="">Select payment method</option>
                                    {tenders
                                        ?.filter((t) => t.status === 'ACTIVE')
                                        .filter(
                                            (t) =>
                                                t.id === splitSelectedTenderId ||
                                                !splitPayments.some((p) => p.tenderTypeId === t.id),
                                        )
                                        .map((tender) => (
                                            <option key={tender.id} value={tender.id}>
                                                {tender.description}
                                            </option>
                                        ))}
                                </select>
                            </div>

                            <div className="mb-4 flex items-center gap-2">
                                <Label htmlFor="splitAmountInput" className="w-32">Amount</Label>
                                <Input
                                    id="splitAmountInput"
                                    type="number"
                                    placeholder="Enter amount"
                                    value={splitAmountInput}
                                    onChange={(e) => setSplitAmountInput(e.target.value)}
                                    className="h-10 flex-1"
                                />
                                <Button type="button" onClick={handleAddSplitPayment}>
                                    Add
                                </Button>
                            </div>

                            {splitSelectedTender?.type === TENDER_TYPES?.CASH && splitLiveChangeDue > 0 ? (
                                <div className="mb-2 flex items-center justify-between text-sm font-medium text-green-600">
                                    <span>Change Due (this payment):</span>
                                    <span>{currencySymbol} {splitLiveChangeDue.toFixed(2)}</span>
                                </div>
                            ) : null}

                            <div className="mb-2 flex items-center justify-between text-sm font-medium">
                                <span>Total Paid:</span>
                                <span>{currencySymbol} {totalSplitPaid.toFixed(2)}</span>
                            </div>

                            <div className="mb-2 flex items-center justify-between text-sm font-medium">
                                <span>Remaining Balance:</span>
                                <span>{currencySymbol} {splitRemainingBalance.toFixed(2)}</span>
                            </div>

                            <div className="mb-2 flex items-center justify-between text-sm font-medium">
                                <span>Change Due:</span>
                                <span>{currencySymbol} {splitTotalChangeDue.toFixed(2)}</span>
                            </div>

                            <ScrollArea className="h-32 w-full rounded-md border p-2">
                                {splitPayments.length === 0 ? (
                                    <p className="text-muted-foreground text-sm">No payments added yet.</p>
                                ) : (
                                    <ul className="space-y-1">
                                        {splitPayments.map((payment, index) => (
                                            <li key={`${payment.tenderTypeId}-${index}`} className="flex items-center justify-between text-xs">
                                                <span className="max-w-[65%] font-semibold whitespace-normal">
                                                    {payment.description}
                                                    {payment.changeGiven ? (
                                                        <span className="block font-normal text-green-600">
                                                            Tendered {currencySymbol} {(payment.tenderedAmount ?? payment.amount).toFixed(2)} · Change {currencySymbol} {payment.changeGiven.toFixed(2)}
                                                        </span>
                                                    ) : null}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    {currencySymbol} {payment.amount.toFixed(2)}
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-6 w-6 text-red-500 hover:text-red-700"
                                                        onClick={() => handleRemoveSplitPayment(index)}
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
                    ) : !selectedPaymentMethod ? (
                        <div className="border-b">
                            <h2 className="text-xl font-semibold">Select Payment Method</h2>
                            <RadioGroup
                                value={selectedPaymentMethod || ''}
                                onValueChange={(value) => {
                                    const tender = tenders?.find((t) => t.id === value) || null;
                                    setSelectedPaymentMethod(tender);
                                }}
                                className="grid gap-4 py-4"
                            >
                                {tenders
                                    ?.filter((t) => t.status === 'ACTIVE')
                                    .map((tender) => (
                                        <div key={tender.id} className="flex items-center space-x-2">
                                            <RadioGroupItem value={tender.id} id={tender.id} />
                                            <Label htmlFor={tender.id}>{tender.description}</Label>
                                        </div>
                                    ))}
                            </RadioGroup>
                        </div>
                    ) : (
                        <>
                            <h2 className="mb-4 text-xl font-semibold">
                                {selectedPaymentMethod?.type === TENDER_TYPES?.CASH && 'Cash Payment'}
                                {selectedPaymentMethod?.type === TENDER_TYPES?.CREDIT_CARD && 'Card Payment'}
                                {selectedPaymentMethod?.type === TENDER_TYPES?.DEBIT_CARD && 'Debit Card Payment'}
                                {selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE && 'Cheque Payment'}
                            </h2>
                            <div className="grid gap-2">
                                {selectedPaymentMethod?.type === TENDER_TYPES?.CASH && (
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

                                {isCardPayment && (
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
                                        <Label htmlFor="cardExpiryDate" className="sr-only">
                                            Expiry Date
                                        </Label>

                                        <div className="flex gap-2">
                                            <Input
                                                id="cardExpiryDate"
                                                placeholder="DD/MM/YYYY"
                                                value={cardExpiryInput}
                                                onChange={handleExpiryInputChange}
                                                maxLength={10}
                                                className="h-8 text-base"
                                            />

                                            <Popover>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant={'outline'}
                                                        className={cn(
                                                            'h-8 w-10 justify-start text-left text-base font-normal',
                                                            !cardExpiryDate && 'text-muted-foreground',
                                                        )}
                                                    >
                                                        <CalendarIcon className="h-4 w-4" />
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0">
                                                    <Calendar
                                                        mode="single"
                                                        selected={cardExpiryDate}
                                                        onSelect={(date) => {
                                                            setExpiryDate(date);
                                                            if (date) {
                                                                setCardExpiryInput(format(date, 'dd/MM/yyyy'));
                                                            }
                                                        }}
                                                        disabled={(date) =>
                                                            date < new Date(new Date().setHours(0, 0, 0, 0))
                                                        }
                                                    />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </>
                                )}

                                {selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE && (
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
                                        <Label htmlFor="chequeReference" className="sr-only">
                                            Reference
                                        </Label>
                                        <Input
                                            id="chequeReference"
                                            placeholder="chequeReference"
                                            value={chequeReference}
                                            onChange={(e) => setReference(e.target.value)}
                                            className="h-8 text-base"
                                        />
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
                        <h3 className={`mb-2 text-lg font-semibold ${refundReasonError ? 'text-red-500' : ''}`}>
                            Return Reason *
                        </h3>

                        <div className="mb-2">
                            <Textarea
                                rows={5}
                                placeholder="Enter the reason for returning the good..."
                                className="h-32"
                                value={refundReason}
                                onChange={(e) => {
                                    setRefundReason(e.target.value);
                                    setRefundReasonError(false);
                                }}
                            />

                            {refundReasonError ? (
                                <div className="text-xs text-red-500">* Reason is required</div>
                            ) : null}
                        </div>
                    </div>
                </div>

                <div className="flex w-1/2 min-h-0 flex-col overflow-y-auto p-4">
                    <div className="grid flex-none gap-2">
                        <div className="space-y-1">
                            <Label htmlFor="amountToPay" className="text-lg font-medium">
                                Amount to Pay
                            </Label>
                            <Input
                                id="amountToPay"
                                value={`${currencySymbol} ${netAmountToPay.toFixed(2)}`}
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
                                value={`${currencySymbol} ${(isSplitPayment ? splitTotalChangeDue : changeDue).toFixed(2)}`}
                                readOnly
                                className="h-auto p-2 text-right text-2xl font-bold"
                            />
                        </div>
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
        </div>
    );
}