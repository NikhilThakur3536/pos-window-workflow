import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { MinusIcon, PackagePlus, PlusIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { DebtorSelection } from './debtor-selection';
import VoidSale from './actions/void-sale';
import CustomerInfo from './actions/customer-info';
import SuspendSale from './actions/suspend-sale';
import CreditCharge from './actions/credit-charge';
import PaymentScreen from './actions/payment-screen';
import { RepSelection } from '../../hoc/rep-selection';
import SuspendedCashSales from './suspended';
import { CompanyStockDetailsListResponse, StockDetails } from '@/api-queries/company/stock-details';
import { CompanyCreditor } from '@/types';
import { CartItemPricingType } from '@/api-queries/point-of-sale';
import { TenderDetails } from '@/api-queries/point-of-sale/tenders';
import {
    CashSaleCreateSchema,
    useCreateCashSales,
    AppliedDiscountType,
    CashSaleCartItem,
    CashSaleInvoiceType,
    CashSaleCustomerSchema,
    GetCashSaleResponse,
    CashSalesDetails,
} from '@/api-queries/point-of-sale/cash-sales';
import CashSaleInvoiceDialog from './invoice/invoice-dialog';
import { TENDER_TYPES } from '@/lib/constant';
import moment from 'moment-timezone';
import { useAuthUser } from '@/stores/auth-user.store';
import { useCreateVoidedSales, VoidSaleCreateSchema } from '@/api-queries/point-of-sale/void-cash-sales';
import { ProductSearchSelection } from '../../hoc/product-search-selection';
import {
    SuspendedSaleCreateSchema,
    SuspendedSaleCustomerSchema,
    SuspendedSalesDetails,
    useCreateSuspendedSale,
} from '@/api-queries/point-of-sale/suspended-sales';
import { SalesRepresentativeDetails } from '@/api-queries/sales-representatives';
import { useNetworkStore } from '@/stores/network.store';
import { generateUUIDForData, getIDBKey } from '@/utils/helpers';
import { getDBData, setDBData } from '@/offline/db';
import { apiUrls } from '@/api-queries';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { useQueryClient } from '@tanstack/react-query';
import { UserDetails } from '@/api-queries/user';
import SupervisorLogin from '../../hoc/supervisor-login';
import BarcodeScanner from '../../hoc/bar-code-scanner';
import { LoyaltyPointRedemptionDetails } from '@/api-queries/loyalty';
import { AppliedPromotionDetails } from '@/api-queries/promotions';
import { getApplicableDiscount } from '@/api-queries/quantity-wise-discount';

export interface PaymentSuccessType {
    netAmountToPay: number;
    manualDiscount: number;
    selectedPaymentMethod: TenderDetails;
    changeDue: number;
    bankAccountNumber: string;
    chequeReference: string;
    cardNumber: string;
    cardExpiryDate: string;
    loyaltyPointRes?: LoyaltyPointRedemptionDetails;
    appliedDiscount: AppliedDiscountType;
}

export default function POSScreen() {
    const queryClient = useQueryClient();
    const [isLoading, setIsLoading] = useState(false);

    const isOnline = useNetworkStore((state) => state?.online);

    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const isCompanyDebtor = useAuthUser((state) => state.user?.userType) === 'COMPANY-DEBTOR-USER';

    const isElectronApp = process.env.NEXT_PUBLIC_IS_ELECTRON_APP === 'true';
    const screenHeight = isElectronApp ? 'h-[75vh]' : 'h-[81vh]';
    const [cartItems, setCartItems] = useState<CashSaleCartItem[]>([]);
    const [showPaymentScreen, setShowPaymentScreen] = useState(false);
    console.log("cartitems",cartItems)

    const { mutate: createCashSales, isPending } = useCreateCashSales(isOnline);
    const createVoidedSale = useCreateVoidedSales();
    const createSuspendedSale = useCreateSuspendedSale();

    // ----------------- Modals Start -----------------

    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);

    const [selectedDebtor, setSelectedDebtor] = useState<CompanyCreditor | null>(null);
    const [selectedRep, setSelectedRep] = useState<SalesRepresentativeDetails | null>(null);

    const [isInventoryZero, setIsInventoryZero] = useState(false);
    const [supervisorDetails, setSupervisorDetails] = useState<UserDetails | null>(null);

    const [printData, setPrintData] = useState<CashSaleInvoiceType | null>(null);

    const [customerData, setCustomerData] = useState<CashSaleCustomerSchema | null>(null);

    // Promotions Variables
    const [appliedPromotion, setAppliedPromotion] = useState<AppliedPromotionDetails | null>(null);
    const [appliedPromotionDiscount, setAppliedPromotionDiscount] = useState<number | 0>(0);

    // ----------------- Modals End -----------------

    const [formProduct, setFormProduct] = useState<StockDetails | null>(null);
    const [formPrice, setFormPrice] = useState<CartItemPricingType | null>();
    const [formQuantity, setFormQuantity] = useState<number>(1);
    const [formDiscount, setFormDiscount] = useState<number>(0);
    const [formLineComment, setFormLineComment] = useState<string>('');
    const [formComment, setFormComment] = useState<string>('');
    const [formTaxRate, setFormTaxRate] = useState<number>(0);

    const calculateLineTotal = useCallback(() => {
        if (!formProduct) return 0;
        const price = formPrice?.priceInclusive || 0;
        const quantity = formQuantity;
        const discount = formDiscount;
        return Math.max(0, price * quantity - discount);
    }, [formProduct, formQuantity, formDiscount]);

    const lineTotal = useMemo(() => calculateLineTotal(), [calculateLineTotal, formPrice]);

    useEffect(() => {
        if (formProduct === null) {
            setFormQuantity(1);
            setFormPrice(null);
            setFormDiscount(0);
            setFormComment('');
            setFormTaxRate(0);
            setFormLineComment('');
        }
    }, [formProduct]);

    const calculateTotals = useCallback(() => {
        const subTotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const totalDiscount = cartItems.reduce((sum, item) => sum + item.discount, 0);
        const total = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
        return { subTotal, totalDiscount, total };
    }, [cartItems]);

    const { subTotal, totalDiscount, total } = useMemo(() => calculateTotals(), [calculateTotals]);

    const handleSelectProductForForm = useCallback(
        (product: StockDetails | null, companyStockPrice: CartItemPricingType | null) => {
            if (!product || !companyStockPrice) return;
            const { priceInclusive, priceExclusive } = companyStockPrice;
            const taxRate = ((priceInclusive - priceExclusive) / priceExclusive) * 100;

            setFormProduct(product);
            setFormQuantity(1);
            setFormPrice(companyStockPrice);
            setFormTaxRate(taxRate || +'0.00');
            setFormDiscount(0);
            setFormComment('');
            setFormLineComment('');
            setScannedBarcode('');
        },
        [],
    );

    const handleAddProductToCart = useCallback(async () => {
        if (!formProduct || !formPrice) {
            toast.error('Please select a product first by clicking the Stock Code input.');
            return;
        }

        const quantityToAdd = Math.max(1, formQuantity);

        const existingItem = cartItems.find((item) => item.id === formProduct.id && !item.selectedSerialNumber);

        const totalQuantity = existingItem ? existingItem.quantity + quantityToAdd : quantityToAdd;

        // if (formProduct.hasSerialNumber) {
        //     setIsSerialNumberModalOpen(true);
        // } else {

        let discountAmount = 0;

        if (!isCompanyDebtor && isOnline) {
            try {
                setIsLoading(true);

                const result = await getApplicableDiscount({
                    isApplicableForCashSale: true,
                    companyStockDetailId: formProduct.id,
                    quantity: totalQuantity,
                });

                const discountPercent = result?.data?.discountPercent || 0;
                const baseAmount = formPrice.priceInclusive * totalQuantity;
                discountAmount = baseAmount * (discountPercent / 100);

                if (discountAmount) {
                    toast.success(
                        `A discount of ${currencySymbol} ${discountAmount.toFixed(2)} has been applied to ${formProduct.description}.`,
                    );
                }
            } finally {
                setIsLoading(false);
            }
        }

        setCartItems((prevItems) => {
            const existingItemIndex = prevItems.findIndex(
                (item) => item.id === formProduct.id && !item.selectedSerialNumber,
            );

            if (existingItemIndex > -1) {
                const updatedItems = [...prevItems];
                const existingItem = updatedItems[existingItemIndex];

                if (existingItem.quantity === formProduct.stockOnHand && !supervisorDetails) {
                    toast.error('Max limit reached');
                    return prevItems;
                }

                const newQuantity = existingItem.quantity + quantityToAdd;
                const baseAmount = existingItem.unitPrice * newQuantity;
                const finalDiscount = discountAmount || existingItem.discount + formDiscount;
                const newLineTotal = baseAmount - finalDiscount;

                updatedItems[existingItemIndex] = {
                    ...existingItem,
                    quantity: newQuantity,
                    discount: finalDiscount,
                    lineTotal: newLineTotal,
                    comment: formComment,
                    lineComment: formLineComment,
                    companyStockPricingId: existingItem?.selectedPricing?.id || '',
                    selectedPricing: existingItem?.selectedPricing,
                };

                return updatedItems;
            }

            const baseAmount = formPrice.priceInclusive * quantityToAdd;
            const finalDiscount = discountAmount || formDiscount;

            return [
                ...prevItems,
                {
                    ...formProduct,
                    quantity: quantityToAdd,
                    discount: finalDiscount,
                    unitPrice: formPrice.priceInclusive,
                    lineTotal: baseAmount - finalDiscount,
                    comment: formComment,
                    lineComment: formLineComment,
                    companyStockPricingId: formPrice?.id,
                    selectedPricing: formPrice,
                },
            ];
        });

        setFormProduct(null);

        // }
    }, [formProduct, formPrice, formQuantity, formDiscount, formComment, formLineComment]);

    // const handleSelectSerialNumber = useCallback(
    //     (serialNumber: SerialNumber, selectedProductForSerialNumber: Product) => {
    //         if (selectedProductForSerialNumber) {
    //             setCartItems((prevItems) => {
    //                 return [
    //                     ...prevItems,
    //                     {
    //                         ...selectedProductForSerialNumber,
    //                         quantity: 1,
    //                         selectedSerialNumber: serialNumber.serial,
    //                         discount: formDiscount,
    //                         lineTotal: selectedProductForSerialNumber.unitPrice - formDiscount,
    //                         lineComment: formLineComment,
    //                     },
    //                 ];
    //             });
    //             setFormProduct(null);
    //         }
    //     },
    //     [formDiscount, formLineComment],
    // );

    // Barcode Scan

    const [scannedBarcode, setScannedBarcode] = useState<string>('');

    const handleScannedProduct = (barcode: string) => {
        setScannedBarcode(String(barcode));
    };

    // On product Selection close
    function onProductSelectionClose() {
        setScannedBarcode('');
    }

    const handleCartQuantityChange = useCallback(
        async (itemId: string, change: number, serialNumber?: string) => {
            const targetItem = cartItems.find(
                (item) =>
                    item.id === itemId &&
                    (serialNumber ? item.selectedSerialNumber === serialNumber : !item.selectedSerialNumber),
            );

            if (!targetItem) return;

            const newQuantity = targetItem.quantity + change;
            if (newQuantity <= 0) return;

            let discountAmount = 0;

            if (!isCompanyDebtor && isOnline) {
                try {
                    setIsLoading(true);

                    const result = await getApplicableDiscount({
                        isApplicableForCashSale: true,
                        companyStockDetailId: targetItem.id,
                        quantity: newQuantity,
                    });

                    const discountPercent = result?.data?.discountPercent || 0;

                    const baseAmount = (targetItem.unitPrice || 0) * newQuantity;

                    discountAmount = baseAmount * (discountPercent / 100);

                    if (discountAmount) {
                        toast.success(
                            `A discount of ${currencySymbol} ${discountAmount.toFixed(2)} has been applied to ${targetItem.description}.`,
                        );
                    }
                } finally {
                    setIsLoading(false);
                }
            }

            setCartItems(
                (prevItems) =>
                    prevItems
                        .map((item) => {
                            const isMatch =
                                item.id === itemId &&
                                (serialNumber
                                    ? item.selectedSerialNumber === serialNumber
                                    : !item.selectedSerialNumber);

                            if (!isMatch) return item;

                            const finalDiscount = discountAmount || item.discount + formDiscount;

                            const newLineTotal = (item?.unitPrice || 0) * newQuantity - finalDiscount;

                            return {
                                ...item,
                                quantity: newQuantity,
                                discount: finalDiscount,
                                lineTotal: newLineTotal,
                            };
                        })
                        .filter(Boolean) as CashSaleCartItem[],
            );
        },
        [cartItems, formDiscount],
    );

    const handleRemoveFromCart = useCallback((itemId: string, serialNumber?: string) => {
        setCartItems((prevItems) => {
            return prevItems.filter((item) => {
                const isMatch = item.id === itemId;
                // && (serialNumber ? item.selectedSerialNumber === serialNumber : !item.selectedSerialNumber);
                return !isMatch;
            });
        });
    }, []);

    const handleAcceptPayment = useCallback(() => {
        if (cartItems.length === 0) {
            toast.error('Cart is empty. Please add products before accepting payment.');
            return;
        }
        setShowPaymentScreen(true);
    }, [cartItems.length]);

    const handleResetAllSaleState = useCallback(() => {
        setCartItems([]);
        setFormProduct(null);
        setSelectedDebtor(null);
        setSelectedRep(null);
        setShowPaymentScreen(false);
        setPrintData(null);
        setCustomerData(null);
        setSupervisorDetails(null);
        setAppliedPromotion(null);
        setAppliedPromotionDiscount(0);
    }, []);

    const getAppliedDiscountObj = (data: CashSalesDetails) => ({
        id: data.voucherId ? data.voucherId : data.couponId ? data.couponId : '',
        type: data.voucherId ? data.Voucher?.type : data.couponId ? data.Coupon?.type : '',
        value: data?.voucherId ? data.voucherAmount || 0 : data?.couponId ? data?.couponAmount || 0 : 0,
        description: data.voucherId ? data.Voucher?.description : data.couponId ? data.Coupon?.description : '',
    });

    const handlePaymentSuccess = useCallback(
        ({
            netAmountToPay,
            changeDue,
            selectedPaymentMethod,
            bankAccountNumber,
            chequeReference,
            cardNumber,
            cardExpiryDate,
            manualDiscount,
            appliedDiscount,
            loyaltyPointRes,
        }: PaymentSuccessType) => {
            const selectedPromotion = appliedPromotion?.promotion;

            const payload: CashSaleCreateSchema = {
                ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
                ...(suspendedSaleId ? { suspendedSaleId } : {}),
                totalPrice: total,
                tenderTypeId: selectedPaymentMethod?.id,
                tenderType: selectedPaymentMethod?.type,
                tenderValue: netAmountToPay,
                ...(loyaltyPointRes
                    ? {
                          loyaltyCardNumber: loyaltyPointRes?.loyaltyCardNumber,
                          loyaltyDiscountAmount: loyaltyPointRes?.redeemableValue,
                      }
                    : {}),
                timezone: moment.tz.guess(),
                ...(manualDiscount ? { manualDiscount } : {}),
                ...(selectedPaymentMethod?.type === TENDER_TYPES?.CASH
                    ? {
                          ...(changeDue ? { changeDue } : {}),
                      }
                    : selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE
                      ? {
                            bankAccountNumber,
                            reference: chequeReference,
                        }
                      : selectedPaymentMethod?.type === TENDER_TYPES?.CREDIT_CARD
                        ? {
                              cardNumber,
                              cardExpiryDate,
                          }
                        : {}),
                ...(appliedDiscount?.type === TENDER_TYPES?.COUPON
                    ? {
                          couponId: appliedDiscount?.id,
                          couponAmount: appliedDiscount.value,
                      }
                    : appliedDiscount?.type === TENDER_TYPES?.VOUCHER
                      ? {
                            voucherId: appliedDiscount?.id,
                            voucherAmount: appliedDiscount.value,
                        }
                      : {}),
                items: cartItems.flatMap((item) => {
                    const promotionType = appliedPromotion?.promotion?.CompanyStockPromotionType?.code;
                    const isPromotionalPricePromotion = promotionType === 'SP' || promotionType === 'BMF';

                    const baseItem = {
                        companyStockDetailId: item.id,
                        companyStockPricingId: item.selectedPricing.id,
                        companyTaxRateId: item.companyTaxRateId,
                        quantity: item.quantity,
                        unitPrice: item.unitPrice,
                        ...(isPromotionalPricePromotion && item.promotionalPrice
                            ? { promotionalPrice: item.promotionalPrice }
                            : {}),
                        lineTotal: item.lineTotal,
                        discount: item.discount,
                        comment: item.comment,
                        lineComment: item.lineComment,
                    };

                    if (selectedPromotion && promotionType === 'B1G1' && item.freeQuantity) {
                        return [
                            baseItem,
                            {
                                ...baseItem,
                                freeQuantity: item.freeQuantity,
                                quantity: 0,
                                isFree: true,
                            },
                        ];
                    }

                    return [baseItem];
                }),
                ...(customerData ? { customer: customerData } : {}),
                ...(selectedRep ? { representativeId: selectedRep?.id } : {}),
                ...(supervisorDetails ? { approvedById: supervisorDetails?.id } : {}),
                ...(selectedPromotion
                    ? {
                          promotionId: selectedPromotion?.id,
                          promotionName: selectedPromotion?.promotionDescription,
                          promotionDiscountAmount: +appliedPromotionDiscount || 0,
                      }
                    : {}),
            };

            createCashSales(payload, {
                onSuccess: async (data) => {
                    if (data.success) {
                        if (isOnline) {
                            const resData = data.data;
                            setPrintData({
                                cashSales: resData,
                                cartItems: resData.PosCashSaleOrderItems,
                                paymentMethod: resData?.PosTenderType || '',
                                debtor: resData?.PosDebtor || null,
                                appliedDiscount: getAppliedDiscountObj(resData),
                                invoiceDate: resData?.createdAt,
                            });
                        } else {
                            setPrintData({
                                cashSales: payload,
                                debtor: selectedDebtor,
                                cartItems: cartItems.map((item) => {
                                    const {
                                        quantity,
                                        discount,
                                        unitPrice,
                                        freeQuantity,
                                        isFree,
                                        promotionalPrice,
                                        comment,
                                        lineComment,
                                        lineTotal,
                                        selectedPricing,
                                        companyStockPricingId,
                                        ...product
                                    } = item;
                                    return {
                                        quantity: quantity,
                                        companyStockPricingId,
                                        discount: discount,
                                        unitPrice: item.unitPrice,
                                        ...(selectedPromotion ? { freeQuantity, isFree, promotionalPrice } : {}),
                                        lineTotal,
                                        comment,
                                        lineComment,
                                        selectedPricing,
                                        CompanyStockDetail: product,
                                    };
                                }),
                                paymentMethod: selectedPaymentMethod,
                                appliedDiscount,
                                invoiceDate: new Date().toISOString(),
                            });

                            // Saving data to indexedDB

                            const offlineCashSalesData = (await getDBData(
                                getIDBKey(apiUrls.cashSales),
                            )) as GetCashSaleResponse;

                            const offlineCashSale: CashSalesDetails = {
                                ...payload,
                                ...(selectedDebtor ? { PosDebtor: selectedDebtor } : {}),
                                id: generateUUIDForData(),
                                PosTenderType: selectedPaymentMethod,
                                PosCashSaleOrderItems: cartItems.map((item) => {
                                    const {
                                        quantity,
                                        discount,
                                        unitPrice,
                                        comment,
                                        lineComment,
                                        lineTotal,
                                        selectedPricing,
                                        companyStockPricingId,
                                        freeQuantity,
                                        isFree,
                                        promotionalPrice,
                                        ...product
                                    } = item;
                                    return {
                                        companyStockPricingId,
                                        quantity: quantity,
                                        discount: discount,
                                        unitPrice: item.unitPrice,
                                        ...(selectedPromotion ? { freeQuantity, isFree, promotionalPrice } : {}),
                                        lineTotal,
                                        comment,
                                        lineComment,
                                        selectedPricing,
                                        CompanyStockDetail: product,
                                    };
                                }),
                                invoiceDate: new Date().toISOString(),
                                createdAt: new Date().toISOString(),
                                notSynced: true,
                                Voucher: selectedPaymentMethod,
                                Coupon: selectedPaymentMethod,
                                ...(selectedRep ? { representativeId: selectedRep?.id } : {}),
                                ...(selectedRep ? { SalesRepresentative: selectedRep } : {}),
                            };

                            const updateOfflineCashSalesData: GetCashSaleResponse = {
                                success: true,
                                message: 'Cash Sale created successfully',
                                data: {
                                    rows: [offlineCashSale, ...offlineCashSalesData.data.rows],
                                    count: offlineCashSalesData?.data?.count + 1,
                                },
                            };

                            await setDBData(getIDBKey(apiUrls.cashSales), updateOfflineCashSalesData);
                            queryClient.setQueryData([getIDBKey(apiUrls.cashSales), false], updateOfflineCashSalesData);

                            // Stock Update
                            const offlineStockDetailsData = (await getDBData(
                                getIDBKey(apiUrls.stocks),
                            )) as CompanyStockDetailsListResponse;

                            const updatedStockDetailsData: CompanyStockDetailsListResponse = {
                                ...offlineStockDetailsData,
                                data: {
                                    count: offlineStockDetailsData?.data?.count,
                                    rows: offlineStockDetailsData?.data?.rows?.map((row) => {
                                        const cartItem = payload.items.find(
                                            (item) => item.companyStockDetailId === row.id,
                                        );
                                        if (cartItem)
                                            return {
                                                ...row,
                                                stockOnHand: row.stockOnHand - cartItem.quantity,
                                            };
                                        else return row;
                                    }),
                                },
                            };

                            await setDBData(getIDBKey(apiUrls.stocks), updatedStockDetailsData);
                            queryClient.setQueryData([getIDBKey(apiUrls.stocks), false], updatedStockDetailsData);
                        }

                        toast.success('Payment confirmed! Sale successful.');
                    } else {
                        toast.error('Cash sales creation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        },
        [cartItems, customerData, appliedPromotion],
    );

    function onCloseInvoice() {
        setPrintData(null);
        handleResetAllSaleState();
    }

    function handleBackFromPaymentScreen() {
        setShowPaymentScreen(false);
        setAppliedPromotion(null);
        setAppliedPromotionDiscount(0);
    }

    // Void Sale

    const [voidSaleReason, setVoidSaleReason] = useState('');

    const handleVoidSale = useCallback(() => {
        const payload: VoidSaleCreateSchema = {
            timezone: moment.tz.guess(),
            reason: voidSaleReason,
            ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
            items: cartItems.map((item) => ({
                companyStockDetailId: item.id,
                companyStockPricingId: item.selectedPricing.id,
                companyTaxRateId:item?.companyTaxRateId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal,
                discount: item.discount,
                comment: item.comment,
                lineComment: item.lineComment,
            })),
            ...(customerData ? { customer: customerData } : {}),
        };

        createVoidedSale.mutate(payload, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success(`Sale Voided Successfully!`);
                } else {
                    toast.error('Voiding sale failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
        handleResetAllSaleState();
    }, [cartItems, customerData, voidSaleReason]);

    // Cart Columns

    const cartColumns = useMemo(() => {
        const selectedPromotion = appliedPromotion?.promotion;
        const selectedPromotionType = appliedPromotion?.promotion?.CompanyStockPromotionType?.code;

        const isPromotionalPricePromotion = selectedPromotionType === 'SP' || selectedPromotionType === 'BMF';

        // BIAGDPT
        const isDiscountPercent = (id: string) =>
            selectedPromotionType === 'BIAGDPT' &&
            selectedPromotion?.CompanyStockPromotionItems?.find((data) => data?.companyStockDetailId === id);
        const discountPercent = (selectedPromotion?.discountPercent || 0) / 100;

        return [
            {
                key: 'itemCode',
                label: 'Code',
                className: 'w-[80px]',
                render: (item: CashSaleCartItem) => (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span className="block truncate">
                                    {item.itemCode}
                                    {/* {item.selectedSerialNumber ? `(${item.selectedSerialNumber})` : ''} */}
                                </span>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                                <p>
                                    {item.description}{' '}
                                    {item.selectedSerialNumber ? `(Serial: ${item.selectedSerialNumber})` : ''}
                                </p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                ),
            },
            {
                key: 'quantity',
                label: 'Qty',
                className: 'w-[100px] text-center',
                render: (item: CashSaleCartItem) =>
                    showPaymentScreen ? (
                        <div className="font-semibold">{item.quantity}</div>
                    ) : (
                        <div className="flex items-center justify-center gap-1">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-6 w-6 bg-transparent"
                                onClick={() => handleCartQuantityChange(item.id, -1, item.selectedSerialNumber)}
                            >
                                <MinusIcon className="h-3 w-3" />
                                <span className="sr-only">Decrease quantity</span>
                            </Button>
                            <Input
                                type="number"
                                value={item.quantity}
                                readOnly
                                className="h-6 w-10 p-0 text-center text-xs"
                            />
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-6 w-6 bg-transparent"
                                onClick={(e) => {
                                    e.preventDefault();
                                    if (item.stockOnHand === item.quantity && !supervisorDetails) {
                                        setIsInventoryZero(true);
                                        toast.error('Max limit reached');
                                    } else {
                                        handleCartQuantityChange(item.id, 1, item.selectedSerialNumber);
                                    }
                                }}
                            >
                                <PlusIcon className="h-3 w-3" />
                                <span className="sr-only">Increase quantity</span>
                            </Button>
                        </div>
                    ),
            },
            ...(showPaymentScreen && appliedPromotion
                ? [
                      {
                          key: 'freeQuantity',
                          label: 'Free',
                          className: 'w-[100px] text-center font-semibold',
                          render: (item: CashSaleCartItem) =>
                              showPaymentScreen && appliedPromotion ? (
                                  <div className="text-green-700">{item.freeQuantity || 0}</div>
                              ) : null,
                      },
                  ]
                : []),
            {
                key: 'stock',
                label: 'Stock',
                className: 'w-[60px] text-center',
                render: (item: CashSaleCartItem) => {
                    const remainingStock =
                        +item?.stockOnHand -
                        item?.quantity -
                        (showPaymentScreen && appliedPromotion ? item?.freeQuantity || 0 : 0);
                    return (
                        <div className={`font-semibold ${remainingStock <= 5 ? 'text-red-600' : 'text-green-700'}`}>
                            {remainingStock}
                        </div>
                    );
                },
            },
            {
                key: 'price',
                label: 'Price',
                className: 'w-[80px] text-right',
                render: (item: CashSaleCartItem) => (
                    <>
                        {showPaymentScreen && selectedPromotion && item.promotionalPrice ? (
                            <div className="text-green-700">
                                {currencySymbol} {(item?.promotionalPrice || 0.0).toFixed(2)}
                            </div>
                        ) : null}

                        <div
                            className={`${showPaymentScreen && appliedPromotion && item.promotionalPrice ? 'text-gray-500 line-through' : ''}`}
                        >
                            {currencySymbol} {(item?.unitPrice || 0.0).toFixed(2)}
                        </div>
                    </>
                ),
            },
            {
                key: 'discount',
                label: 'Disc.',
                className: 'w-[60px] text-right',
                render: (item: CashSaleCartItem) => (
                    <>
                        <div>
                            {currencySymbol} {item.discount.toFixed(2)}
                        </div>

                        {isDiscountPercent(item.id) ? (
                            <div className="text-[9px] font-semibold text-green-800">
                                <div>+{discountPercent * 100}% off</div>
                                <div>extra</div>
                            </div>
                        ) : null}
                    </>
                ),
            },
            {
                key: 'lineTotal',
                label: 'Total',
                className: 'w-[80px] text-right font-semibold',
                render: (item: CashSaleCartItem) => (
                    <>
                        {showPaymentScreen && selectedPromotion && (
                            <>
                                {item.promotionalPrice ? (
                                    <div className="text-green-700">
                                        {currencySymbol}{' '}
                                        {(item?.promotionalPrice * item.quantity - item.discount || 0.0).toFixed(2)}
                                    </div>
                                ) : null}

                                {isDiscountPercent(item.id) ? (
                                    <div className="text-green-700">
                                        {currencySymbol} {item.lineTotal * (1 - discountPercent)}
                                    </div>
                                ) : null}
                            </>
                        )}

                        <div
                            className={`${
                                showPaymentScreen &&
                                selectedPromotion &&
                                (item.promotionalPrice || isDiscountPercent(item.id))
                                    ? 'text-gray-500 line-through'
                                    : ''
                            }`}
                        >
                            {currencySymbol} {item.lineTotal.toFixed(2)}
                        </div>
                    </>
                ),
            },
            ...(showPaymentScreen
                ? []
                : [
                      {
                          key: 'delete',
                          label: 'Delete',
                          className: 'w-[60px] text-center',
                          render: (item: CashSaleCartItem) => (
                              <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-6 w-6 text-red-500 hover:text-red-700"
                                  // onClick={() => handleRemoveFromCart(item.id, item.selectedSerialNumber)}
                                  onClick={() => handleRemoveFromCart(item.id)}
                              >
                                  <Trash2Icon className="h-4 w-4" />
                                  <span className="sr-only">Remove item</span>
                              </Button>
                          ),
                      },
                  ]),
        ];
    }, [handleCartQuantityChange, handleRemoveFromCart, showPaymentScreen, appliedPromotion]);

    const handleCustomerInfo = (data: CashSaleCustomerSchema) => {
        setCustomerData(data);
    };

    const handleConfirmCreditCharge = (orderNumber: string) => {
        toast.success(`Credit charge Successful for ${selectedDebtor?.name}!`);
        handleResetAllSaleState();
    };

    // Suspended Sales Logic
    const [suspendedSaleId, setSuspendedSaleId] = useState('');

    const handleSuspendPayment = useCallback(
        (customer: SuspendedSaleCustomerSchema) => {
            const payload: SuspendedSaleCreateSchema = {
                timezone: moment.tz.guess(),
                ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
                items: cartItems.map((item) => ({
                    companyStockDetailId: item.id,
                    companyStockPricingId: item.selectedPricing.id,
                    companyTaxRateId:item?.companyTaxRateId??null,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    lineTotal: item.lineTotal,
                    discount: item.discount,
                    comment: item.comment,
                    lineComment: item.lineComment,
                })),
                customerName: customer.customerName,
                customerPhoneNumber: customer.customerPhoneNumber,
            };

            createSuspendedSale.mutate(payload, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success(`Cart Suspended Successfully for ${customer.customerName}!`);
                        handleResetAllSaleState();
                    } else {
                        toast.error('Sale suspension failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
            handleResetAllSaleState();
        },
        [cartItems],
    );

    const handleResumeSuspendedSale = (sale: SuspendedSalesDetails) => {
        sale?.PosDebtor && setSelectedDebtor(sale?.PosDebtor);
        setSuspendedSaleId(sale?.id);
        setSelectedRep(sale?.representative);

        const suspendedCart = sale?.companySuspendedSaleItems;
        console.log("suspendedcart",suspendedCart)

        setCartItems(
            suspendedCart?.map((item) => {
                console.log(`Item ${item.id} tax fields:`, {
                companyTaxRateId: item.companyTaxRateId,
                taxRateId: item.taxRateId,
                CompanyStockDetail: item.CompanyStockDetail?.companyTaxRateId,
            });
                return {
                    ...item.CompanyStockDetail,
                    companyStockPricingId: item.selectedPricing.id,
                    companyTaxRateId:item.taxRateId??null,
                    quantity: item?.quantity || 1,
                    discount: item?.discount,
                    unitPrice: item?.unitPrice,
                    lineTotal: (item?.unitPrice || 0) * (item?.quantity || 1) - (item?.discount || 0),
                    comment: item?.comment,
                    lineComment: item?.lineComment,
                    selectedPricing: item?.selectedPricing,
                };
            }),
        );
    };

    // Promotions

    function handleApplyPromotion(appliedPromo: AppliedPromotionDetails) {
        setAppliedPromotion(appliedPromo);

        const selectedPromotion = appliedPromo?.promotion;
        const promotionType = selectedPromotion?.CompanyStockPromotionType?.code;
        const qualifyingItems = selectedPromotion?.CompanyStockPromotionItems;

        let appliedDiscountAmount = 0;
        const freeQuantity = selectedPromotion?.freeQuantity;

        const updatedItems = cartItems.map((item) => {
            let updatedItem = { ...item };

            if (promotionType !== 'SP' && promotionType !== 'BMF') {
                delete updatedItem.promotionalPrice;
            }

            if (promotionType !== 'B1G1') {
                delete updatedItem.freeQuantity;
            }

            const promotionalItem = qualifyingItems?.find((qual) => qual?.companyStockDetailId === item.id);

            // 1) SP && 17) BMF
            if (promotionalItem && (promotionType === 'SP' || promotionType === 'BMF')) {
                const promotionalPrice = +promotionalItem.promotionalPrice || 0;
                appliedDiscountAmount += (item.unitPrice - promotionalPrice) * item.quantity;
                updatedItem.promotionalPrice = promotionalPrice;
            }

            // 2) B1G1

            if (promotionalItem && promotionType === 'B1G1') {
                updatedItem.freeQuantity = freeQuantity;
            }

            // 3) B1GDP
            // 4) B1GDV

            // 5) B1FRV
            if (promotionType === 'B1FRV') {
            }

            // 6) BIAGIB
            // 7) BAGA
            // 8) BIAGDPB

            // 9) BIAGDPT
            if (promotionalItem && promotionType === 'BIAGDPT') {
                const percent = (selectedPromotion?.discountPercent || 0) / 100;

                appliedDiscountAmount += (item.unitPrice * item.quantity - item.discount) * percent;
            }

            // 10) BIAGDVT
            if (promotionType === 'BIAGDVT') {
                appliedDiscountAmount = selectedPromotion?.discountValue || 0;
            }

            // 11) SRVGDVT
            // 12) SRVGDPT
            // 13) SRVGIA
            // 14) BGFRV
            // 15) BGGDPGI
            // 16) BGGDVGI
            // 18) BMMGGRD
            // 19) BMMGGPD
            // 20) BIAGV
            // 21) BXGCF
            // 22) BAFRV
            // 23) STVGDA
            // 24) STVGDP
            // 25) BMMGPRV
            // 26) BGGADV
            // 27) BGGAPP
            // 28) BGGAP

            return updatedItem;
        });

        setCartItems(updatedItems);
        setAppliedPromotionDiscount(appliedDiscountAmount);
    }

    useEffect(() => {
        if (!appliedPromotion) {
            setAppliedPromotionDiscount(0);
        }
    }, [appliedPromotion]);

    return (
        <PageLoader isLoading={isPending || isLoading}>
            <div className="flex w-full gap-4 p-2">
                <div className={`flex ${screenHeight} w-1/2 flex-col rounded-lg bg-white p-4`}>
                    <h2 className="mb-4 flex items-center justify-between text-xl font-semibold">
                        Tax Invoice (Inclusive)
                        {cartItems?.length === 0 ? (
                            <SuspendedCashSales onResumption={handleResumeSuspendedSale} />
                        ) : (
                            <div className="flex gap-2">
                                <CustomerInfo onSubmit={handleCustomerInfo} />
                                {showPaymentScreen ? null : (
                                    <VoidSale onClick={handleVoidSale}>
                                        <div className="space-y-2">
                                            <Label>Reason for Voiding the sale:</Label>
                                            <Input
                                                placeholder="Enter Reason"
                                                value={voidSaleReason}
                                                onChange={(e) => setVoidSaleReason(e.target.value)}
                                            />
                                        </div>
                                    </VoidSale>
                                )}
                            </div>
                        )}
                    </h2>

                    <div className="flex-1 overflow-hidden">
                        <div className="h-full overflow-y-auto">
                            <ListOnlyTable
                                columns={cartColumns}
                                data={cartItems}
                                showLineComments={true}
                                lineCommentExtractor={(item) => item.lineComment}
                                showNoDataMessage="Please add items to the cart."
                                staticTable={true}
                            />
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t pt-4">
                        <div className="flex items-center gap-2">
                            <DebtorSelection
                                selectedDebtor={selectedDebtor}
                                onSelectDebtor={setSelectedDebtor}
                                isOnline={isOnline}
                            />

                            {selectedDebtor && (
                                <CreditCharge
                                    onConfirmClick={handleConfirmCreditCharge}
                                    key={selectedDebtor.id || null}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {showPaymentScreen ? (
                    <PaymentScreen
                        cartTotal={total}
                        onBack={handleBackFromPaymentScreen}
                        onPaymentSuccess={handlePaymentSuccess}
                        screenHeight={screenHeight}
                        isOnline={isOnline}
                        cartItems={cartItems}
                        onApplyPromotion={handleApplyPromotion}
                        appliedPromotion={appliedPromotion}
                        setAppliedPromotion={setAppliedPromotion}
                        appliedPromotionDiscount={appliedPromotionDiscount}
                    />
                ) : (
                    <div
                        className={`flex ${screenHeight} w-1/2 flex-col justify-between rounded-lg bg-white p-4 shadow-md`}
                    >
                        <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2">
                            <div className="col-span-2 flex items-center gap-2">
                                <Label htmlFor="stockCode" className="w-24 text-right">
                                    Stock Code:
                                </Label>

                                <div className="relative flex-1">
                                    <ProductSearchSelection
                                        onClose={onProductSelectionClose}
                                        onSelectProduct={handleSelectProductForForm}
                                        selectedProduct={formProduct}
                                        companyDebtorId={selectedDebtor?.id || null}
                                        isOnline={isOnline}
                                        scannedBarcode={scannedBarcode}
                                        key={scannedBarcode}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="unitPrice" className="w-24 text-right">
                                    Unit Price:
                                </Label>
                                <Input
                                    id="unitPrice"
                                    value={formPrice?.priceInclusive.toFixed(2) || ''}
                                    readOnly
                                    className="flex-1"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="quantity" className="w-24 text-right">
                                    Quantity:
                                </Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    value={formQuantity}
                                    onChange={(e) => {
                                        const value = e.target.value;
                                        if (value === '') {
                                            setFormQuantity(0);
                                        } else {
                                            const numValue = Number.parseInt(value, 10);
                                            if (!isNaN(numValue)) {
                                                setFormQuantity(numValue);
                                            }
                                        }
                                    }}
                                    disabled={!formProduct}
                                    className="flex-1"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="lineTotal" className="w-24 text-right">
                                    Line Total:
                                </Label>
                                <Input
                                    id="lineTotal"
                                    value={lineTotal.toFixed(2)}
                                    readOnly
                                    className="flex-1 font-bold"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="discount" className="w-24 text-right">
                                    Discount:
                                </Label>
                                <Input
                                    id="discount"
                                    type="number"
                                    value={formDiscount}
                                    onChange={(e) => setFormDiscount(Math.max(0, Number(e.target.value)))}
                                    min="0"
                                    disabled={!formProduct}
                                    className="flex-1"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="taxRate" className="w-24 text-right">
                                    Tax Rate:
                                </Label>
                                <Input id="taxRate" value={`${formTaxRate.toFixed(2)}%`} readOnly className="flex-1" />
                            </div>

                            <RepSelection selectedRep={selectedRep} onSelectRep={setSelectedRep} isOnline={isOnline} />

                            <div className="col-span-2 flex items-center gap-2">
                                <Label htmlFor="lineComment" className="w-24 text-right">
                                    Line Comment:
                                </Label>
                                <Input
                                    id="lineComment"
                                    value={formLineComment}
                                    onChange={(e) => setFormLineComment(e.target.value.slice(0, 30))}
                                    disabled={!formProduct}
                                    className="flex-1"
                                    maxLength={30}
                                    placeholder="Max 30 characters"
                                />
                            </div>

                            <div className="col-span-2 flex items-center gap-2">
                                <Label htmlFor="comment" className="w-24 text-right">
                                    Comment:
                                </Label>
                                <Input
                                    id="comment"
                                    value={formComment}
                                    onChange={(e) => setFormComment(e.target.value)}
                                    disabled={!formProduct}
                                    className="flex-1"
                                />
                            </div>

                            <div className="col-span-2 flex justify-end">
                                <Button
                                    className="mt-2 w-max"
                                    size="lg"
                                    onClick={handleAddProductToCart}
                                    disabled={!formProduct}
                                >
                                    <PackagePlus className="!h-5 !w-5 shrink-0" /> Add to Cart
                                </Button>
                            </div>
                        </div>

                        <div>
                            <div className="space-y-2 border-t pt-4">
                                <div className="flex justify-between text-sm">
                                    <span>Sub Total:</span>
                                    <span className="font-medium">
                                        {currencySymbol} {subTotal.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span>Total Discount:</span>
                                    <span className="font-medium">
                                        {currencySymbol} {totalDiscount.toFixed(2)}
                                    </span>
                                </div>
                                <div className="flex justify-between text-lg font-bold">
                                    <span>SALE TOTAL:</span>
                                    <span>
                                        {currencySymbol} {total.toFixed(2)}
                                    </span>
                                </div>
                            </div>

                            <div className="mt-4 flex gap-2">
                                <Button
                                    className="flex-1 bg-green-600 text-white hover:bg-green-700"
                                    size="lg"
                                    onClick={handleAcceptPayment}
                                >
                                    Accept
                                </Button>

                                <SuspendSale onClick={handleSuspendPayment} isCartEmpty={cartItems?.length || 0} />
                            </div>
                        </div>
                    </div>
                )}

                {isInventoryZero && !supervisorDetails && (
                    <SupervisorLogin
                        open={isInventoryZero}
                        onClose={() => setIsInventoryZero(false)}
                        onSuccess={(user) => setSupervisorDetails(user)}
                    />
                )}

                <BarcodeScanner onScan={handleScannedProduct} active={true} />

                {printData && <CashSaleInvoiceDialog printData={printData} onClose={onCloseInvoice} />}
            </div>
        </PageLoader>
    );
}
