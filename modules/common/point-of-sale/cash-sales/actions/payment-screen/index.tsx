import { useState, useMemo, useCallback, useEffect, SetStateAction, Dispatch } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';
import { ScrollArea } from '@/components/ui/scroll-area';
import { CalendarIcon, Trash2Icon } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { parse, isValid, format } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { CouponVoucherSelection } from './coupon-voucher-selection';
import { TenderDetails, useGetTenders, useGetTendersOffline } from '@/api-queries/point-of-sale/tenders';
import { DISCOUNT_TYPES, TENDER_TYPES } from '@/lib/constant';
import { PaymentSuccessType, SplitPaymentEntry } from '../..';
import moment from 'moment';
import { useAuthUser } from '@/stores/auth-user.store';
import { AppliedDiscountType, CashSaleCartItem } from '@/api-queries/point-of-sale/cash-sales';
import { LoyaltyPointRedemptionDetails } from '@/api-queries/loyalty';
import LoyaltyPointsRedemption from '@/modules/common/hoc/loyalty-points-redemption';
import { AppliedPromotionDetails, useAutoApplyPromotion, useValidatePromotion } from '@/api-queries/promotions';
import { EligiblePromotionsList } from '@/modules/common/hoc/eligible-promotions';
import { Separator } from '@/components/ui/separator';

interface PaymentScreenProps {
    cartTotal: number;
    screenHeight: string;
    onBack: () => void;
    onApplyPromotion: (appliedPromotion: AppliedPromotionDetails) => void;
    onPaymentSuccess: ({}: PaymentSuccessType) => void;
    isOnline: boolean;
    cartItems: CashSaleCartItem[];
    appliedPromotion: AppliedPromotionDetails | null;
    setAppliedPromotion: Dispatch<SetStateAction<AppliedPromotionDetails | null>>;
    appliedPromotionDiscount: number;
}

export default function PaymentScreen({
    cartTotal,
    onBack,
    onPaymentSuccess,
    screenHeight,
    isOnline,
    onApplyPromotion,
    cartItems,
    appliedPromotion,
    setAppliedPromotion,
    appliedPromotionDiscount,
}: PaymentScreenProps) {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const tenders = isOnline
        ? useGetTenders({ isParentNull: true, isDiscountParent: false })?.data?.data?.rows
        : useGetTendersOffline(isOnline)?.data?.data?.rows?.filter(
              (tender) => !tender?.parentTenderId && !tender?.isDiscountParent,
          );

    const discounts = isOnline
        ? useGetTenders({ isParentNull: true, isDiscountParent: true })?.data?.data?.rows
        : useGetTendersOffline(isOnline)?.data?.data?.rows?.filter(
              (tender) => !tender?.parentTenderId && tender?.isDiscountParent,
          );

    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<TenderDetails | null>(null);
    console.log("selected payment method", selectedPaymentMethod?.type);

    const [cashAmountTendered, setCashAmountTendered] = useState<string>('');
    const [bankAccountNumber, setBankAccountNumber] = useState<string>('');
    const [chequeReference, setReference] = useState<string>('');
    const [cardNumber, setCardNumber] = useState<string>('');
    const [cardExpiryDate, setExpiryDate] = useState<Date | undefined>(undefined);
    const [cardExpiryInput, setCardExpiryInput] = useState<string>('');

    const [isSplitPayment, setIsSplitPayment] = useState<boolean>(false);
    const [splitPayments, setSplitPayments] = useState<SplitPaymentEntry[]>([]);
    const [splitSelectedTenderId, setSplitSelectedTenderId] = useState<string>('');
    const [splitAmountInput, setSplitAmountInput] = useState<string>('');
    const [splitChangeDue, setSplitChangeDue] = useState<number>(0);

    function handleApplyPromotion(appliedPromo: AppliedPromotionDetails) {
        onApplyPromotion(appliedPromo);
    }

    const [manualDiscount, setManualDiscount] = useState<number>(0);
    const [appliedDiscounts, setAppliedDiscounts] = useState<AppliedDiscountType[]>([]);

    const [loyaltyPointRes, setLoyaltyPointRes] = useState<LoyaltyPointRedemptionDetails | null>(null);
    const [isLoyaltyRedemptionOpen, setIsLoyaltyRedemptionOpen] = useState(false);

    const totalAppliedDiscount = useMemo(() => {
        const loyaltyDiscountAmount = loyaltyPointRes?.redeemableValue || 0;
        const couponVoucherSum = appliedDiscounts.reduce((sum, d) => sum + d.value, 0);
        return manualDiscount + couponVoucherSum + loyaltyDiscountAmount + appliedPromotionDiscount;
    }, [
        manualDiscount,
        appliedDiscounts,
        loyaltyPointRes?.redeemableValue,
        appliedPromotion,
        appliedPromotionDiscount,
    ]);

    // Auto format DD/MM/YYYY while typing (no need to type slashes)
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

    //     // Parse when full 8 digits are entered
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
    let value = e.target.value.replace(/\D/g, ''); // Remove non-digits

    if (value.length > 8) value = value.slice(0, 8);

    let formatted = '';
    if (value.length > 0) {
        formatted = value.slice(0, 2);
        
        if (value.length >= 3) {
            formatted += '/' + value.slice(2, 4);
        }
        
        if (value.length >= 5) {
            formatted += '/' + value.slice(4, 8);
        }
    }

    setCardExpiryInput(formatted);

    if (value.length === 8) {
        const day = parseInt(value.slice(0, 2), 10);
        const month = parseInt(value.slice(2, 4), 10);
        const year = parseInt(value.slice(4, 8), 10);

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

    const isCardPayment = useMemo(() => {
        return selectedPaymentMethod?.type === TENDER_TYPES?.CREDIT_CARD || 
               selectedPaymentMethod?.type === TENDER_TYPES?.DEBIT_CARD;
    }, [selectedPaymentMethod]);

    const handleManualDiscountChange = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            let value = parseFloat(e.target.value);
            if (isNaN(value) || value < 0) {
                value = 0;
            }

            const currentCouponVoucherSum = appliedDiscounts.reduce((sum, d) => sum + d.value, 0);
            const potentialTotalDiscount = value + currentCouponVoucherSum;

            if (potentialTotalDiscount > cartTotal) {
                toast.error('Total discount cannot be greater than the cart total amount.');
                value = cartTotal - currentCouponVoucherSum;
                if (value < 0) value = 0;
            }
            setManualDiscount(value);
        },
        [cartTotal, appliedDiscounts],
    );

    const netAmountToPay = useMemo(() => {
        return Math.max(0, cartTotal - totalAppliedDiscount);
    }, [cartTotal, totalAppliedDiscount]);

    const totalSplitPaid = useMemo(() => {
        const rawTotal = splitPayments.reduce((sum, payment) => sum + payment.amount, 0);
        return Math.round(rawTotal * 100) / 100;
    }, [splitPayments]);

    const splitRemainingBalance = useMemo(() => {
        const rawRemaining = netAmountToPay - totalSplitPaid;
        return Math.max(0, Math.round(rawRemaining * 100) / 100);
    }, [netAmountToPay, totalSplitPaid]);

    const handleToggleSplitPayment = useCallback(() => {
        setIsSplitPayment((prev) => !prev);
        setSelectedPaymentMethod(null);
        setSplitPayments([]);
        setSplitChangeDue(0);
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

        const isAlreadyAdded = splitPayments.some((payment) => payment.tenderTypeId === tender.id);
        if (isAlreadyAdded) {
            toast.error(`${tender.description} has already been added. Each payment method can only be used once.`);
            return;
        }

        let amount = parseFloat(splitAmountInput);
        if (isNaN(amount) || amount <= 0) {
            toast.error('Please enter a valid amount.');
            return;
        }

        amount = Math.round(amount * 100) / 100;

        const isCashTender = tender.type === TENDER_TYPES?.CASH;

        if (!isCashTender && amount > splitRemainingBalance + 0.001) {
            toast.error(`Amount cannot exceed the remaining balance of ${currencySymbol} ${splitRemainingBalance.toFixed(2)}.`);
            return;
        }

        let changeFromThisEntry = 0;
        if (amount > splitRemainingBalance) {
            changeFromThisEntry = Math.round((amount - splitRemainingBalance) * 100) / 100;
            amount = splitRemainingBalance;
        }

        setSplitPayments((prev) => [
            ...prev,
            {
                tenderTypeId: tender.id,
                tenderType: tender.type,
                description: tender.description,
                amount,
                remarks: `${tender.description} payment`,
                changeGiven: changeFromThisEntry,
            },
        ]);

        if (changeFromThisEntry > 0) {
            setSplitChangeDue((prev) => Math.round((prev + changeFromThisEntry) * 100) / 100);
        }

        setSplitSelectedTenderId('');
        setSplitAmountInput('');
    }, [splitSelectedTenderId, splitAmountInput, splitRemainingBalance, tenders, currencySymbol, splitPayments]);

    const handleRemoveSplitPayment = useCallback((index: number) => {
        setSplitPayments((prev) => {
            const removed = prev[index];
            //@ts-ignore
            if (removed?.changeGiven) {
                //@ts-ignore
                setSplitChangeDue((c) => Math.max(0, Math.round((c - removed.changeGiven) * 100) / 100));
            }
            return prev.filter((_, i) => i !== index);
        });
    }, []);

    const [isCouponSelectionModalOpen, setIsCouponSelectionModalOpen] = useState(false);

    const handleSelectCoupon = useCallback(
        (item: TenderDetails) => {
            let value = 0;
            let { id, type, fixedDiscountType, fixedDiscountValue, description } = item;

            setAppliedDiscounts([]);

            if (fixedDiscountType === DISCOUNT_TYPES?.PERCENTAGE) {
                value = (parseFloat(fixedDiscountValue) / 100) * cartTotal;
            } else {
                value = parseFloat(fixedDiscountValue);
            }

            if (value < 0) value = 0;

            setAppliedDiscounts([{ id, type, description, value }]);
            setIsCouponSelectionModalOpen(false);

            toast.success(`${item.description} applied!`);
        },
        [cartTotal],
    );

    const { mutate: autoApplyPromotions, isPending: isApplyPromotionPending } = useAutoApplyPromotion();
    const { mutate: validatePromotion, isPending: isValidatePromotionPending } = useValidatePromotion();

    useEffect(() => {
        setAppliedDiscounts([]);
        setManualDiscount(0);

        if (isOnline) {
            autoApplyPromotions(
                {
                    items: cartItems?.map((item) => ({
                        companyStockDetailId: item?.id,
                        quantity: item.quantity,
                    })),
                    basketTotal: cartTotal,
                },
                {
                    onSuccess: (data) => {
                        const promotion = data?.data?.rows?.filter((promo) => promo.isAutoApplied)?.[0];

                        if (promotion) {
                            validatePromotion(
                                {
                                    items: cartItems?.map((item) => ({
                                        companyStockDetailId: item?.id,
                                        quantity: item.quantity,
                                    })),
                                    promotionId: promotion?.id,
                                },
                                {
                                    onSuccess: (data) => {
                                        onApplyPromotion(data.data);
                                        toast.success(`"${promotion?.promotionDescription}" applied successfully`);
                                    },
                                    onError: (error) => {
                                        // @ts-ignore
                                        toast.error(error?.response.data.message || 'Internal Server Error!');
                                    },
                                },
                            );
                        }
                    },
                    onError: (error) => {
                        // @ts-ignore
                        toast.error(error?.response.data.message || 'Internal Server Error!');
                    },
                },
            );
        }
    }, [cartTotal, isOnline]);

    const handleRemoveApplied = useCallback((idToRemove: string) => {
        setAppliedDiscounts((prev) => prev.filter((discount) => discount.id !== idToRemove));
        toast.info('Discount removed.');
    }, []);

    const changeDue = useMemo(() => {
        const cashPaid = parseFloat(cashAmountTendered);
        if (selectedPaymentMethod?.type === TENDER_TYPES?.CASH && !isNaN(cashPaid)) {
            const calculatedChange = cashPaid - netAmountToPay;
            return Math.max(0, calculatedChange);
        }
        return 0;
    }, [
        selectedPaymentMethod,
        cashAmountTendered,
        netAmountToPay,
        loyaltyPointRes?.redeemableValue,
        appliedPromotionDiscount,
    ]);

    // const handleCheckout = useCallback(() => {
    //     if (selectedPaymentMethod) {
    //         let paymentValid = true;
    //         console.log("card number",cardNumber,"Card expiry",cardExpiryDate)
    //         if (selectedPaymentMethod?.type === TENDER_TYPES?.CASH) {
    //             const cashPaid = parseFloat(cashAmountTendered);
    //             if (isNaN(cashPaid) || cashPaid < netAmountToPay) {
    //                 toast.error(
    //                     `Remaining amount of ${currencySymbol} ${(netAmountToPay - (isNaN(cashPaid) ? 0 : cashPaid)).toFixed(2)} is still due.`,
    //                 );
    //                 paymentValid = false;
    //             }
    //         } else if (selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE) {
    //             if (!bankAccountNumber || !chequeReference) {
    //                 toast.error('Please enter Bank Account Number and chequeReference for Cheque payment.');
    //                 paymentValid = false;
    //             }
    //         } else if (isCardPayment) {
    //             if (!cardNumber || !cardExpiryDate) {
    //                 toast.error(`Please enter Card Number and Expiry Date for ${selectedPaymentMethod.description || 'Card'} payment.`);
    //                 paymentValid = false;
    //             }
    //         } else {
    //             toast.error('Please select a payment method.');
    //             paymentValid = false;
    //         }

    //         if (!paymentValid) return;

    //         onPaymentSuccess({
    //             netAmountToPay,
    //             selectedPaymentMethod,
    //             bankAccountNumber,
    //             chequeReference,
    //             cardNumber,
    //             cardExpiryDate: moment(cardExpiryDate).format('DD/MM/YYYY'),
    //             changeDue,
    //             manualDiscount,
    //             appliedDiscount: appliedDiscounts?.[0],
    //             ...(loyaltyPointRes ? { loyaltyPointRes } : {}),
    //         });
    //     }
    // }, [
    //     selectedPaymentMethod,
    //     cashAmountTendered,
    //     bankAccountNumber,
    //     chequeReference,
    //     cardNumber,
    //     cardExpiryDate,
    //     netAmountToPay,
    //     onPaymentSuccess,
    //     loyaltyPointRes?.redeemableValue,
    //     isCardPayment,
    // ]);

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

        const changeDueForSplit = splitChangeDue;

        onPaymentSuccess({
            netAmountToPay,
            selectedPaymentMethod: {
                id: splitPayments[0].tenderTypeId,
                type: splitPayments[0].tenderType,
                description: splitPayments[0].description,
            } as TenderDetails,
            bankAccountNumber: bankAccountNumber?.trim() || '',
            chequeReference: chequeReference?.trim() || '',
            cardNumber: cardNumber?.trim() || '',
            cardExpiryDate: '',
            changeDue: changeDueForSplit,
            manualDiscount,
            appliedDiscount: appliedDiscounts?.[0] || null,
            ...(loyaltyPointRes ? { loyaltyPointRes } : {}),
            isSplitPayment: true,
            payments: splitPayments,
        });
        return;
    }

    if (!selectedPaymentMethod) {
        toast.error('Please select a payment method.');
        return;
    }

    let paymentValid = true;

    if (selectedPaymentMethod.type === TENDER_TYPES.CASH) {
        const cashPaid = parseFloat(cashAmountTendered || '0');
        if (isNaN(cashPaid) || cashPaid < netAmountToPay) {
            toast.error(`Remaining amount of ${currencySymbol} ${(netAmountToPay - cashPaid).toFixed(2)} is still due.`);
            paymentValid = false;
        }
    } 
    else if (selectedPaymentMethod.type === TENDER_TYPES.CHEQUE) {
        if (!bankAccountNumber?.trim() || !chequeReference?.trim()) {
            toast.error('Please enter Bank Account Number and Reference for Cheque payment.');
            paymentValid = false;
        }
    } 
    else if (isCardPayment) {
        if (!cardNumber?.trim()) {
            toast.error('Please enter Card Number');
            paymentValid = false;
        }
        if (!cardExpiryDate) {
            toast.error('Please enter Card Expiry Date');
            paymentValid = false;
        }
    }

    if (!paymentValid) return;

    // ✅ Safe formatting
    const formattedExpiryDate = cardExpiryDate 
        ? moment(cardExpiryDate).format('DD/MM/YYYY') 
        : null;

    console.log("✅ Final Payload before sending:", {
        cardNumber,
        cardExpiryDate: formattedExpiryDate,
        selectedPaymentMethod: selectedPaymentMethod.type
    });

    onPaymentSuccess({
        netAmountToPay,
        selectedPaymentMethod,
        bankAccountNumber: bankAccountNumber?.trim() || '',
        chequeReference: chequeReference?.trim() || '',
        cardNumber: cardNumber?.trim() || '',
        cardExpiryDate: formattedExpiryDate ||'' ,
        changeDue,
        manualDiscount,
        appliedDiscount: appliedDiscounts?.[0] || null,
        ...(loyaltyPointRes ? { loyaltyPointRes } : {}),
    });
}, [
    selectedPaymentMethod,
    cashAmountTendered,
    bankAccountNumber,
    chequeReference,
    cardNumber,
    cardExpiryDate,
    netAmountToPay,
    changeDue,
    manualDiscount,
    appliedDiscounts,
    loyaltyPointRes,
    isCardPayment,
    currencySymbol,
    onPaymentSuccess,
    isSplitPayment,
    splitPayments,
    splitRemainingBalance,
    totalSplitPaid,
    splitChangeDue,
]);

    return (
        <div className={`flex ${screenHeight} w-full flex-col rounded-lg bg-white shadow-md`}>
            <div className="flex h-[calc(100%-73px)] min-h-0 flex-1">
                <div className="flex w-1/2 min-h-0 flex-col overflow-y-auto border-r p-4 pb-0">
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
                                        .filter((t) => !splitPayments.some((payment) => payment.tenderTypeId === t.id))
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

                            <div className="mb-2 flex items-center justify-between text-sm font-medium">
                                <span>Total Paid:</span>
                                <span>{currencySymbol} {totalSplitPaid.toFixed(2)}</span>
                            </div>

                            <div className="mb-2 flex items-center justify-between text-sm font-medium">
                                <span>Remaining Balance:</span>
                                <span>{currencySymbol} {splitRemainingBalance.toFixed(2)}</span>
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
                                        <Label htmlFor="cashAmount" className="sr-only">Cash Amount</Label>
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
                                        <Label htmlFor="cardNumber" className="sr-only">Card Number</Label>
                                        <Input
                                            id="cardNumber"
                                            placeholder="Card Number"
                                            value={cardNumber}
                                            onChange={(e) => setCardNumber(e.target.value)}
                                            className="h-8 text-base"
                                        />

                                        <Label htmlFor="cardExpiryDate" className="sr-only">Expiry Date</Label>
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
                                                    <Button variant="outline" size="icon" className="h-8 w-8">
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
                                                        disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                                                    />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </>
                                )}

                                {selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE && (
                                    <>
                                        <Label htmlFor="bankAccountNumber" className="sr-only">Bank Account Number</Label>
                                        <Input
                                            id="bankAccountNumber"
                                            placeholder="Bank Account Number"
                                            value={bankAccountNumber}
                                            onChange={(e) => setBankAccountNumber(e.target.value)}
                                            className="h-8 text-base"
                                        />
                                        <Label htmlFor="chequeReference" className="sr-only">Reference</Label>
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

                    <div className="pt-2">
                        {isOnline && netAmountToPay !== 0 && (
                            <div className="flex w-full flex-wrap items-center justify-end gap-2">
                                <Button type="button" variant="link" className="!m-0 !h-max !p-0 text-xs" onClick={() => setIsCouponSelectionModalOpen(true)}>
                                    Select Coupon / Voucher
                                </Button>
                                <Separator orientation="vertical" className="!h-4 bg-blue-500" />
                                <Button type="button" variant="link" className="!m-0 !h-max !p-0 text-xs" onClick={() => setIsLoyaltyRedemptionOpen(true)}>
                                    Redeem Loyalty Points?
                                </Button>
                            </div>
                        )}
                    </div>

                    {isOnline && (
                        <>
                            <Separator className="my-2" />
                            <div className="flex min-h-[200px] flex-1 flex-col">
                                {netAmountToPay !== 0 && cartItems?.length !== 0 && (
                                    <EligiblePromotionsList
                                        onApplyPromotion={handleApplyPromotion}
                                        cartItems={cartItems?.map((item) => ({
                                            companyStockDetailId: item.id,
                                            quantity: item.quantity,
                                        }))}
                                        basketTotal={cartTotal}
                                        appliedPromotionId={appliedPromotion?.promotion?.id || ''}
                                        removePromotion={() => setAppliedPromotion(null)}
                                        isParentLoading={isValidatePromotionPending || isApplyPromotionPending}
                                    />
                                )}
                            </div>
                        </>
                    )}
                </div>

                <div className="flex w-1/2 min-h-0 flex-col overflow-y-auto p-4">
                    <div className="grid flex-none gap-2">
                        <div className="space-y-1">
                            <Label htmlFor="amountToPay" className="text-lg font-medium">Amount to Pay</Label>
                            <Input
                                id="amountToPay"
                                value={`${currencySymbol} ${netAmountToPay.toFixed(2)}`}
                                readOnly
                                className="h-auto p-2 text-right text-2xl font-bold"
                            />
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="changeDue" className="text-lg font-medium">Change Due</Label>
                            <Input
                                id="changeDue"
                                value={`${currencySymbol} ${(isSplitPayment ? splitChangeDue : changeDue).toFixed(2)}`}
                                readOnly
                                className="h-auto p-2 text-right text-2xl font-bold"
                            />
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="manualDiscountInput" className="text-lg font-medium">Add Discount</Label>
                            <Input
                                id="manualDiscountInput"
                                type="number"
                                placeholder="Enter discount amount"
                                value={manualDiscount === 0 ? '' : manualDiscount}
                                onChange={handleManualDiscountChange}
                                className="h-auto p-2 text-right text-2xl font-bold placeholder:font-normal"
                                min="0"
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
                                        <li className="flex items-center justify-between text-xs">
                                            <span className="max-w-[65%] font-semibold whitespace-normal">
                                                Manual Discount
                                            </span>
                                            <span className="flex items-center gap-1">
                                                -{currencySymbol} {manualDiscount.toFixed(2)}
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

                                    {appliedDiscounts.map((d) => (
                                        <li key={d.id} className="flex items-center justify-between text-xs">
                                            <span className="max-w-[65%] font-semibold whitespace-normal">
                                                {d.description}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                -{currencySymbol} {d.value.toFixed(2)}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-red-500 hover:text-red-700"
                                                    onClick={() => handleRemoveApplied(d.id)}
                                                >
                                                    <Trash2Icon className="h-3 w-3" />
                                                </Button>
                                            </span>
                                        </li>
                                    ))}

                                    {appliedPromotion && appliedPromotionDiscount > 0 && (
                                        <li className="flex items-center justify-between text-xs">
                                            <span className="max-w-[65%] font-semibold whitespace-normal">
                                                {appliedPromotion?.promotion?.promotionDescription} (
                                                {appliedPromotion?.promotion?.promotionBatchCode})
                                            </span>
                                            <span className="flex items-center gap-1">
                                                -{currencySymbol} {(+appliedPromotionDiscount).toFixed(2)}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-red-500 hover:text-red-700"
                                                    onClick={() => setAppliedPromotion(null)}
                                                >
                                                    <Trash2Icon className="h-3 w-3" />
                                                </Button>
                                            </span>
                                        </li>
                                    )}

                                    {loyaltyPointRes?.redeemableValue && (
                                        <li className="flex items-center justify-between text-sm">
                                            <span className="max-w-[65%] font-semibold whitespace-normal">
                                                {loyaltyPointRes?.redeemPointsApplied} point
                                                {loyaltyPointRes?.redeemPointsApplied <= 1 ? '' : 's'} redeemed
                                            </span>
                                            <span className="flex items-center gap-1">
                                                -{currencySymbol} {loyaltyPointRes?.redeemableValue.toFixed(2)}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-red-500 hover:text-red-700"
                                                    onClick={() => setLoyaltyPointRes(null)}
                                                >
                                                    <Trash2Icon className="h-3 w-3" />
                                                </Button>
                                            </span>
                                        </li>
                                    )}
                                </ul>
                            )}
                        </ScrollArea>
                    </div>
                </div>
            </div>

            <div className="flex h-[73px] w-full flex-none gap-2 border-t p-4">
                <Button className="flex-1" size="lg" onClick={handleCheckout}>
                    Checkout
                </Button>
                <Button variant="outline" className="flex-1" size="lg" onClick={onBack}>
                    Back
                </Button>
            </div>

            {discounts && isCouponSelectionModalOpen && (
                <CouponVoucherSelection
                    isOpen={isCouponSelectionModalOpen}
                    onClose={() => setIsCouponSelectionModalOpen(false)}
                    onSelectCoupon={handleSelectCoupon}
                    discounts={discounts}
                    isOnline={isOnline}
                />
            )}

            {isLoyaltyRedemptionOpen && netAmountToPay !== 0 && (
                <LoyaltyPointsRedemption
                    open={isLoyaltyRedemptionOpen}
                    onClose={() => setIsLoyaltyRedemptionOpen(false)}
                    totalAmount={netAmountToPay}
                    onApply={(val) => setLoyaltyPointRes(val)}
                    saleType="CASH_SALE"
                />
            )}
        </div>
    );
}