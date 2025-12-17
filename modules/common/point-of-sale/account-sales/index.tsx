import React, { useState, useMemo, useEffect } from 'react';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import InvoiceDetailsForm from './invoice-details-form';
import { useForm, UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ListOnlyTable } from '@/components/list-only-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form, FormField } from '@/components/ui/form';
import { ChevronDown, MinusIcon, PlusIcon, Trash2Icon, X } from 'lucide-react';
import { ProductSelection } from '../../hoc/product-selection';
// import { SerialNumber } from '../cash-sales/cash-sales-types';
import { PriceLevelDialog } from '../../hoc/price-level-dialog';
import { toast } from 'sonner';
import moment from 'moment-timezone';
import SupervisorLogin from '../../hoc/supervisor-login';
import BarcodeScanner from '../../hoc/bar-code-scanner';
import LoyaltyPointsRedemption from '../../hoc/loyalty-points-redemption';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { Badge } from '@/components/ui/badge';

// API & Responses
import {
    AccountSaleCartItem,
    useCreateAccountSale,
    CartItemReponse,
    AccountSalesDetails,
    GetAccountSaleResponse,
    AccountSaleCreateSchema,
} from '@/api-queries/point-of-sale/account-sales/account-sales';
import { SaleOrderCreateSchema, useCreateSaleOrder } from '@/api-queries/point-of-sale/account-sales/sale-order';
import { QuotationCreateSchema, useCreateQuotation } from '@/api-queries/point-of-sale/account-sales/quotations';
import { CompanyStockDetailsListResponse, StockDetails } from '@/api-queries/company/stock-details';
import { CartItemPricingType } from '@/api-queries/point-of-sale';
import AccountSalesInvoiceDialog from './invoice/invoice-dialog';
import { useAuthUser } from '@/stores/auth-user.store';
import { useNetworkStore } from '@/stores/network.store';
import { useInvoiceCountState } from '@/stores/invoice-count.store';
import { getDBData, setDBData } from '@/offline/db';
import { calculateTaxDetails, cleanDataPayload, generateUUIDForData, getIDBKey } from '@/utils/helpers';
import { apiUrls } from '@/api-queries';
import { CompanyCreditor } from '@/types';
import { SalesRepresentativeDetails } from '@/api-queries/sales-representatives';
import { useQueryClient } from '@tanstack/react-query';
import {
    AccountSaleSchemaByType,
    accountSaleSchemaMap,
    AccountSalesType,
    AnyAccountSale,
    AnyInvoiceType,
} from '@/api-queries/point-of-sale/account-sales/types';
import { UserDetails } from '@/api-queries/user';
import { LoyaltyPointRedemptionDetails } from '@/api-queries/loyalty';
import { AppliedPromotionDetails } from '@/api-queries/promotions';
import { PromotionDialog } from '../../hoc/promotion-dialog';

const AccountSales = () => {
    const [asType, setASType] = useState<AccountSalesType>('INVOICE');
    const queryClient = useQueryClient();

    const isOnline = useNetworkStore((state) => state?.online);
    const { asInvoiceCount, setASInvoiceCount } = useInvoiceCountState();

    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const { mutate: createAccountSale, isPending: isAccountSalePending } = useCreateAccountSale(isOnline);
    const { mutate: createSaleOrder, isPending: isSaleOrderPending } = useCreateSaleOrder(isOnline);
    const { mutate: createQuotation, isPending: isQuotationPending } = useCreateQuotation(isOnline);

    function useDocumentForm(asType: keyof typeof accountSaleSchemaMap) {
        const schema = accountSaleSchemaMap[asType];

        // Build defaults based on type
        const defaultValues: Record<string, any> = {
            companyDebtorId: '',
            name: '',
            address: '',
            telephone: '',
            email: '',
            taxNumber: 0,
            documentGpPercentage: 0,
            goodsTotal: 0,
            discountAmount: 0,
            taxAmount: 0,
            totalQuantity: 0,
            timezone: moment.tz.guess(),
            items: [],
        };

        if (asType === 'INVOICE') {
            Object.assign(defaultValues, {
                invoiceDiscountPercentage: 0,
                invoiceDate: new Date().toISOString().split('T')[0],
                invoiceNumber: '',
                invoiceInclusive: 'Yes',
            });
        }

        if (asType === 'SALES_ORDER') {
            Object.assign(defaultValues, {
                salesOrderDate: new Date().toISOString().split('T')[0],
                salesOrderNumber: '',
                salesOrderInclusive: 'Yes',
                salesOrderEstimatedDate: '',
            });
        }

        if (asType === 'QUOTATION') {
            Object.assign(defaultValues, {
                quotationDate: new Date().toISOString().split('T')[0],
                quotationNumber: '',
                quotationInclusive: 'Yes',
            });
        }

        const form = useForm<AccountSaleSchemaByType<typeof asType>>({
            resolver: zodResolver(schema),
            defaultValues,
        });

        return form;
    }

    const form = useDocumentForm(asType);

    const {
        handleSubmit,
        control,
        setValue,
        watch,
        formState: { errors },
    } = form;

    const [cartItems, setCartItems] = useState<AccountSaleCartItem[]>([]);

    // ----------------- Modals Start -----------------

    const [isProductSelectionOpen, setIsProductSelectionOpen] = useState(false);
    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);

    const [selectedDebtor, setSelectedDebtor] = useState<CompanyCreditor | null>(null);
    const [selectedRep, setSelectedRep] = useState<SalesRepresentativeDetails | null>(null);
    const [isDebtorSelected, setIsDebtorSelected] = useState(false);
    const [isPriceLevelSelectionOpen, setIsPriceLevelSelectionOpen] = useState(false);

    const [isInventoryZero, setIsInventoryZero] = useState(false);
    const [supervisorDetails, setSupervisorDetails] = useState<UserDetails | null>(null);

    const [loyaltyPointRes, setLoyaltyPointRes] = useState<LoyaltyPointRedemptionDetails | null>(null);
    const [isLoyaltyRedemptionOpen, setIsLoyaltyRedemptionOpen] = useState(false);

    const [printData, setPrintData] = useState<AnyInvoiceType | null>(null);

    // ----------------- Modals End -----------------

    const companyDebtorId = watch('companyDebtorId');

    useEffect(() => {
        setIsDebtorSelected(!!companyDebtorId);
    }, [companyDebtorId]);

    const [editingPriceLevelItem, setEditingPriceLevelItem] = useState<string>('');

    useEffect(() => {
        const formattedCartItems: CartItemReponse[] = cartItems.map((item) => ({
            companyStockDetailId: item.id,
            companyStockPricingId: item?.companyStockPricingId || '',
            quantity: item.quantity,
            discount: item.discount,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
        }));

        setValue('items', formattedCartItems);
    }, [cartItems, setValue, editingPriceLevelItem]);

    const calculateLineTotal = (item: AccountSaleCartItem) => {
        return item.unitPrice * item.quantity - item.discount;
    };

    const isInclusivePrice =
        asType === 'SALES_ORDER'
            ? watch('salesOrderInclusive') === 'Yes'
            : asType === 'QUOTATION'
              ? watch('quotationInclusive') === 'Yes'
              : watch('invoiceInclusive') === 'Yes';

    const handleSelectProduct = (product: StockDetails, companyStockPrice: CartItemPricingType | null) => {
        // if (product.hasSerialNumber) {
        //     setIsSerialNumberModalOpen(true);
        // } else {

        if (!companyStockPrice) {
            toast.error('Invalid pricing! Please choose another product.');
            return;
        }

        const inclusiveUnitPrice = companyStockPrice?.priceInclusive || 0;

        const newCartItem: AccountSaleCartItem = {
            ...product,
            quantity: 1,
            discount: 0,
            unitPrice: inclusiveUnitPrice,
            lineTotal: inclusiveUnitPrice,
            companyStockPricingId: companyStockPrice?.id,
            type: companyStockPrice?.type,
            selectedPricing: companyStockPrice,
        };

        setCartItems((prevItems) => {
            const existingItemIndex = prevItems.findIndex(
                (item) => item.id === product.id && !item.selectedSerialNumber,
            );
            if (existingItemIndex > -1) {
                toast.error('This item is already in the cart!!');
                return prevItems;
            }

            setIsProductSelectionOpen(false);
            setScannedBarcode('');
            return [...prevItems, newCartItem];
        });

        // }
    };

    // Barcode Scan

    const [scannedBarcode, setScannedBarcode] = useState<string>('');

    const handleScannedProduct = (barcode: string) => {
        setIsProductSelectionOpen(true);
        setScannedBarcode(String(barcode));
    };

    // On product Selection close
    function onProductSelectionClose() {
        setIsProductSelectionOpen(false);
        setScannedBarcode('');
    }

    // const handleSelectSerialNumber = useCallback(
    //     (serialNumber: SerialNumber, selectedProductForSerialNumber: StockDetails) => {
    //         if (selectedProductForSerialNumber) {
    //             const newCartItem: AccountSaleCartItem = {
    //                 ...selectedProductForSerialNumber,
    //                 quantity: 1,
    //                 selectedSerialNumber: serialNumber.serial,
    //                 discount: 0,
    //                 lineTotal: selectedProductForSerialNumber.unitPrice - 0,
    //                 companyStockPricingId: '',
    //             };
    //             setCartItems((prevItems) => [...prevItems, newCartItem]);
    //         }
    //     },
    //     [],
    // );

    // Price Level

    const handleSelectPriceLevel = (priceType: CartItemPricingType) => {
        if (editingPriceLevelItem) {
            setCartItems((prevItems) =>
                prevItems.map((item) => {
                    if (item.id === editingPriceLevelItem) {
                        const newUnitPrice = priceType.priceInclusive || 0;
                        return {
                            ...item,
                            companyStockPricingId: priceType.id,
                            selectedPricing: priceType,
                            unitPrice: newUnitPrice,
                            lineTotal: calculateLineTotal({
                                ...item,
                                unitPrice: newUnitPrice,
                                quantity: item.quantity,
                                discount: item.discount,
                            }),
                            type: priceType.type,
                        };
                    }
                    return item;
                }),
            );
        }
        setEditingPriceLevelItem('');
        setIsPriceLevelSelectionOpen(false);
    };

    // Cart and Discounts

    const handleCartQuantityChange = (companyStockDetailId: string, delta: number, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                if (item.id === companyStockDetailId && item.selectedSerialNumber === selectedSerialNumber) {
                    const newQuantity = Math.max(1, item.quantity + delta);
                    return {
                        ...item,
                        quantity: newQuantity,
                        lineTotal: calculateLineTotal({
                            ...item,
                            quantity: newQuantity,
                            unitPrice: item?.unitPrice || 0,
                            discount: item.discount,
                        }),
                    };
                }
                return item;
            }),
        );
    };

    const handleUpdateLineDiscount = (
        companyStockDetailId: string,
        newDiscount: number,
        selectedSerialNumber?: string,
    ) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                if (item.id === companyStockDetailId && item.selectedSerialNumber === selectedSerialNumber) {
                    const discount = Math.max(0, newDiscount);
                    return {
                        ...item,
                        discount: discount,
                        lineTotal: calculateLineTotal({
                            ...item,
                            discount: discount,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice || 0,
                        }),
                    };
                }
                return item;
            }),
        );
    };

    const handleUpdatePriceLevel = (code: string) => {
        setIsPriceLevelSelectionOpen(true);
    };

    const handleRemoveFromCart = (companyStockDetailId: string, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.filter(
                (item) => !(item.id === companyStockDetailId && item.selectedSerialNumber === selectedSerialNumber),
            ),
        );
    };

    const goodsTotal = useMemo(
        () => cartItems.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0),
        [cartItems],
    );
    const discountAmount = useMemo(() => cartItems.reduce((sum, item) => sum + item.discount, 0), [cartItems]);

    const totalUnitProductAmount = useMemo(
        () =>
            cartItems.reduce(
                (sum, item) =>
                    sum +
                    (item.unitPrice -
                        (isInclusivePrice
                            ? 0
                            : +calculateTaxDetails(
                                  item.unitPrice || 0,
                                  +item?.subCategory?.taxRate?.taxRatePercent || 0,
                              ).taxAmount.toFixed(2)) || 0),
                0,
            ),
        [cartItems],
    );

    const taxAmount = useMemo(
        () =>
            cartItems.reduce(
                (sum, item) =>
                    sum +
                    +calculateTaxDetails(
                        (item.unitPrice || 0) * item.quantity || 0,
                        +item?.subCategory?.taxRate?.taxRatePercent || 0,
                    ).taxAmount.toFixed(2),
                0,
            ),
        [cartItems],
    );

    const totalQuantity = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);

    useEffect(() => {
        const loyaltyDiscountAmount = loyaltyPointRes?.redeemableValue || 0;
        setValue('goodsTotal', +(goodsTotal - discountAmount - loyaltyDiscountAmount).toFixed(2));
        setValue('discountAmount', discountAmount);
        setValue('loyaltyDiscountAmount', loyaltyDiscountAmount);
        setValue('taxAmount', taxAmount);
        setValue('totalQuantity', totalQuantity);
    }, [goodsTotal, discountAmount, taxAmount, loyaltyPointRes?.redeemableValue, totalQuantity, setValue]);

    const cartColumns = useMemo(
        () => [
            {
                key: 'itemCode',
                label: 'Code',
                className: 'w-[120px]',
                render: (item: AccountSaleCartItem) => {
                    if (item.isNewRow) {
                        return (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-full justify-start px-2 text-xs"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsProductSelectionOpen(true);
                                }}
                            >
                                <PlusIcon /> Select Product
                            </Button>
                        );
                    }
                    return (
                        <span className="block truncate">
                            {item.itemCode} {item.selectedSerialNumber ? `(${item.selectedSerialNumber})` : ''}
                        </span>
                    );
                },
            },
            {
                key: 'description',
                label: 'Description',
                className: 'max-w-[200px] truncate',
                render: (item: AccountSaleCartItem) => item.description,
            },
            {
                key: 'stock',
                label: 'Stock',
                className: 'w-[60px] text-center',
                render: (item: AccountSaleCartItem) => {
                    const remainingStock = +item?.stockOnHand - item?.quantity;
                    return item.isNewRow ? null : (
                        <div className={`font-semibold ${remainingStock <= 5 ? 'text-red-600' : 'text-green-700'}`}>
                            {remainingStock}
                        </div>
                    );
                },
            },
            {
                key: 'companyStockPricingId',
                label: 'Price Type',
                className: 'w-[100px] text-right',
                render: (item: AccountSaleCartItem) =>
                    item.isNewRow ? null : (
                        <>
                            <div className="relative flex-grow">
                                <Input
                                    value={
                                        cartItems.find((cartItem) => cartItem.id === item.id)?.companyStockPricingId
                                            ? cartItems.find((cartItem) => cartItem.id === item.id)?.type?.name ||
                                              'Unknown'
                                            : item.type?.name || 'No Price Type'
                                    }
                                    className="border-input h-7 w-full cursor-pointer rounded-md border bg-white px-2 py-1 pr-8 text-xs"
                                    readOnly
                                    onClick={() => {
                                        setEditingPriceLevelItem(item.id);
                                        setIsPriceLevelSelectionOpen(true);
                                    }}
                                />
                                <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                            </div>
                        </>
                    ),
            },
            {
                key: 'quantity',
                label: 'Qty',
                className: 'w-[100px] text-center',
                render: (item: AccountSaleCartItem) =>
                    item.isNewRow ? (
                        <span className="h-6 w-full text-sm font-semibold">{watch('totalQuantity')}</span>
                    ) : (
                        <div className="flex items-center justify-center gap-1">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-6 w-6 bg-transparent"
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleCartQuantityChange(item.id, -1, item.selectedSerialNumber);
                                }}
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
                key: 'unitPrice',
                label: `Product Price (${isInclusivePrice ? 'in' : 'ex'}cl.)`,
                className: 'w-[80px] text-right',
                render: (item: AccountSaleCartItem) =>
                    item.isNewRow ? (
                        <span className="h-6 w-full justify-end text-sm font-semibold">
                            {currencySymbol} {totalUnitProductAmount.toFixed(2)}
                        </span>
                    ) : (
                        <Input
                            type="number"
                            value={
                                item?.unitPrice
                                    ? isInclusivePrice
                                        ? item?.unitPrice?.toFixed(2)
                                        : calculateTaxDetails(
                                              item?.unitPrice,
                                              +item?.subCategory?.taxRate?.taxRatePercent || 0,
                                          ).exclusivePrice?.toFixed(2)
                                    : 0.0
                            }
                            readOnly
                            className="h-6 w-full p-0 text-right text-xs"
                        />
                    ),
            },
            {
                key: 'discount',
                label: 'Disc.',
                className: 'w-[80px] text-right',
                render: (item: AccountSaleCartItem) => {
                    if (item.isNewRow)
                        return (
                            <span className="h-6 w-full justify-end text-sm font-semibold">
                                {currencySymbol} {discountAmount.toFixed(2)}
                            </span>
                        );

                    return (
                        <Input
                            type="number"
                            defaultValue={item.discount.toFixed(2)}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    const parsed = parseFloat(e.currentTarget.value);
                                    if (!isNaN(parsed)) {
                                        handleUpdateLineDiscount(item.id, parsed, item.selectedSerialNumber);
                                        e.currentTarget.blur();
                                    }
                                }
                            }}
                            onBlur={(e) => {
                                const parsed = parseFloat(e.target.value);
                                if (!isNaN(parsed)) {
                                    handleUpdateLineDiscount(item.id, parsed, item.selectedSerialNumber);
                                }
                            }}
                            step="0.01"
                            className="h-6 w-full p-0 text-right text-xs"
                        />
                    );
                },
            },
            {
                key: 'lineTotal',
                label: 'Total',
                className: 'w-[80px] text-right font-semibold',
                render: (item: AccountSaleCartItem) =>
                    item.isNewRow ? (
                        <span className="h-6 w-full justify-end text-sm font-semibold">
                            {currencySymbol}{' '}
                            {(isInclusivePrice
                                ? watch('goodsTotal')
                                : (watch('goodsTotal') - taxAmount || 0)?.toFixed(2)) || '0.00'}
                        </span>
                    ) : (
                        `${(isInclusivePrice
                            ? item.lineTotal
                            : calculateTaxDetails(
                                  item.lineTotal + (item.discount || 0),
                                  +item?.subCategory?.taxRate?.taxRatePercent || 0,
                              ).exclusivePrice - item.discount
                        ).toFixed(2)}`
                    ),
            },
            {
                key: 'delete',
                label: 'Delete',
                className: 'w-[60px] text-center',
                render: (item: AccountSaleCartItem) =>
                    item.isNewRow ? null : (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-700"
                            onClick={(e) => {
                                e.preventDefault();
                                handleRemoveFromCart(item.id, item.selectedSerialNumber);
                            }}
                        >
                            <Trash2Icon className="h-4 w-4" />
                            <span className="sr-only">Remove item</span>
                        </Button>
                    ),
            },
        ],
        [
            handleCartQuantityChange,
            handleRemoveFromCart,
            handleUpdateLineDiscount,
            handleUpdatePriceLevel,
            watch,
            totalUnitProductAmount,
            discountAmount,
        ],
    );

    const displayCartItems = useMemo(() => {
        if (isDebtorSelected) {
            return [
                ...cartItems,
                {
                    id: '',
                    description: '',
                    barcode: '',
                    supplierCode: '',
                    onhand: 0,
                    unitPrice: 0,
                    hasSerialNumber: false,
                    quantity: 0,
                    discount: 0,
                    lineTotal: 0,
                    isNewRow: true,
                },
            ];
        }
        return cartItems;
    }, [cartItems, isDebtorSelected]);

    const resetFormAndStatesAfterSubmission = (form: UseFormReturn<AnyAccountSale>) => {
        form.reset();
        setIsDebtorSelected(false);
        setSelectedDebtor(null);
        setCartItems([]);
        setSelectedRep(null);
        setASInvoiceCount(asInvoiceCount + 1);
        setSupervisorDetails(null);
        setLoyaltyPointRes(null);
    };

    function onSubmit(values: AnyAccountSale) {
        if (!selectedDebtor) return;

        const cleanedPayload: Partial<AnyAccountSale> = cleanDataPayload(values);

        if ('invoiceDate' in values) {
            const asValues = cleanedPayload as AccountSaleCreateSchema;
            createAccountSale(
                {
                    ...asValues,
                    ...(loyaltyPointRes?.loyaltyCardNumber
                        ? { loyaltyCardNumber: loyaltyPointRes?.loyaltyCardNumber }
                        : {}),
                    ...(loyaltyPointRes ? { loyaltyDiscountAmount: loyaltyPointRes?.redeemableValue } : {}),
                    ...(supervisorDetails ? { approvedById: supervisorDetails?.id } : {}),
                },
                {
                    onSuccess: async (data) => {
                        if (data.success) {
                            toast.success('Account Sale created successfully');
                            if (isOnline) {
                                setPrintData({
                                    accountSales: data.data,
                                    cartItems: data.data.DebtorInvoicingOrderItems,
                                    accountNumber: data.data.CompanyDebtor.accountNumber,
                                });
                            } else {
                                // Offline Print data

                                setPrintData({
                                    accountSales: asValues,
                                    cartItems: cartItems.map((item) => {
                                        const {
                                            quantity,
                                            discount,
                                            unitPrice,
                                            companyStockPricingId,
                                            type,
                                            selectedPricing,
                                            ...product
                                        } = item;
                                        return {
                                            quantity,
                                            discount,
                                            unitPrice,
                                            lineTotal: item?.unitPrice * item.quantity - item.discount || 0,
                                            companyStockPricingId,
                                            type: item?.type,
                                            selectedPricing,
                                            CompanyStockDetail: product,
                                        };
                                    }),
                                    accountNumber: selectedDebtor?.accountNumber,
                                });

                                // Saving data to indexedDB

                                const offlineAccountSalesData = (await getDBData(
                                    getIDBKey(apiUrls.accountSales),
                                )) as GetAccountSaleResponse;

                                const offlineAccountSale: AccountSalesDetails = {
                                    ...(cleanedPayload as AccountSaleCreateSchema),
                                    CompanyDebtor: selectedDebtor,
                                    outstandingAmount: values.goodsTotal,
                                    id: generateUUIDForData(),
                                    DebtorInvoicingOrderItems: cartItems.map((item) => {
                                        const {
                                            quantity,
                                            discount,
                                            unitPrice,
                                            companyStockPricingId,
                                            type,
                                            selectedPricing,
                                            ...product
                                        } = item;
                                        return {
                                            quantity,
                                            discount,
                                            unitPrice,
                                            lineTotal: item?.unitPrice * item.quantity - item.discount || 0,
                                            companyStockPricingId,
                                            type: item?.type,
                                            selectedPricing,
                                            CompanyStockDetail: product,
                                        };
                                    }),
                                    createdAt: asValues.invoiceDate,
                                    notSynced: true,
                                    ...(selectedRep ? { representativeId: selectedRep.id } : {}),
                                    ...(selectedRep ? { SalesRepresentative: selectedRep } : {}),
                                };

                                const updateOfflineAccountSalesData: GetAccountSaleResponse = {
                                    success: true,
                                    message: 'Account Sale created successfully',
                                    data: {
                                        rows: [offlineAccountSale, ...offlineAccountSalesData.data.rows],
                                        count: offlineAccountSalesData?.data?.count + 1,
                                    },
                                };

                                await setDBData(getIDBKey(apiUrls.accountSales), updateOfflineAccountSalesData);
                                queryClient.setQueryData(
                                    [getIDBKey(apiUrls.accountSales), false],
                                    updateOfflineAccountSalesData,
                                );

                                // Stock Update
                                const offlineStockDetailsData = (await getDBData(
                                    getIDBKey(apiUrls.stocks),
                                )) as CompanyStockDetailsListResponse;

                                const updatedStockDetailsData: CompanyStockDetailsListResponse = {
                                    ...offlineStockDetailsData,
                                    data: {
                                        count: offlineStockDetailsData?.data?.count,
                                        rows: offlineStockDetailsData?.data?.rows?.map((row) => {
                                            const cartItem = (cleanedPayload as AccountSaleCreateSchema).items.find(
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
                            resetFormAndStatesAfterSubmission(form);
                        } else {
                            toast.error('Account Sales creation failed');
                        }
                    },
                    onError: (error) => {
                        // @ts-ignore
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    },
                },
            );
        }

        if ('salesOrderDate' in values) {
            const soValues = cleanedPayload as SaleOrderCreateSchema;
            createSaleOrder(
                { ...soValues, ...(supervisorDetails ? { approvedById: supervisorDetails?.id } : {}) },
                {
                    onSuccess: async (data) => {
                        if (data.success) {
                            toast.success('Sale order created successfully');
                            setPrintData({
                                accountSales: data.data,
                                cartItems: data.data.salesOrderItems,
                                accountNumber: data.data.CompanyDebtor.accountNumber,
                            });
                            resetFormAndStatesAfterSubmission(form);
                        } else {
                            toast.error('Sale order creation failed');
                        }
                    },
                    onError: (error) => {
                        // @ts-ignore
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    },
                },
            );
        }

        if ('quotationDate' in values) {
            const pqValues = cleanedPayload as QuotationCreateSchema;
            createQuotation(
                {
                    ...pqValues,
                    ...(supervisorDetails ? { approvedById: supervisorDetails?.id } : {}),
                } as QuotationCreateSchema,
                {
                    onSuccess: async (data) => {
                        if (data.success) {
                            toast.success('Price Quotations created successfully');
                            setPrintData({
                                accountSales: data.data,
                                cartItems: data.data.priceQuotationItems,
                                accountNumber: data.data.CompanyDebtor.accountNumber,
                            });
                            resetFormAndStatesAfterSubmission(form);
                        } else {
                            toast.error('Price Quotations creation failed');
                        }
                    },
                    onError: (error) => {
                        // @ts-ignore
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    },
                },
            );
        }
    }

    const handleShowHints = () => {
        console.log('Show Hints clicked for account sales');
    };

    const handleAccept = () => {
        handleSubmit(onSubmit)();
    };

    // Promotions

    const [isApplyPromotionOpen, setIsApplyPromotionOpen] = useState(false);
    const [appliedPromotion, setAppliedPromotion] = useState<AppliedPromotionDetails | null>(null);
    const [appliedPromotionDiscount, setAppliedPromotionDiscount] = useState<number | 0>(0);

    function handleApplyPromotion(appliedPromo: AppliedPromotionDetails) {
        setAppliedPromotion(appliedPromo);
        setAppliedPromotionDiscount(6);
    }

    useEffect(() => {
        if (!appliedPromotion) {
            setAppliedPromotionDiscount(0);
        }
    }, [appliedPromotion]);

    return (
        <PageLoader isLoading={isAccountSalePending || isQuotationPending || isSaleOrderPending}>
            <div className="flex flex-col bg-gray-100">
                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
                        <InvoiceDetailsForm
                            control={control}
                            setValue={setValue}
                            selectedDebtor={selectedDebtor}
                            setSelectedDebtor={setSelectedDebtor}
                            isOnline={isOnline}
                            onSelectRep={(rep) => setSelectedRep(rep)}
                            selectedRep={selectedRep}
                            asType={asType}
                            setASType={setASType}
                            isEmptyCart={cartItems.length !== 0}
                            isInclusivePrice={isInclusivePrice}
                        >
                            {selectedDebtor && isOnline && asType === 'INVOICE' && goodsTotal !== 0 && (
                                <div className="flex flex-col items-end">
                                    {loyaltyPointRes ? (
                                        <div className="flex !h-max items-center gap-2">
                                            <div className="w-28 shrink-0 text-xs"></div>

                                            <div className="mt-2 flex w-full items-center justify-end">
                                                <Badge className="gap-2 bg-green-600 text-xs">
                                                    {loyaltyPointRes?.redeemPointsApplied} point
                                                    {loyaltyPointRes?.redeemPointsApplied <= 1 ? '' : 's'} redeemed
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => setLoyaltyPointRes(null)}
                                                        className="h-max w-max !p-0 text-red-700 hover:bg-transparent"
                                                    >
                                                        <X size="sm" />
                                                    </Button>
                                                </Badge>
                                            </div>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="link"
                                            className="!px-0 text-xs"
                                            onClick={(e) => setIsLoyaltyRedemptionOpen(true)}
                                        >
                                            Redeem Loyalty Points?
                                        </Button>
                                    )}

                                    {appliedPromotion ? (
                                        <div className="flex !h-max items-center gap-2">
                                            <div className="w-28 shrink-0 text-xs"></div>

                                            <div className="mt-2 flex w-full items-center justify-end">
                                                <Badge className="gap-2 bg-green-600 text-xs">
                                                    {appliedPromotion?.promotion?.promotionDescription} (
                                                    {appliedPromotion?.promotion?.promotionBatchCode})
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => setAppliedPromotion(null)}
                                                        className="h-max w-max !p-0 text-red-700 hover:bg-transparent"
                                                    >
                                                        <X size="sm" />
                                                    </Button>
                                                </Badge>
                                            </div>
                                        </div>
                                    ) : (
                                        <Button
                                            type="button"
                                            variant="link"
                                            className="!px-0 text-xs"
                                            onClick={(e) => setIsApplyPromotionOpen(true)}
                                        >
                                            Apply Promotion
                                        </Button>
                                    )}
                                </div>
                            )}
                        </InvoiceDetailsForm>

                        <div className="mt-4 flex-1 overflow-hidden">
                            <div className="h-full overflow-y-auto">
                                <FormField
                                    control={form.control}
                                    name="items"
                                    render={({ fieldState }) => {
                                        const itemError =
                                            fieldState.error && Array.isArray(fieldState.error)
                                                ? fieldState.error
                                                : null;

                                        return (
                                            <ListOnlyTable
                                                columns={cartColumns}
                                                data={displayCartItems}
                                                staticTable={true}
                                                itemError={itemError}
                                            />
                                        );
                                    }}
                                />
                            </div>

                            {/* Display cart items validation error */}
                            {errors.items && (
                                <div className="px-4 py-2">
                                    <p className="text-xs text-red-500">{errors.items.message}</p>
                                </div>
                            )}
                        </div>

                        <AcceptHintActions onShowHints={handleShowHints} onAccept={handleAccept} />
                    </form>
                </Form>

                {isProductSelectionOpen && (
                    <ProductSelection
                        isOpen={isProductSelectionOpen}
                        onClose={onProductSelectionClose}
                        onSelectProduct={handleSelectProduct}
                        companyDebtorId={companyDebtorId}
                        key={companyDebtorId || ''}
                        isOnline={isOnline}
                        isEmptyStockValidation={true}
                        scannedBarcode={scannedBarcode}
                        setScannedBarcode={setScannedBarcode}
                        // onSelectSerialNumber={handleSelectSerialNumber}
                        // isSerialNumberOpen={isSerialNumberModalOpen}
                        // setIsSerialNumberOpen={setIsSerialNumberModalOpen}
                    />
                )}

                {printData && <AccountSalesInvoiceDialog printData={printData} onClose={() => setPrintData(null)} />}

                {isPriceLevelSelectionOpen && editingPriceLevelItem && (
                    <PriceLevelDialog
                        isOpen={isPriceLevelSelectionOpen}
                        onClose={() => {
                            setIsPriceLevelSelectionOpen(false);
                            setEditingPriceLevelItem('');
                        }}
                        onSelectPriceLevel={handleSelectPriceLevel}
                        companyStockDetailId={editingPriceLevelItem}
                        isOnline={isOnline}
                    />
                )}

                {isInventoryZero && !supervisorDetails && (
                    <SupervisorLogin
                        open={isInventoryZero}
                        onClose={() => setIsInventoryZero(false)}
                        onSuccess={(user) => setSupervisorDetails(user)}
                    />
                )}

                {selectedDebtor && <BarcodeScanner onScan={handleScannedProduct} active={true} />}

                {isLoyaltyRedemptionOpen && asType === 'INVOICE' && selectedDebtor && goodsTotal !== 0 && (
                    <LoyaltyPointsRedemption
                        open={isLoyaltyRedemptionOpen}
                        onClose={() => setIsLoyaltyRedemptionOpen(false)}
                        debtorId={selectedDebtor?.id}
                        totalAmount={watch('goodsTotal')}
                        onApply={(val) => setLoyaltyPointRes(val)}
                        saleType="ACCOUNT_SALE"
                    />
                )}

                {isApplyPromotionOpen && goodsTotal !== 0 && cartItems?.length !== 0 && (
                    <PromotionDialog
                        isOpen={isApplyPromotionOpen}
                        onClose={() => setIsApplyPromotionOpen(false)}
                        onApplyPromotion={handleApplyPromotion}
                        cartItems={cartItems?.map((item) => ({
                            companyStockDetailId: item.id,
                            quantity: item.quantity,
                        }))}
                    />
                )}
            </div>
        </PageLoader>
    );
};

export default AccountSales;
