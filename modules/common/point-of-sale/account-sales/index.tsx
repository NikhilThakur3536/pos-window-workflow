import React, { useState, useMemo, useEffect, useCallback } from 'react';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import InvoiceDetailsForm from './invoice-details-form';
import { useForm } from 'react-hook-form';
import { ListOnlyTable } from '@/components/list-only-table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ChevronDown, MinusIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { ProductSelection } from '../hoc/product-selection';
import { PriceLevelDataType, Product, SerialNumber } from '../cash-sales/cash-sales-types';
import { PRODUCTS } from '../../../dummy-data/cash-sales-dummy-data';
import { PriceLevelDialog } from '../hoc/price-level-dialog';
import { toast } from 'sonner';

export interface AccountSalesFormData {
    accountNo: string;
    nameAndAddressDetails: string;
    tel: string;
    email: string;
    tax: string;
    invoiceDisc: number;
    invoiceDate: string;
    deliveryMethod: string;
    invoiceNumber: string;
    orderNumber: string;
    repNumber: string;
    invoiceMemo: string;
    deliveryNoteNo: string;
    storeDepartment: string;
    sourceDocument: string;
    invoiceInclusive: 'Yes' | 'No';
    warehouse: string;
    internalOrderNo: string;
    documentGP: number;
    goodsTotal: number;
    discountAmnt: number;
    taxAmount: number;
    totalQuantity: number;
    workspace: string;
}

export interface CartItem extends Product {
    quantity: number;
    selectedSerialNumber?: string;
    discount: number;
    lineTotal: number;
    isNewRow?: boolean;
    lineComment?: string;
    priceLevel?: string;
}

const AccountSales = () => {
    const { register, handleSubmit, setValue, reset, watch, control } = useForm<AccountSalesFormData>({
        defaultValues: {
            accountNo: '',
            nameAndAddressDetails: '',
            tel: '',
            email: '',
            tax: '0.00',
            invoiceDisc: 0.0,
            invoiceDate: new Date().toISOString().split('T')[0],
            deliveryMethod: '',
            invoiceNumber: '',
            orderNumber: '',
            repNumber: '',
            invoiceMemo: '',
            deliveryNoteNo: '',
            storeDepartment: 'main',
            sourceDocument: 'Not Applicable',
            invoiceInclusive: 'Yes',
            warehouse: '001',
            internalOrderNo: '',
            documentGP: 0.0,
            goodsTotal: 0.0,
            discountAmnt: 0.0,
            taxAmount: 0.0,
            totalQuantity: 0.0,
            workspace: '',
        },
    });

    const [cartItems, setCartItems] = useState<CartItem[]>([]);

    // ----------------- Modals Start -----------------

    const [isProductSelectionOpen, setIsProductSelectionOpen] = useState(false);
    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);

    const [isRepAndDebtorSelected, setIsRepAndDebtorSelected] = useState(false);
    const [isPriceLevelSelectionOpen, setIsPriceLevelSelectionOpen] = useState(false);

    // ----------------- Modals End -----------------

    const accountNo = watch('accountNo');
    const repNumber = watch('repNumber');

    useEffect(() => {
        setIsRepAndDebtorSelected(!!accountNo && !!repNumber);
    }, [accountNo, repNumber]);

    const calculateLineTotal = (item: CartItem) => {
        return item.retailPrice * item.quantity - item.discount;
    };

    const handleSelectProduct = (product: Product) => {
        if (product.hasSerialNumber) {
            setIsSerialNumberModalOpen(true);
        } else {
            const newCartItem: CartItem = {
                ...product,
                quantity: 1,
                discount: 0,
                lineTotal: product.retailPrice * 1 - 0,
                priceLevel: '',
            };
            setCartItems((prevItems) => [...prevItems, newCartItem]);
            setIsProductSelectionOpen(false);
        }
    };

    const handleSelectSerialNumber = useCallback(
        (serialNumber: SerialNumber, selectedProductForSerialNumber: Product) => {
            if (selectedProductForSerialNumber) {
                const newCartItem: CartItem = {
                    ...selectedProductForSerialNumber,
                    quantity: 1,
                    selectedSerialNumber: serialNumber.serial,
                    discount: 0,
                    lineTotal: selectedProductForSerialNumber.retailPrice - 0,
                    priceLevel: '',
                };
                setCartItems((prevItems) => [...prevItems, newCartItem]);
            }
        },
        [],
    );

    // Price Level

    const [editingPriceLevelItem, setEditingPriceLevelItem] = useState<string>('');

    const handleSelectPriceLevel = (priceLevel: PriceLevelDataType) => {
        if (editingPriceLevelItem) {
            setCartItems((prevItems) =>
                prevItems.map((item) => {
                    if (item.code === editingPriceLevelItem) {
                        return {
                            ...item,
                            priceLevel: priceLevel.code,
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

    const handleCartQuantityChange = (code: string, delta: number, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                if (item.code === code && item.selectedSerialNumber === selectedSerialNumber) {
                    const newQuantity = Math.max(1, item.quantity + delta);
                    return {
                        ...item,
                        quantity: newQuantity,
                        lineTotal: calculateLineTotal({
                            ...item,
                            quantity: newQuantity,
                            retailPrice: item.retailPrice,
                            discount: item.discount,
                        }),
                    };
                }
                return item;
            }),
        );
    };

    const handleUpdateLineDiscount = (code: string, newDiscount: number, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.map((item) => {
                if (item.code === code && item.selectedSerialNumber === selectedSerialNumber) {
                    const discount = Math.max(0, newDiscount);
                    return {
                        ...item,
                        discount: discount,
                        lineTotal: calculateLineTotal({
                            ...item,
                            discount: discount,
                            quantity: item.quantity,
                            retailPrice: item.retailPrice,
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

    const handleRemoveFromCart = (code: string, selectedSerialNumber?: string) => {
        setCartItems((prevItems) =>
            prevItems.filter((item) => !(item.code === code && item.selectedSerialNumber === selectedSerialNumber)),
        );
    };

    const goodsTotal = useMemo(
        () => cartItems.reduce((sum, item) => sum + item.retailPrice * item.quantity, 0),
        [cartItems],
    );
    const discountAmnt = useMemo(() => cartItems.reduce((sum, item) => sum + item.discount, 0), [cartItems]);
    const taxAmount = useMemo(() => 0, [cartItems]);
    const totalQuantity = useMemo(() => cartItems.reduce((sum, item) => sum + item.quantity, 0), [cartItems]);

    useEffect(() => {
        setValue('goodsTotal', +(goodsTotal - discountAmnt).toFixed(2));
        setValue('discountAmnt', discountAmnt);
        setValue('taxAmount', taxAmount);
        setValue('totalQuantity', totalQuantity);
    }, [goodsTotal, discountAmnt, taxAmount, totalQuantity, setValue]);

    const cartColumns = useMemo(
        () => [
            {
                key: 'code',
                label: 'Code',
                className: 'w-[120px]',
                render: (item: CartItem) => {
                    if (item.isNewRow) {
                        return (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-full justify-start px-2 text-xs"
                                onClick={() => setIsProductSelectionOpen(true)}
                            >
                                <PlusIcon /> Select Product
                            </Button>
                        );
                    }
                    return (
                        <span className="block truncate">
                            {item.code} {item.selectedSerialNumber ? `(${item.selectedSerialNumber})` : ''}
                        </span>
                    );
                },
            },
            {
                key: 'description',
                label: 'Description',
                className: 'max-w-[200px] truncate',
                render: (item: CartItem) => item.description,
            },
            {
                key: 'quantity',
                label: 'Qty',
                className: 'w-[100px] text-center',
                render: (item: CartItem) =>
                    item.isNewRow ? null : (
                        <div className="flex items-center justify-center gap-1">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-6 w-6 bg-transparent"
                                onClick={() => handleCartQuantityChange(item.code, -1, item.selectedSerialNumber)}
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
                                onClick={() => handleCartQuantityChange(item.code, 1, item.selectedSerialNumber)}
                            >
                                <PlusIcon className="h-3 w-3" />
                                <span className="sr-only">Increase quantity</span>
                            </Button>
                        </div>
                    ),
            },
            {
                key: 'priceLevel',
                label: 'Price Level',
                className: 'w-[100px] text-right',
                render: (item: CartItem) =>
                    item.isNewRow ? null : (
                        <div className="relative flex-grow">
                            <Input
                                value={item.priceLevel || ''}
                                className="border-input h-7 w-full cursor-pointer rounded-md border bg-white px-2 py-1 pr-8 text-xs"
                                readOnly
                                onClick={() => {
                                    setEditingPriceLevelItem(item.code);
                                    setIsPriceLevelSelectionOpen(true);
                                }}
                            />
                            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                        </div>
                    ),
            },
            {
                key: 'retailPrice',
                label: 'Product Price',
                className: 'w-[80px] text-right',
                render: (item: CartItem) =>
                    item.isNewRow ? null : (
                        <Input
                            type="number"
                            value={item.retailPrice.toFixed(2)}
                            readOnly
                            className="h-6 w-full p-0 text-right text-xs"
                        />
                    ),
            },
            {
                key: 'discount',
                label: 'Disc.',
                className: 'w-[80px] text-right',
                render: (item: CartItem) => {
                    if (item.isNewRow) return null;

                    return (
                        <Input
                            type="number"
                            defaultValue={item.discount.toFixed(2)}
                            onBlur={(e) => {
                                const parsed = parseFloat(e.target.value);
                                if (!isNaN(parsed)) {
                                    handleUpdateLineDiscount(item.code, parsed, item.selectedSerialNumber);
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
                render: (item: CartItem) => (item.isNewRow ? null : `$${item.lineTotal.toFixed(2)}`),
            },
            {
                key: 'delete',
                label: 'Delete',
                className: 'w-[60px] text-center',
                render: (item: CartItem) =>
                    item.isNewRow ? null : (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-red-500 hover:text-red-700"
                            onClick={() => handleRemoveFromCart(item.code, item.selectedSerialNumber)}
                        >
                            <Trash2Icon className="h-4 w-4" />
                            <span className="sr-only">Remove item</span>
                        </Button>
                    ),
            },
        ],
        [handleCartQuantityChange, handleRemoveFromCart, handleUpdateLineDiscount, handleUpdatePriceLevel],
    );

    const displayCartItems = useMemo(() => {
        if (isRepAndDebtorSelected) {
            return [
                ...cartItems,
                {
                    code: '',
                    description: '',
                    barcode: '',
                    supplierCode: '',
                    onhand: 0,
                    retailPrice: 0,
                    hasSerialNumber: false,
                    quantity: 0,
                    discount: 0,
                    lineTotal: 0,
                    isNewRow: true,
                },
            ];
        }
        return cartItems;
    }, [cartItems, isRepAndDebtorSelected, isSerialNumberModalOpen]);

    const onSubmit = (data: AccountSalesFormData) => {
        console.log('Account Sales data submitted:', data);
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for account sales');
    };

    const handleAccept = () => {
        handleSubmit(onSubmit)();
        reset();
        setCartItems([]);
        toast.success('Account Sales successful');
    };

    return (
        <div className="flex flex-col bg-gray-100">
            <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col">
                <InvoiceDetailsForm register={register} control={control} watch={watch} setValue={setValue} />

                <div className="mt-4 flex-1 overflow-hidden">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable
                            columns={cartColumns}
                            data={displayCartItems}
                            showLineComments={true}
                            lineCommentExtractor={(item) => item.lineComment}
                        />
                    </div>
                </div>

                <AcceptHintActions onShowHints={handleShowHints} onAccept={handleAccept} />
            </form>

            <PriceLevelDialog
                isOpen={isPriceLevelSelectionOpen}
                onClose={() => setIsPriceLevelSelectionOpen(false)}
                onSelectPriceLevel={handleSelectPriceLevel}
            />

            <ProductSelection
                isOpen={isProductSelectionOpen}
                onClose={() => setIsProductSelectionOpen(false)}
                onSelectProduct={handleSelectProduct}
                onSelectSerialNumber={handleSelectSerialNumber}
                isSerialNumberOpen={isSerialNumberModalOpen}
                setIsSerialNumberOpen={setIsSerialNumberModalOpen}
            />
        </div>
    );
};

export default AccountSales;
