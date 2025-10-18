import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { ChevronDown, MinusIcon, PackagePlus, PlusIcon, Trash2Icon } from 'lucide-react';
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
import {
    CompanyStockDetailsListResponse,
    CompanyStockPricing,
    StockDetails,
} from '@/api-queries/company/stock-details';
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

    const isOnline = useNetworkStore((state) => state?.online);

    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const isElectronApp = process.env.NEXT_PUBLIC_IS_ELECTRON_APP === 'true';
    const screenHeight = isElectronApp ? 'h-[75vh]' : 'h-[81vh]';
    const [cartItems, setCartItems] = useState<CashSaleCartItem[]>([]);
    const [showPaymentScreen, setShowPaymentScreen] = useState(false);

    const { mutate: createCashSales, isPending } = useCreateCashSales(isOnline);
    const createVoidedSale = useCreateVoidedSales();
    const createSuspendedSale = useCreateSuspendedSale();

    // ----------------- Modals Start -----------------

    const [isProductSelectionModalOpen, setIsProductSelectionModalOpen] = useState(false);
    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);

    const [selectedDebtor, setSelectedDebtor] = useState<CompanyCreditor | null>(null);
    const [selectedRep, setSelectedRep] = useState<SalesRepresentativeDetails | null>(null);

    const [isInventoryZero, setIsInventoryZero] = useState(false);
    const [supervisorDetails, setSupervisorDetails] = useState<UserDetails | null>(null);

    const [printData, setPrintData] = useState<CashSaleInvoiceType | null>(null);

    const [customerData, setCustomerData] = useState<CashSaleCustomerSchema | null>(null);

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

    const handleSelectProductForForm = useCallback((product: StockDetails, companyStockPrice: CartItemPricingType) => {
        const { priceInclusive, priceExclusive } = companyStockPrice;
        const taxRate = ((priceInclusive - priceExclusive) / priceExclusive) * 100;

        setFormProduct(product);
        setFormQuantity(1);
        setFormPrice(companyStockPrice);
        setFormTaxRate(taxRate || +'0.00');
        setFormDiscount(0);
        setFormComment('');
        setFormLineComment('');
        setIsProductSelectionModalOpen(false);
        setScannedBarcode('');
    }, []);

    const handleAddProductToCart = useCallback(() => {
        if (!formProduct || !formPrice) {
            toast.error('Please select a product first by clicking the Stock Code input.');
            return;
        }

        const quantityToAdd = Math.max(1, formQuantity);

        // if (formProduct.hasSerialNumber) {
        //     setIsSerialNumberModalOpen(true);
        // } else {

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

                updatedItems[existingItemIndex] = {
                    ...existingItem,
                    unitPrice: existingItem.unitPrice,
                    quantity: existingItem.quantity + quantityToAdd,
                    comment: formComment,
                    discount: existingItem.discount + formDiscount,
                    lineTotal: existingItem.lineTotal + lineTotal,
                    lineComment: formLineComment,
                    companyStockPricingId: existingItem?.selectedPricing?.id || '',
                    selectedPricing: existingItem?.selectedPricing,
                };
                return updatedItems;
            } else {
                return [
                    ...prevItems,
                    {
                        ...formProduct,
                        quantity: quantityToAdd,
                        discount: formDiscount,
                        unitPrice: formPrice.priceInclusive,
                        lineTotal: lineTotal,
                        comment: formComment,
                        lineComment: formLineComment,
                        companyStockPricingId: formPrice?.id,
                        selectedPricing: formPrice,
                    },
                ];
            }
        });

        setFormProduct(null);
        // }
    }, [formProduct, formQuantity, formDiscount, lineTotal, formLineComment]);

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
        setIsProductSelectionModalOpen(true);
        setScannedBarcode(String(barcode));
    };

    // On product Selection close
    function onProductSelectionClose() {
        setIsProductSelectionModalOpen(false);
        setScannedBarcode('');
    }

    const handleCartQuantityChange = useCallback((itemId: string, change: number, serialNumber?: string) => {
        setCartItems((prevItems) => {
            return prevItems
                .map((item) => {
                    const isMatch =
                        item.id === itemId &&
                        (serialNumber ? item.selectedSerialNumber === serialNumber : !item.selectedSerialNumber);
                    if (isMatch) {
                        const newQuantity = item.quantity + change;
                        if (newQuantity <= 0) return null;
                        const newLineTotal = (item?.unitPrice || 0) * newQuantity - item.discount;
                        return { ...item, quantity: newQuantity, lineTotal: newLineTotal };
                    }
                    return item;
                })
                .filter(Boolean) as CashSaleCartItem[];
        });
    }, []);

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
                items: cartItems.map((item) => ({
                    companyStockDetailId: item.id,
                    companyStockPricingId: item.selectedPricing.id,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    lineTotal: item.lineTotal,
                    discount: item.discount,
                    comment: item.comment,
                    lineComment: item.lineComment,
                })),
                ...(customerData ? { customer: customerData } : {}),
                ...(selectedRep ? { representativeId: selectedRep?.id } : {}),
                ...(supervisorDetails ? { approvedById: supervisorDetails?.id } : {}),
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
                                        ...product
                                    } = item;
                                    return {
                                        companyStockPricingId,
                                        quantity: quantity,
                                        discount: discount,
                                        unitPrice: item.unitPrice,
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
        [cartItems, customerData],
    );

    function onCloseInvoice() {
        setPrintData(null);
        handleResetAllSaleState();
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

    const cartColumns = useMemo(
        () => [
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
                render: (item: CashSaleCartItem) => (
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
            {
                key: 'stock',
                label: 'Stock',
                className: 'w-[60px] text-center',
                render: (item: CashSaleCartItem) => {
                    const remainingStock = +item?.stockOnHand - item?.quantity;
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
                render: (item: CashSaleCartItem) => `${currencySymbol} ${(item?.unitPrice || 0.0).toFixed(2)}`,
            },
            {
                key: 'discount',
                label: 'Disc.',
                className: 'w-[60px] text-right',
                render: (item: CashSaleCartItem) => `${currencySymbol} ${item.discount.toFixed(2)}`,
            },
            {
                key: 'lineTotal',
                label: 'Total',
                className: 'w-[80px] text-right font-semibold',
                render: (item: CashSaleCartItem) => `${currencySymbol} ${item.lineTotal.toFixed(2)}`,
            },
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
        ],
        [handleCartQuantityChange, handleRemoveFromCart],
    );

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

        setCartItems(
            suspendedCart?.map((item) => {
                return {
                    ...item.CompanyStockDetail,
                    companyStockPricingId: item.selectedPricing.id,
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

    const [isOpen, setIsOpen] = useState(false);

    const customTrigger = (
        <Button
            variant="outline"
            role="combobox"
            aria-expanded={isOpen}
            className="w-full justify-between bg-transparent"
            onClick={() => setIsOpen(true)}
        >
            {formProduct ? (
                <span className="truncate">
                    {formProduct.description} ({formProduct.itemCode})
                </span>
            ) : (
                'Choose a product...'
            )}
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
    );

    return (
        <PageLoader isLoading={isPending}>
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
                        onBack={() => setShowPaymentScreen(false)}
                        onPaymentSuccess={handlePaymentSuccess}
                        screenHeight={screenHeight}
                        isOnline={isOnline}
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
                                    {/* <Input
                                    id="stockCode"
                                    value={
                                        formProduct?.itemCode
                                            ? `${formProduct?.description} (${formProduct?.itemCode})`
                                            : ''
                                    }
                                    readOnly
                                    onClick={() => setIsProductSelectionModalOpen(true)}
                                    className="cursor-pointer"
                                    placeholder="Select Product"
                                /> */}

                                    <ProductSearchSelection
                                        isOpen={isProductSelectionModalOpen}
                                        onClose={onProductSelectionClose}
                                        onSelectProduct={handleSelectProductForForm}
                                        companyDebtorId={selectedDebtor?.id || null}
                                        trigger={customTrigger}
                                        isOnline={isOnline}
                                        scannedBarcode={scannedBarcode}
                                        key={scannedBarcode}
                                        // onSelectSerialNumber={handleSelectSerialNumber}
                                        // isSerialNumberOpen={isSerialNumberModalOpen}
                                        // setIsSerialNumberOpen={setIsSerialNumberModalOpen}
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
