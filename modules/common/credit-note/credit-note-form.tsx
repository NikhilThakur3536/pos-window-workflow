import React, { useState, useMemo, useEffect, useRef } from 'react';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import CreditNoteDetailsForm from './credit-note-details-form';
import { useForm, UseFormReturn, type SubmitErrorHandler } from 'react-hook-form';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { ListOnlyTable } from '@/components/list-only-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Form } from '@/components/ui/form';
import { ArrowLeft, ChevronDown, MinusIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { ProductSelection } from '../hoc/product-selection';
// import { SerialNumber } from '../cash-sales/cash-sales-types';
import { PriceLevelDialog } from '../hoc/price-level-dialog';
import { toast } from 'sonner';
import moment from 'moment-timezone';
import BarcodeScanner from '../hoc/bar-code-scanner';

import {
    CreditNoteCartItem,
    useCreateCreditNote,
    CartItemReponse,
    CreditNotesDetails,
    GetCreditNoteResponse,
    creditNoteCreateSchema,
    CreditNoteCreateSchema,
    CreditNoteInvoiceType,
} from '@/api-queries/credit-note';

import { CompanyStockDetailsListResponse, StockDetails } from '@/api-queries/company/stock-details';
import { CartItemPricingType } from '@/api-queries/point-of-sale';
import CreditNoteInvoiceDialog from './invoice/invoice-dialog';
import { useAuthUser } from '@/stores/auth-user.store';
import { useNetworkStore } from '@/stores/network.store';
import { useInvoiceCountState } from '@/stores/invoice-count.store';
import { getDBData, setDBData } from '@/offline/db';
import { cleanDataPayload, generateUUIDForData, getIDBKey } from '@/utils/helpers';
import { apiUrls } from '@/api-queries';
import { CompanyCreditor } from '@/types';
import { SalesRepresentativeDetails } from '@/api-queries/sales-representatives';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { useQueryClient } from '@tanstack/react-query';
import {
    AccountSaleInvoiceItem,
    AccountSalesDetails,
    getDisplayQuantity,
    isFreeInvoiceLine,
} from '@/api-queries/point-of-sale/account-sales/account-sales';
import {
    useReturnPreview,
    toReturnPreviewItems,
    getReturnPreviewCreditAmount,
    ReturnPreviewItem,
    ReturnPreviewItemInput,
    ReturnPreviewResponse,
} from '@/api-queries/credit-note-price-mismatch';
import { COLOR_CODES_FOR_INVOICE_FORMS } from '@/lib/constant';

// returnPreview (the authority for remaining returnable units) is an online-only endpoint.
// A loyalty account sale cannot be credited offline because its point reversal is computed
// by the central backend, so the operator is told instead of queueing a document that would
// later be rejected during sync.
const LOYALTY_OFFLINE_MESSAGE =
    'Credit notes for loyalty account sales require an online connection. Please reconnect and try again.';

const isLoyaltyAccountSale = (sale: AccountSalesDetails | null): boolean =>
    !!sale && (Number(sale.loyaltyDiscountAmount || 0) > 0 || !!sale.loyaltySummary);

// A cart row is identified by its original invoice line id when it came from an account
// sale (paid and free rows can share the same CompanyStockDetail.id), falling back to the
// stock id for manually added rows.
const getCartRowKey = (item: { originalInvoiceItemId?: string; id?: string }): string =>
    item?.originalInvoiceItemId || item?.id || '';

// react-hook-form nests field errors (an `items` error is an array of per-row errors).
// Walk the tree to surface the first real message with its path, so a blocked submit is
// never silent and the offending field is obvious.
const findFirstError = (errors: unknown, prefix = ''): { path: string; message: string } | undefined => {
    if (!errors) return undefined;
    if (Array.isArray(errors)) {
        for (let index = 0; index < errors.length; index += 1) {
            const found = findFirstError(errors[index], prefix ? `${prefix}.${index}` : String(index));
            if (found) return found;
        }
        return undefined;
    }
    if (typeof errors === 'object') {
        const record = errors as Record<string, unknown>;
        if (typeof record.message === 'string' && record.message) {
            return { path: prefix, message: record.message };
        }
        for (const key of Object.keys(record)) {
            if (key === 'type' || key === 'ref') continue;
            const found = findFirstError(record[key], prefix ? `${prefix}.${key}` : key);
            if (found) return found;
        }
    }
    return undefined;
};

const CreditNoteForm = ({ onClose }: { onClose: () => void }) => {
    const queryClient = useQueryClient();

    const isOnline = useNetworkStore((state) => state?.online);
    const { cnInvoiceCount, setCNInvoiceCount } = useInvoiceCountState();

    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const { mutate: createCreditNote, isPending } = useCreateCreditNote(isOnline);

    const form = useForm<CreditNoteCreateSchema>({
        resolver: zodResolver(creditNoteCreateSchema),
        defaultValues: {
            companyDebtorId: '',
            name: '',
            address: '',
            telephone: '',
            email: '',
            taxNumber: 0,
            documentGpPercentage: 0,
            goodsTotal: 0,
            discountAmount: 0,
            originalDocumentId: '',
            orderNumber: '',
            taxAmount: 0,
            totalQuantity: 0,
            timezone: moment.tz.guess(),
            items: [],
            creditNoteDate: new Date().toISOString().split('T')[0],
            creditNoteNumber: '',
            creditNoteInclusive: 'Yes',
        },
    });

    const {
        handleSubmit,
        control,
        setValue,
        watch,
        formState: { errors },
    } = form;

    const [cartItems, setCartItems] = useState<CreditNoteCartItem[]>([]);
    // console.log("cart items",cartItems)

    // returnPreview is the authority for the returnable lines: remaining quantity per line,
    // the values to display and the net credit amount. `quoteCreditAmount` is that amount.
    const returnPreviewMut = useReturnPreview();
    const [quoteCreditAmount, setQuoteCreditAmount] = useState<number | null>(null);
    // Signature (line ids + quantities) of the last quote request, so a state change that
    // does not alter the selection never re-quotes. `isInitialQuotePendingRef` suppresses the
    // change-effect while the initial all-lines quote is still in flight.
    const lastQuotedSignatureRef = useRef<string | null>(null);
    const isInitialQuotePendingRef = useRef(false);
    // Set when the backend answers NO_RETURNABLE_QUANTITY (HTTP 409): the invoice is already
    // fully credited, so nothing may be submitted for it.
    const noReturnableQuantityRef = useRef(false);
    const handleReturnQuoteError = (error: unknown, fallback: string): boolean => {
        const response = (error as { response?: { status?: number; data?: { message?: string; code?: string } } })
            ?.response;
        toast.error(response?.data?.message || fallback);
        if (response?.status === 409 && response?.data?.code === 'NO_RETURNABLE_QUANTITY') {
            noReturnableQuantityRef.current = true;
            setCartItems([]);
            setQuoteCreditAmount(null);
            return true;
        }
        return false;
    };

    // Stable idempotency key: generated on the first submit attempt and reused for every
    // retry of the same credit note, so the backend never posts a duplicate. Cleared once
    // the note is created or the source invoice changes.
    const clientDocumentIdRef = useRef('');

    // ----------------- Modals Start -----------------

    const [isProductSelectionOpen, setIsProductSelectionOpen] = useState(false);
    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);

    const [selectedDebtor, setSelectedDebtor] = useState<CompanyCreditor | null>(null);
    const [selectedAccountSale, setSelectedAccountSale] = useState<AccountSalesDetails | null>(null);
    const [selectedRep, setSelectedRep] = useState<SalesRepresentativeDetails | null>(null);
    const [isDebtorSelected, setIsDebtorSelected] = useState(false);
    const [isPriceLevelSelectionOpen, setIsPriceLevelSelectionOpen] = useState(false);

    // console.log("selecteddebtor sale invoice",selectedAccountSale)

    const [printData, setPrintData] = useState<CreditNoteInvoiceType | null>(null);

    // ----------------- Modals End -----------------

    const companyDebtorId = watch('companyDebtorId');

    useEffect(() => {
        setIsDebtorSelected(!!companyDebtorId);
    }, [companyDebtorId]);

    useEffect(() => {
        if (selectedAccountSale) {
            form.setValue('originalDocumentId', selectedAccountSale.id);
        } else {
            form.setValue('originalDocumentId', undefined);
        }
    }, [selectedAccountSale]);

    const [editingPriceLevelItem, setEditingPriceLevelItem] = useState<string>('');

    useEffect(() => {
        // Only the rows still in the cart (quantity > 0) are returned. Free reward rows
        // always keep price / discount / line value at zero and carry the original invoice
        // line id so the backend can restore exactly the right stock.
        const formattedCartItems: CartItemReponse[] = cartItems
            .filter((item) => item.quantity > 0)
            .map((item) => ({
                // The return quote resolves the stock id per line; fall back to the row's
                // stock id for manually added lines.
                companyStockDetailId: item.companyStockDetailId || item.id,
                // Omit an empty pricing id (free reward returns have none) so the payload
                // never sends an empty string the backend would reject.
                ...(item?.companyStockPricingId ? { companyStockPricingId: item.companyStockPricingId } : {}),
                companyTaxRateId: item?.companyTaxRateId ?? null,
                taxRateId: item?.taxRateId ?? item?.companyTaxRateId ?? null,
                quantity: item.quantity,
                discount: item.isFree ? 0 : item.discount,
                unitPrice: item.isFree ? 0 : item.unitPrice,
                lineTotal: item.isFree ? 0 : item.lineTotal,
                ...(item.originalInvoiceItemId ? { originalInvoiceItemId: item.originalInvoiceItemId } : {}),
                // Only controlled disposition lines carry these; the API echoes null otherwise.
                ...(item.stockDispositionId ? { stockDispositionId: item.stockDispositionId } : {}),
                ...(typeof item.stockDispositionVersion === 'number'
                    ? { stockDispositionVersion: item.stockDispositionVersion }
                    : {}),
            }));

        setValue('items', formattedCartItems);
    }, [cartItems, setValue, editingPriceLevelItem]);

    const calculateLineTotal = (item: CreditNoteCartItem) => {
        return item.unitPrice * item.quantity - item.discount;
    };

    // Stable signature of the current selection: the original invoice line id plus the
    // requested quantity, sorted so key order can never make two identical selections differ.
    const buildSelectionSignature = (rows: CreditNoteCartItem[]): string =>
        JSON.stringify(
            rows
                .filter((row) => row.quantity > 0 && row.originalInvoiceItemId)
                .map((row) => ({
                    originalInvoiceItemId: row.originalInvoiceItemId as string,
                    quantity: row.quantity,
                }))
                .sort((a, b) => a.originalInvoiceItemId.localeCompare(b.originalInvoiceItemId)),
        );

    // Builds the cart from the return quote. The quote is the authority for which lines are
    // still returnable (a fully returned line is absent), for the maximum quantity
    // (`remainingQuantityBeforeReturn`) and for the values (unitPrice / lineTotal / ids).
    // Invoice data is merged back in only for display fields (code, description, price type)
    // and for free reward lines, which stay visible with their physical quantity at zero.
    const buildRowsFromQuote = (
        data: ReturnPreviewResponse['data'],
        invoice: AccountSalesDetails,
    ): CreditNoteCartItem[] => {
        const invoiceById = new Map<string, AccountSaleInvoiceItem>();
        (invoice.DebtorInvoicingOrderItems ?? []).forEach((line) => {
            const id = line.id ?? line.debtorInvoicingOrderItemId;
            if (id) invoiceById.set(id, line);
        });

        return toReturnPreviewItems(data)
            .filter((quoteItem) => {
                if (!quoteItem.originalInvoiceItemId) return false;
                const remaining = Number(quoteItem.remainingQuantityBeforeReturn ?? quoteItem.quantity ?? 0);
                return remaining > 0;
            })
            .map((quoteItem) => {
                const originalInvoiceItemId = quoteItem.originalInvoiceItemId as string;
                const invoiceLine = invoiceById.get(originalInvoiceItemId);
                const isFree = quoteItem.isFree ?? (invoiceLine ? isFreeInvoiceLine(invoiceLine) : false);
                const remaining = Number(quoteItem.remainingQuantityBeforeReturn ?? quoteItem.quantity ?? 0);
                const quantity = Math.max(1, Math.floor(remaining));
                const stock = invoiceLine?.CompanyStockDetail;
                const unitPrice = isFree ? 0 : Number(quoteItem.unitPrice ?? invoiceLine?.unitPrice ?? 0);
                const lineTotal = isFree ? 0 : Number(quoteItem.lineTotal ?? unitPrice * quantity);
                const taxId = quoteItem.companyTaxRateId ?? quoteItem.taxRateId ?? invoiceLine?.taxRateId ?? '';
                return {
                    ...(stock ?? ({} as StockDetails)),
                    id: quoteItem.companyStockDetailId || stock?.id || '',
                    companyStockDetailId: quoteItem.companyStockDetailId || stock?.id || '',
                    originalInvoiceItemId,
                    isFree,
                    freeQuantity: invoiceLine ? Number(invoiceLine.freeQuantity || 0) : undefined,
                    paidQuantity: invoiceLine
                        ? typeof invoiceLine.paidQuantity === 'number'
                            ? invoiceLine.paidQuantity
                            : Number(invoiceLine.quantity || 0)
                        : undefined,
                    displayQuantity: invoiceLine ? getDisplayQuantity(invoiceLine) : remaining,
                    maxReturnableQuantity: remaining,
                    unitPrice,
                    quantity,
                    discount: isFree ? 0 : Number(quoteItem.discount ?? invoiceLine?.discount ?? 0),
                    lineTotal,
                    companyStockPricingId:
                        quoteItem.companyStockPricingId ||
                        invoiceLine?.companyStockPricingId ||
                        invoiceLine?.selectedPricing?.id ||
                        '',
                    companyTaxRateId: taxId,
                    taxRateId: taxId,
                    type: { name: invoiceLine?.selectedPricing?.type?.name || 'No Price' },
                    stockDispositionId: invoiceLine?.stockDispositionId,
                    stockDispositionVersion: invoiceLine?.stockDispositionVersion,
                } as CreditNoteCartItem;
            });
    };

    // Applies a re-quote to the existing rows. Quantities are left untouched (the operator
    // just changed them) - only the backend-owned values and the credit amount are updated.
    const applyQuoteValues = (data: ReturnPreviewResponse['data']) => {
        const byId = new Map<string, ReturnPreviewItem>();
        toReturnPreviewItems(data).forEach((quoteItem) => {
            if (quoteItem.originalInvoiceItemId) byId.set(quoteItem.originalInvoiceItemId, quoteItem);
        });

        setCartItems((prevItems) =>
            prevItems.map((row) => {
                const quoteItem = byId.get(getCartRowKey(row));
                if (!quoteItem) return row;
                const isFree = !!row.isFree;
                const unitPrice = isFree ? 0 : Number(quoteItem.unitPrice ?? row.unitPrice ?? 0);
                const lineTotal = isFree ? 0 : Number(quoteItem.lineTotal ?? unitPrice * row.quantity);
                const remaining = Number(quoteItem.remainingQuantityBeforeReturn ?? row.maxReturnableQuantity ?? 0);
                const taxId = quoteItem.companyTaxRateId ?? quoteItem.taxRateId ?? row.companyTaxRateId ?? '';
                return {
                    ...row,
                    unitPrice,
                    lineTotal,
                    discount: isFree ? 0 : Number(quoteItem.discount ?? row.discount ?? 0),
                    maxReturnableQuantity: remaining > 0 ? remaining : row.maxReturnableQuantity,
                    companyStockDetailId: quoteItem.companyStockDetailId || row.companyStockDetailId,
                    companyStockPricingId: quoteItem.companyStockPricingId || row.companyStockPricingId,
                    companyTaxRateId: taxId,
                    taxRateId: taxId,
                };
            }),
        );

        const credit = getReturnPreviewCreditAmount(data);
        if (credit !== undefined) setQuoteCreditAmount(credit);
    };

    const handleSelectProduct = (
        product: StockDetails,
        companyStockPrice: CartItemPricingType | null,
        scannedBaseQuantity = 1,
    ) => {
        // if (product.hasSerialNumber) {
        //     setIsSerialNumberModalOpen(true);
        // } else {

        if (
            selectedAccountSale &&
            !selectedAccountSale.DebtorInvoicingOrderItems?.some(
                (item) => item.CompanyStockDetail.id === product.id,
            )
        ) {
            toast.error('Credit note items must come from the selected account sale.');
            return;
        }

        if (!companyStockPrice) {
            toast.error('Invalid pricing! Please choose another product.');
            return;
        }

        const quantity = Math.max(1, Number(scannedBaseQuantity) || 1);

        const newCartItem: CreditNoteCartItem = {
            ...product,
            quantity,
            discount: 0,
            unitPrice: companyStockPrice?.priceInclusive || 0,
            lineTotal: (companyStockPrice?.priceInclusive || 0) * quantity,
            companyStockPricingId: companyStockPrice?.id,
            type: companyStockPrice?.type,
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

    // const handleSelectSerialNumber = useCallback(
    //     (serialNumber: SerialNumber, selectedProductForSerialNumber: StockDetails) => {
    //         if (selectedProductForSerialNumber) {
    //             const newCartItem: CreditNoteCartItem = {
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
                    // Free reward rows keep their zero value; the price level never applies.
                    if (getCartRowKey(item) === editingPriceLevelItem && !item.isFree) {
                        const newUnitPrice = priceType.priceInclusive || 0;
                        return {
                            ...item,
                            companyStockPricingId: priceType.id,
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

    // Cart and Discounts

    // const handleCartQuantityChange = (companyStockDetailId: string, delta: number, selectedSerialNumber?: string) => {
    //     setCartItems((prevItems) =>
    //         prevItems.map((item) => {
    //             if (item.id === companyStockDetailId && item.selectedSerialNumber === selectedSerialNumber) {
    //                 const newQuantity = Math.max(1, item.quantity + delta);
    //                 return {
    //                     ...item,
    //                     quantity: newQuantity,
    //                     lineTotal: calculateLineTotal({
    //                         ...item,
    //                         quantity: newQuantity,
    //                         unitPrice: item?.unitPrice || 0,
    //                         discount: item.discount,
    //                     }),
    //                 };
    //             }
    //             return item;
    //         }),
    //     );
    // };

    const handleCartQuantityChange = (rowKey: string, newQuantity: number, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                if (getCartRowKey(item) === rowKey && item.selectedSerialNumber === selectedSerialNumber) {
                    let quantity = isNaN(newQuantity) ? 1 : Math.max(1, Math.floor(newQuantity));

                    // Cap the return at the physical units on the original invoice line.
                    // For a free reward row that cap is freeQuantity (its paid quantity is 0).
                    const maxAllowed = item.maxReturnableQuantity;
                    if (maxAllowed !== undefined && quantity > maxAllowed) {
                        toast.error('Max limit reached');
                        quantity = maxAllowed;
                    }

                    return {
                        ...item,
                        quantity,
                        lineTotal: calculateLineTotal({
                            ...item,
                            quantity,
                            unitPrice: item?.unitPrice || 0,
                            discount: item.discount,
                        }),
                    };
                }
                return item;
            }),
        );
    };

function QuantityCell({
    value,
    onCommit,
}: {
    value: number;
    onCommit: (newValue: number) => void;
}) {
    const [localValue, setLocalValue] = useState(String(value));

    useEffect(() => {
        setLocalValue(String(value));
    }, [value]);

    return (
        <Input
            type="number"
            min={1}
            value={localValue}
            onChange={(e) => setLocalValue(e.target.value)}
            onBlur={() => {
                const parsed = parseInt(localValue, 10);
                if (isNaN(parsed) || parsed <= 0) {
                    setLocalValue(String(value)); // revert to last valid value
                } else {
                    onCommit(parsed);
                }
            }}
            onKeyDown={(e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    (e.target as HTMLInputElement).blur();
                }
            }}
            className="h-6 w-10 p-0 text-center text-xs"
        />
    );
}

    const handleCartPriceChange = (rowKey: string, price: number) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                // Free reward rows are locked at zero value.
                if (getCartRowKey(item) === rowKey && !item.isFree) {
                    const newPrice = isNaN(price) ? 0 : price;
                    return {
                        ...item,
                        unitPrice: newPrice,
                        lineTotal: calculateLineTotal({
                            ...item,
                            unitPrice: newPrice,
                            discount: item.discount,
                        }),
                    };
                }
                return item;
            }),
        );
    };

    const handleUpdateLineDiscount = (
        rowKey: string,
        newDiscount: number,
        selectedSerialNumber?: string,
    ) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                // Free reward rows are locked at zero value.
                if (getCartRowKey(item) === rowKey && item.selectedSerialNumber === selectedSerialNumber && !item.isFree) {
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

    const handleRemoveFromCart = (rowKey: string, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.filter(
                (item) => !(getCartRowKey(item) === rowKey && item.selectedSerialNumber === selectedSerialNumber),
            ),
        );
    };

    const goodsTotal = useMemo(
        () => cartItems.reduce((sum, item) => sum + (item.unitPrice || 0) * item.quantity, 0),
        [cartItems],
    );
    const discountAmount = useMemo(() => cartItems.reduce((sum, item) => sum + item.discount, 0), [cartItems]);
    const totalUnitProductAmount = useMemo(
        () => cartItems.reduce((sum, item) => sum + (item.unitPrice || 0), 0),
        [cartItems],
    );
    const taxAmount = useMemo(() => 0, [cartItems]);
    const totalQuantity = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);

    // Loyalty redemption on the source invoice reduced what the customer actually paid for
    // the goods. A credit note is a financial document, so its amount must reflect that net
    // value: the backend rejects a credit note whose amount ignores the original loyalty
    // discount. The gross value of the invoice lines (paid units only, free reward units are
    // always zero) is used to work out the share that belongs to the returned units.
    const invoiceLoyaltyDiscount = useMemo(
        () => Math.max(0, Number(selectedAccountSale?.loyaltyDiscountAmount || 0) || 0),
        [selectedAccountSale],
    );
    const invoiceGrossTotal = useMemo(
        () =>
            (selectedAccountSale?.DebtorInvoicingOrderItems ?? []).reduce((sum, line) => {
                if (isFreeInvoiceLine(line)) return sum;
                const paidQuantity =
                    typeof line.paidQuantity === 'number' ? line.paidQuantity : Number(line.quantity || 0);
                return sum + Number(line.unitPrice || 0) * paidQuantity;
            }, 0),
        [selectedAccountSale],
    );

    useEffect(() => {
        // The return quote is the authority for the credit total when it is available: its
        // `creditAmount` already reflects the net value of the returned units (including the
        // original loyalty redemption). Until it resolves, fall back to the local estimate,
        // netting the share of the source invoice's loyalty discount that belongs to the
        // returned units (a full return takes the whole discount, a partial return takes the
        // matching proportion of the returned gross value).
        if (quoteCreditAmount !== null) {
            setValue('goodsTotal', +Number(quoteCreditAmount).toFixed(2));
        } else {
            const loyaltyShare =
                invoiceLoyaltyDiscount > 0 && invoiceGrossTotal > 0
                    ? invoiceLoyaltyDiscount * Math.min(1, goodsTotal / invoiceGrossTotal)
                    : 0;
            setValue('goodsTotal', +(goodsTotal - discountAmount - loyaltyShare).toFixed(2));
        }
        setValue('discountAmount', discountAmount);
        setValue('taxAmount', taxAmount);
        setValue('totalQuantity', totalQuantity);
    }, [
        goodsTotal,
        discountAmount,
        taxAmount,
        totalQuantity,
        quoteCreditAmount,
        invoiceLoyaltyDiscount,
        invoiceGrossTotal,
        setValue,
    ]);

    const cartColumns = useMemo(
        () => [
            {
                key: 'itemCode',
                label: 'Code',
                className: 'w-[120px]',
                render: (item: CreditNoteCartItem) => {
                    if (item.isNewRow) {
                        return selectedAccountSale ? null : (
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
                            {item.isFree ? (
                                <span className="ml-1 rounded bg-green-100 px-1 py-0.5 text-[9px] font-bold text-green-700">
                                    FREE
                                </span>
                            ) : null}
                        </span>
                    );
                },
            },
            {
                key: 'description',
                label: 'Description',
                className: 'max-w-[200px] truncate',
                render: (item: CreditNoteCartItem) => item.description,
            },
            {
                key: 'companyStockPricingId',
                label: 'Price Type',
                className: 'w-[100px] text-right',
                render: (item: CreditNoteCartItem) =>
                    item.isNewRow ? null : (
                        <>
                            <div className="relative flex-grow">
                                <Input
                                    value={
                                        item.isFree
                                            ? 'Free'
                                            : cartItems.find(
                                                    (cartItem) => getCartRowKey(cartItem) === getCartRowKey(item),
                                                )?.companyStockPricingId
                                              ? cartItems.find(
                                                    (cartItem) => getCartRowKey(cartItem) === getCartRowKey(item),
                                                )?.type?.name || 'Unknown'
                                              : item.type?.name || 'No Price Type'
                                    }
                                    className={`border-input h-7 w-full rounded-md border bg-white px-2 py-1 pr-8 text-xs ${
                                        item.isFree ? 'cursor-not-allowed bg-muted' : 'cursor-pointer'
                                    }`}
                                    readOnly
                                    title={item.isFree ? 'Free reward line - zero value' : ''}
                                    onClick={() => {
                                        if (item.isFree) return;
                                        setEditingPriceLevelItem(getCartRowKey(item));
                                        setIsPriceLevelSelectionOpen(true);
                                    }}
                                />
                                {!item.isFree && (
                                    <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                                )}
                            </div>
                        </>
                    ),
            },
            {
    key: 'quantity',
    label: 'Qty',
    className: 'w-[100px] text-center',
    render: (item: CreditNoteCartItem) =>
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
                        handleCartQuantityChange(getCartRowKey(item), item.quantity - 1, item.selectedSerialNumber);
                    }}
                >
                    <MinusIcon className="h-3 w-3" />
                    <span className="sr-only">Decrease quantity</span>
                </Button>

                <QuantityCell
                    value={item.quantity}
                    onCommit={(newQty) =>
                        handleCartQuantityChange(getCartRowKey(item), newQty, item.selectedSerialNumber)
                    }
                />

                <Button
                    variant="outline"
                    size="icon"
                    className="h-6 w-6 bg-transparent"
                    onClick={(e) => {
                        e.preventDefault();
                        const maxAllowed = item.maxReturnableQuantity;
                        if (maxAllowed !== undefined && item.quantity >= maxAllowed) {
                            toast.error('Max limit reached');
                        } else {
                            handleCartQuantityChange(
                                getCartRowKey(item),
                                item.quantity + 1,
                                item.selectedSerialNumber,
                            );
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
                label: 'Product Price',
                className: 'w-[80px] text-right',
                render: (item: CreditNoteCartItem) =>
                    item.isNewRow ? (
                        <span className="h-6 w-full justify-end text-sm font-semibold">
                            {currencySymbol} {totalUnitProductAmount.toFixed(2)}
                        </span>
                    ) : (
                        <Input
                            type="number"
                            defaultValue={(item.isFree ? 0 : item.unitPrice).toFixed(2)}
                            step="0.01"
                            readOnly={item.isFree || !!item.stockDispositionId}
                            title={
                                item.isFree
                                    ? 'Free reward line - price is locked at zero'
                                    : item.stockDispositionId
                                      ? 'Controlled disposition price - cannot be edited'
                                      : ''
                            }
                            className={`h-6 w-full p-0 text-right text-xs ${
                                item.isFree || item.stockDispositionId ? 'bg-muted cursor-not-allowed' : ''
                            }`}
                            onBlur={(e) => {
                                if (item.isFree) return;
                                const parsed = parseFloat(e.target.value);
                                if (!isNaN(parsed)) {
                                    handleCartPriceChange(getCartRowKey(item), parsed);
                                }
                            }}
                        />
                    ),
            },
            {
                key: 'discount',
                label: 'Disc.',
                className: 'w-[80px] text-right',
                render: (item: CreditNoteCartItem) => {
                    if (item.isNewRow)
                        return (
                            <span className="h-6 w-full justify-end text-sm font-semibold">
                                {currencySymbol} {discountAmount.toFixed(2)}
                            </span>
                        );

                    return (
                        <Input
                            type="number"
                            defaultValue={(item.isFree ? 0 : item.discount).toFixed(2)}
                            readOnly={item.isFree || !!item.stockDispositionId}
                            title={
                                item.isFree
                                    ? 'Free reward line - discount is locked at zero'
                                    : item.stockDispositionId
                                      ? 'Controlled disposition price - cannot be edited'
                                      : ''
                            }
                            onBlur={(e) => {
                                if (item.isFree) return;
                                const parsed = parseFloat(e.target.value);
                                if (!isNaN(parsed)) {
                                    handleUpdateLineDiscount(getCartRowKey(item), parsed, item.selectedSerialNumber);
                                }
                            }}
                            step="0.01"
                            className={`h-6 w-full p-0 text-right text-xs ${
                                item.isFree || item.stockDispositionId ? 'bg-muted cursor-not-allowed' : ''
                            }`}
                        />
                    );
                },
            },
            {
                key: 'lineTotal',
                label: 'Total',
                className: 'w-[80px] text-right font-semibold',
                render: (item: CreditNoteCartItem) =>
                    item.isNewRow ? (
                        <span className="h-6 w-full justify-end text-sm font-semibold">
                            {currencySymbol} {watch('goodsTotal')?.toFixed(2) || '0.00'}
                        </span>
                    ) : (
                        `${(item.isFree ? 0 : item.lineTotal).toFixed(2)}`
                    ),
            },
            {
                key: 'delete',
                label: 'Delete',
                className: 'w-[60px] text-center',
                render: (item: CreditNoteCartItem) =>
                    item.isNewRow ? null : (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-700"
                            onClick={(e) => {
                                e.preventDefault();
                                handleRemoveFromCart(getCartRowKey(item), item.selectedSerialNumber);
                            }}
                        >
                            <Trash2Icon className="h-4 w-4" />
                            <span className="sr-only">Remove item</span>
                        </Button>
                    ),
            },
        ],
        [
            handleCartPriceChange,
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

    const resetFormAndStatesAfterSubmission = (form: UseFormReturn<CreditNoteCreateSchema>) => {
        form.reset();
        setIsDebtorSelected(false);
        setSelectedDebtor(null);
        setCartItems([]);
        setSelectedRep(null);
        setSelectedAccountSale(null);
        clientDocumentIdRef.current = '';
        setQuoteCreditAmount(null);
        lastQuotedSignatureRef.current = null;
        isInitialQuotePendingRef.current = false;
        setCNInvoiceCount(cnInvoiceCount + 1);
    };

    function onSubmit(values: CreditNoteCreateSchema) {
        if (!selectedDebtor) return;
        if (noReturnableQuantityRef.current) {
            toast.error('This invoice has no returnable quantity left.');
            return;
        }

        // A loyalty credit note reverses points, which only the central backend can compute.
        // Offline it would be queued and then rejected on sync, so block it and say why.
        if (!isOnline && isLoyaltyAccountSale(selectedAccountSale)) {
            toast.error(LOYALTY_OFFLINE_MESSAGE);
            return;
        }

        // Reuse the same clientDocumentId for every retry of this credit note so the
        // backend returns the original result instead of posting a duplicate.
        if (!clientDocumentIdRef.current) clientDocumentIdRef.current = generateUUIDForData();

        const cleanedPayload = cleanDataPayload({
            ...values,
            clientDocumentId: clientDocumentIdRef.current,
        });

        createCreditNote(cleanedPayload as CreditNoteCreateSchema, {
            onSuccess: async (data) => {
                if (data.success) {
                    toast.success('Credit Note created successfully');
                    // Report the actual point movement the backend applied, when it returns it.
                    const adjustment = data.data?.loyaltyAdjustment;
                    if (adjustment) {
                        const parts: string[] = [];
                        if (typeof adjustment.earnedPointsReversed === 'number')
                            parts.push(`${adjustment.earnedPointsReversed} earned points reversed`);
                        if (typeof adjustment.redeemedPointsRestored === 'number')
                            parts.push(`${adjustment.redeemedPointsRestored} redeemed points restored`);
                        if (typeof adjustment.availablePoints === 'number')
                            parts.push(`available balance ${adjustment.availablePoints}`);
                        if (parts.length) toast.info(`Loyalty: ${parts.join(', ')}`);
                    }
                    if (isOnline) {
                        setPrintData({
                            creditNote: data.data,
                            cartItems: data.data.creditNoteItems,
                            accountNumber: data.data.CompanyDebtor.accountNumber,
                        });
                    } else {
                        // Offline Print data

                        setPrintData({
                            creditNote: values,
                            cartItems: cartItems.map((item) => {
                                const { quantity, discount, unitPrice, companyStockPricingId, type, ...product } = item;
                                return {
                                    quantity,
                                    discount,
                                    unitPrice,
                                    lineTotal: item?.unitPrice * item.quantity - item.discount || 0,
                                    companyStockPricingId,
                                    stockDispositionId: item.stockDispositionId,
                                    stockDispositionVersion: item.stockDispositionVersion,
                                    type: item?.type,
                                    CompanyStockDetail: product,
                                };
                            }),
                            accountNumber: selectedDebtor?.accountNumber,
                        });

                        // Saving data to indexedDB

                        const offlineCreditNotesData = (await getDBData(
                            getIDBKey(apiUrls.creditNotes),
                        )) as GetCreditNoteResponse;

                        const offlineCreditNote: CreditNotesDetails = {
                            ...values,
                            CompanyDebtor: selectedDebtor,
                            id: generateUUIDForData(),
                            unallocatedAmount: values.goodsTotal,
                            creditNoteItems: cartItems.map((item) => {
                                const { quantity, discount, unitPrice, companyStockPricingId, type, ...product } = item;
                                return {
                                    quantity,
                                    discount,
                                    unitPrice,
                                    lineTotal: item?.unitPrice * item.quantity - item.discount || 0,
                                    companyStockPricingId,
                                    stockDispositionId: item.stockDispositionId,
                                    stockDispositionVersion: item.stockDispositionVersion,
                                    type: item?.type,
                                    CompanyStockDetail: product,
                                };
                            }),
                            createdAt: values.creditNoteDate,
                            notSynced: true,
                            ...(selectedRep ? { representativeId: selectedRep.id } : {}),
                            ...(selectedRep ? { SalesRepresentative: selectedRep } : {}),
                        };

                        const updateOfflineCreditNotesData: GetCreditNoteResponse = {
                            success: true,
                            message: 'Credit Note created successfully',
                            data: {
                                rows: [offlineCreditNote, ...offlineCreditNotesData.data.rows],
                                count: offlineCreditNotesData?.data?.count + 1,
                            },
                        };

                        await setDBData(getIDBKey(apiUrls.creditNotes), updateOfflineCreditNotesData);
                        queryClient.setQueryData([getIDBKey(apiUrls.creditNotes), false], updateOfflineCreditNotesData);

                        // Stock Update
                        const offlineStockDetailsData = (await getDBData(
                            getIDBKey(apiUrls.stocks),
                        )) as CompanyStockDetailsListResponse;

                        const updatedStockDetailsData: CompanyStockDetailsListResponse = {
                            ...offlineStockDetailsData,
                            data: {
                                count: offlineStockDetailsData?.data?.count,
                                rows: offlineStockDetailsData?.data?.rows?.map((row) => {
                                    const cartItem = values.items.find((item) => item.companyStockDetailId === row.id);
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
                    toast.error((data as any)?.message || 'Credit Note creation failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    }

    const handleShowHints = () => {
        console.log('Show Hints clicked for account sales');
    };

    // Show the first validation error instead of failing silently, so the Accept button
    // always either calls the create API or tells the user exactly what is missing.
    const onInvalid: SubmitErrorHandler<CreditNoteCreateSchema> = (formErrors) => {
        const firstError = findFirstError(formErrors);
        toast.error(
            firstError
                ? `${firstError.path ? `${firstError.path}: ` : ''}${firstError.message}`
                : 'Please complete the required fields before saving.',
        );
    };

    const submitCreditNote = handleSubmit(onSubmit, onInvalid);

    const handleAccept = () => {
        submitCreditNote();
    };

    useEffect(() => {
        // A different source invoice is a different document: start a fresh idempotency key.
        clientDocumentIdRef.current = '';

        if (selectedAccountSale) {
            setCartItems(
                selectedAccountSale.DebtorInvoicingOrderItems?.map((item) => {
                    const isFree = isFreeInvoiceLine(item);
                    const paid = typeof item.paidQuantity === 'number' ? item.paidQuantity : Number(item.quantity || 0);
                    const physical = getDisplayQuantity(item);
                    // Free units for the row. Fall back to the physical quantity when the
                    // backend flags a free line without a separate freeQuantity.
                    const free = Number(item.freeQuantity || 0) > 0 ? Number(item.freeQuantity) : isFree ? physical : 0;
                    // Free reward rows default to returning all free units; paid rows to the
                    // invoiced paid quantity. The cap is the row's physical returnable units.
                    const maxReturnableQuantity = isFree ? free : paid;
                    return {
                        ...item.CompanyStockDetail,
                        // Stable row identity: the exact original invoice line id.
                        originalInvoiceItemId: item.id ?? item.debtorInvoicingOrderItemId,
                        isFree,
                        freeQuantity: free,
                        paidQuantity: paid,
                        displayQuantity: physical,
                        maxReturnableQuantity,
                        unitPrice: isFree ? 0 : item.unitPrice,
                        quantity: isFree ? free : paid || item.quantity,
                        discount: isFree ? 0 : item.discount,
                        lineTotal: isFree ? 0 : item.lineTotal,
                        // Free reward lines may omit companyStockPricingId; fall back to the
                        // pricing snapshot so the row still passes credit-note validation.
                        companyStockPricingId: item.companyStockPricingId || item?.selectedPricing?.id || '',
                        companyTaxRateId: item?.taxRateId || '',
                        taxRateId: item?.taxRateId || '',
                        companyStockDetailId: item.CompanyStockDetail?.id || '',
                        type: { name: item?.selectedPricing?.type?.name || 'No Price' },
                        stockDispositionId: item.stockDispositionId,
                        stockDispositionVersion: item.stockDispositionVersion,
                    };
                }),
            );
        } else {
            setCartItems([]);
        }
    }, [selectedAccountSale]);

    // Initial quote: ask for every remaining returnable line (no items) so the operator
    // starts from what can actually be returned, not from the original invoiced quantities.
    useEffect(() => {
        if (!selectedAccountSale) {
            isInitialQuotePendingRef.current = false;
            lastQuotedSignatureRef.current = null;
            setQuoteCreditAmount(null);
            return;
        }

        lastQuotedSignatureRef.current = null;
        noReturnableQuantityRef.current = false;
        setQuoteCreditAmount(null);

        if (!isOnline) {
            // returnPreview is online-only. A loyalty invoice cannot be credited offline, so
            // tell the operator now instead of queueing a document the backend will reject.
            isInitialQuotePendingRef.current = false;
            if (isLoyaltyAccountSale(selectedAccountSale)) toast.error(LOYALTY_OFFLINE_MESSAGE);
            return;
        }

        isInitialQuotePendingRef.current = true;
        let cancelled = false;
        const invoice = selectedAccountSale;
        returnPreviewMut.mutate(
            { originalDocumentId: invoice.id },
            {
                onSuccess: (data) => {
                    if (cancelled) return;
                    isInitialQuotePendingRef.current = false;
                    if (!data?.success) {
                        toast.error(data?.message || 'Could not load return quantities');
                        return;
                    }
                    const rows = buildRowsFromQuote(data.data, invoice);
                    // The document's own inclusive/exclusive setting comes from the quote.
                    const inclusive = (data.data as { creditNoteInclusive?: unknown } | null | undefined)
                        ?.creditNoteInclusive;
                    if (inclusive === 'Yes' || inclusive === 'No') setValue('creditNoteInclusive', inclusive);
                    else if (typeof inclusive === 'boolean') setValue('creditNoteInclusive', inclusive ? 'Yes' : 'No');
                    setCartItems(rows);
                    lastQuotedSignatureRef.current = buildSelectionSignature(rows);
                    const credit = getReturnPreviewCreditAmount(data.data);
                    setQuoteCreditAmount(credit ?? null);
                },
                onError: (error) => {
                    if (cancelled) return;
                    isInitialQuotePendingRef.current = false;
                    handleReturnQuoteError(error, 'Could not load return quantities');
                },
            },
        );

        return () => {
            cancelled = true;
        };
    }, [selectedAccountSale?.id, isOnline]);

    const selectionSignature = useMemo(() => buildSelectionSignature(cartItems), [cartItems]);

    // Re-quote whenever the operator changes the selection or a quantity. The quote result
    // refreshes the backend-owned values and the credit total. The initial no-items quote
    // above seeds `lastQuotedSignatureRef` so this never fires for the loaded selection.
    useEffect(() => {
        if (!selectedAccountSale || !isOnline) return;
        if (isInitialQuotePendingRef.current) return;

        if (!selectionSignature || selectionSignature === '[]') {
            lastQuotedSignatureRef.current = selectionSignature;
            setQuoteCreditAmount(0);
            return;
        }
        if (selectionSignature === lastQuotedSignatureRef.current) return;
        lastQuotedSignatureRef.current = selectionSignature;

        const selected = JSON.parse(selectionSignature) as ReturnPreviewItemInput[];
        returnPreviewMut.mutate(
            { originalDocumentId: selectedAccountSale.id, items: selected },
            {
                onSuccess: (data) => {
                    if (!data?.success) {
                        toast.error(data?.message || 'Could not update the return quote');
                        return;
                    }
                    applyQuoteValues(data.data);
                },
                onError: (error) => {
                    handleReturnQuoteError(error, 'Could not update the return quote');
                },
            },
        );
    }, [selectionSignature, selectedAccountSale?.id, isOnline]);

    return (
        <PageLoader isLoading={isPending}>
            <div className={`flex flex-col ${COLOR_CODES_FOR_INVOICE_FORMS?.CREDIT_NOTE}`}>
                <h1 className="px-4 py-2 text-2xl font-bold">Credit Note</h1>
                <Form {...form}>
                    <form onSubmit={submitCreditNote} className="flex flex-col">
                        <CreditNoteDetailsForm
                            control={control}
                            setValue={setValue}
                            selectedDebtor={selectedDebtor}
                            setSelectedDebtor={setSelectedDebtor}
                            isOnline={isOnline}
                            selectedRep={selectedRep}
                            onSelectRep={(rep) => setSelectedRep(rep)}
                            selectedAccountSale={selectedAccountSale}
                            onSelectAccountSale={(as) => setSelectedAccountSale(as)}
                        />

                        <div className="mt-4 flex-1 overflow-hidden">
                            <div className="h-full overflow-y-auto">
                                <ListOnlyTable columns={cartColumns} data={displayCartItems} staticTable={true} />
                            </div>

                            {/* Display cart items validation error */}
                            {errors.items && (
                                <div className="px-4 py-2">
                                    <p className="text-xs text-red-500">{errors.items.message}</p>
                                </div>
                            )}
                        </div>

                        <AcceptHintActions onShowHints={handleShowHints} onAccept={handleAccept} type="button">
                            <Button type="button" variant="secondary" onClick={() => onClose()}>
                                <ArrowLeft /> Back
                            </Button>
                        </AcceptHintActions>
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
                        scannedBarcode={scannedBarcode}
                        setScannedBarcode={setScannedBarcode}
                        // onSelectSerialNumber={handleSelectSerialNumber}
                        // isSerialNumberOpen={isSerialNumberModalOpen}
                        // setIsSerialNumberOpen={setIsSerialNumberModalOpen}
                    />
                )}

                {printData && (
                    <CreditNoteInvoiceDialog
                        printData={printData}
                        onClose={() => {
                            setPrintData(null);
                            onClose();
                        }}
                    />
                )}

                {isPriceLevelSelectionOpen && editingPriceLevelItem && (
                    <PriceLevelDialog
                        isOpen={isPriceLevelSelectionOpen}
                        onClose={() => {
                            setIsPriceLevelSelectionOpen(false);
                            setEditingPriceLevelItem('');
                        }}
                        onSelectPriceLevel={handleSelectPriceLevel}
                        companyStockDetailId={
                            cartItems.find((cartItem) => getCartRowKey(cartItem) === editingPriceLevelItem)?.id || ''
                        }
                        isOnline={isOnline}
                    />
                )}

                {selectedDebtor && <BarcodeScanner onScan={handleScannedProduct} active={true} />}
            </div>
        </PageLoader>
    );
};

export default CreditNoteForm;
