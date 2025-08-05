import { useState, useMemo, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog';
import { ListOnlyTable } from '@/components/list-only-table';
import { ChevronDownIcon, MinusIcon, PackagePlus, PlusIcon, Trash2Icon, UserIcon, XIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ProductSelection } from './product-selection';
import { ProductDetailsDialog } from './product-details';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import type { CartItem, Product, SerialNumber } from './cash-sales-types';
import { SERIAL_NUMBERS, PRODUCTS } from './cash-sales-dummy-data';
import { type DebtorMaintenanceData } from '../../debtor-maintenance';
import { DebtorSelection } from './debtor-selection';

export default function POSScreen() {
    const [cartItems, setCartItems] = useState<CartItem[]>([]);

    // Modals
    const [isProductSelectionModalOpen, setIsProductSelectionModalOpen] = useState(false);

    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);
    const [selectedProductForSerialNumber, setSelectedProductForSerialNumber] = useState<Product | null>(null);

    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('cash');

    const [isProductDetailsModalOpen, setIsProductDetailsModalOpen] = useState(false);
    const [productDetailsModalContent, setProductDetailsModalContent] = useState<Product | null>(null);

    const [isDebtorSelectionModalOpen, setIsDebtorSelectionModalOpen] = useState(false);
    const [selectedDebtor, setSelectedDebtor] = useState<DebtorMaintenanceData | null>(null);

    const [formProduct, setFormProduct] = useState<Product | null>(null);
    const [formQuantity, setFormQuantity] = useState<number>(1);
    const [formDiscount, setFormDiscount] = useState<number>(0);
    const [formComment, setFormComment] = useState<string>('');
    const [formTaxRate, setFormTaxRate] = useState<number>(0.05);

    const calculateLineTotal = useCallback(() => {
        if (!formProduct) return 0;
        const price = formProduct.retailPrice;
        const quantity = formQuantity;
        const discount = formDiscount;
        return Math.max(0, price * quantity - discount);
    }, [formProduct, formQuantity, formDiscount]);

    const lineTotal = useMemo(() => calculateLineTotal(), [calculateLineTotal]);

    useEffect(() => {
        if (formProduct === null) {
            setFormQuantity(1);
            setFormDiscount(0);
            setFormComment('');
        }
    }, [formProduct]);

    const calculateTotals = useCallback(() => {
        const subTotal = cartItems.reduce((sum, item) => sum + item.retailPrice * item.quantity, 0);
        const totalDiscount = cartItems.reduce((sum, item) => sum + item.lineDiscount, 0);
        const total = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);
        return { subTotal, totalDiscount, total };
    }, [cartItems]);

    const { subTotal, totalDiscount, total } = useMemo(() => calculateTotals(), [calculateTotals]);

    const handleSelectProductForForm = useCallback((product: Product) => {
        setFormProduct(product);
        setFormQuantity(1);
        setFormDiscount(0);
        setFormComment('');
        setIsProductSelectionModalOpen(false);
    }, []);

    const handleOpenProductDetailsModal = useCallback((product: Product) => {
        setProductDetailsModalContent(product);
        setIsProductDetailsModalOpen(true);
    }, []);

    const handleAddProductToCart = useCallback(() => {
        if (!formProduct) {
            toast.error('Please select a product first by clicking the Stock Code input.');
            return;
        }

        const quantityToAdd = Math.max(1, formQuantity);

        if (formProduct.hasSerialNumber) {
            setSelectedProductForSerialNumber(formProduct);
            setIsSerialNumberModalOpen(true);
        } else {
            setCartItems((prevItems) => {
                const existingItemIndex = prevItems.findIndex(
                    (item) => item.code === formProduct.code && !item.selectedSerialNumber,
                );
                if (existingItemIndex > -1) {
                    const updatedItems = [...prevItems];
                    const existingItem = updatedItems[existingItemIndex];
                    updatedItems[existingItemIndex] = {
                        ...existingItem,
                        quantity: existingItem.quantity + quantityToAdd,
                        lineDiscount: existingItem.lineDiscount + formDiscount,
                        lineTotal: existingItem.lineTotal + lineTotal,
                    };
                    return updatedItems;
                } else {
                    return [
                        ...prevItems,
                        {
                            ...formProduct,
                            quantity: quantityToAdd,
                            lineDiscount: formDiscount,
                            lineTotal: lineTotal,
                        },
                    ];
                }
            });
            setFormProduct(null);
        }
    }, [formProduct, formQuantity, formDiscount, lineTotal]);

    const handleSelectSerialNumber = useCallback(
        (serialNumber: SerialNumber) => {
            if (selectedProductForSerialNumber) {
                setCartItems((prevItems) => {
                    return [
                        ...prevItems,
                        {
                            ...selectedProductForSerialNumber,
                            quantity: 1,
                            selectedSerialNumber: serialNumber.serial,
                            lineDiscount: formDiscount,
                            lineTotal: selectedProductForSerialNumber.retailPrice - formDiscount,
                        },
                    ];
                });
                setIsSerialNumberModalOpen(false);
                setSelectedProductForSerialNumber(null);
                setFormProduct(null);
            }
        },
        [selectedProductForSerialNumber, formDiscount],
    );

    const handleCartQuantityChange = useCallback((itemCode: string, change: number, serialNumber?: string) => {
        setCartItems((prevItems) => {
            return prevItems
                .map((item) => {
                    const isMatch =
                        item.code === itemCode &&
                        (serialNumber ? item.selectedSerialNumber === serialNumber : !item.selectedSerialNumber);
                    if (isMatch) {
                        const newQuantity = item.quantity + change;
                        if (newQuantity <= 0) return null;
                        const newLineTotal = item.retailPrice * newQuantity - item.lineDiscount;
                        return { ...item, quantity: newQuantity, lineTotal: newLineTotal };
                    }
                    return item;
                })
                .filter(Boolean) as CartItem[];
        });
    }, []);

    const handleRemoveFromCart = useCallback((itemCode: string, serialNumber?: string) => {
        setCartItems((prevItems) => {
            return prevItems.filter((item) => {
                const isMatch =
                    item.code === itemCode &&
                    (serialNumber ? item.selectedSerialNumber === serialNumber : !item.selectedSerialNumber);
                return !isMatch;
            });
        });
    }, []);

    const handleAcceptPayment = useCallback(() => {
        if (cartItems.length === 0) {
            toast.error('Cart is empty. Please add products before accepting payment.');
            return;
        }
        setIsPaymentModalOpen(true);
    }, [cartItems.length]);

    const handleConfirmPayment = useCallback(() => {
        toast.success(`Payment confirmed via ${selectedPaymentMethod}!`);
        setCartItems([]);
        setFormProduct(null);
        setIsPaymentModalOpen(false);
        setSelectedPaymentMethod('cash');
        setSelectedDebtor(null);
    }, [selectedPaymentMethod]);

    const handleSuspendPayment = useCallback(() => {
        if (cartItems.length === 0) {
            toast.error('Cart is empty. No items to suspend.');
            return;
        } else {
            toast.success(`Cart Suspended Successfully!`);
            setCartItems([]);
            setFormProduct(null);
            setIsPaymentModalOpen(false);
            setSelectedPaymentMethod('cash');
            setSelectedDebtor(null);
        }
    }, [cartItems.length]);

    const cartColumns = useMemo(
        () => [
            {
                key: 'code',
                label: 'Code',
                className: 'w-[80px]',
                render: (item: CartItem) => (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span className="block truncate">
                                    {item.code} {item.selectedSerialNumber ? `(${item.selectedSerialNumber})` : ''}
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
                render: (item: CartItem) => (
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
                key: 'price',
                label: 'Price',
                className: 'w-[80px] text-right',
                render: (item: CartItem) => `$${item.retailPrice.toFixed(2)}`,
            },
            {
                key: 'lineDiscount',
                label: 'Disc.',
                className: 'w-[60px] text-right',
                render: (item: CartItem) => `$${item.lineDiscount.toFixed(2)}`,
            },
            {
                key: 'lineTotal',
                label: 'Total',
                className: 'w-[80px] text-right font-semibold',
                render: (item: CartItem) => `$${item.lineTotal.toFixed(2)}`,
            },
            {
                key: 'delete',
                label: 'Delete',
                className: 'w-[60px] text-center',
                render: (item: CartItem) => (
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
        [handleCartQuantityChange, handleRemoveFromCart],
    );

    const serialNumberColumns = useMemo(
        () => [
            { key: 'serial', label: 'Serial Number', className: 'w-[150px]' },
            { key: 'description', label: 'Description', className: 'flex-1' },
        ],
        [],
    );

    const handleSelectDebtor = useCallback((debtor: DebtorMaintenanceData) => {
        setSelectedDebtor(debtor);
        setIsDebtorSelectionModalOpen(false);
    }, []);

    const handleRemoveDebtor = useCallback(() => {
        setSelectedDebtor(null);
    }, []);

    return (
        <div className="flex w-full gap-4 px-2 py-0">
            <div className="flex h-[72vh] w-1/2 flex-col rounded-lg bg-white p-4">
                <h2 className="mb-4 text-xl font-semibold">Tax Invoice (Inclusive)</h2>
                <div className="flex-1 overflow-hidden">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable columns={cartColumns} data={cartItems} />
                    </div>
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-4">
                    <div className="flex items-center gap-2">
                        <Label
                            htmlFor="customer-select"
                            className="cursor-pointer text-sm font-medium whitespace-nowrap"
                            onClick={() => setIsDebtorSelectionModalOpen(true)}
                        >
                            <UserIcon className="h-6 w-6" />
                            Customer:
                        </Label>
                        <div
                            id="customer-select"
                            className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus:ring-ring relative flex flex-1 cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                            onClick={() => setIsDebtorSelectionModalOpen(true)}
                        >
                            <span className="flex-1 truncate">
                                {selectedDebtor
                                    ? `${selectedDebtor.account} ${selectedDebtor.name ? ':' : ''} ${selectedDebtor.name}`
                                    : 'None Selected'}
                            </span>
                            {selectedDebtor ? (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground h-6 w-6 hover:text-red-500"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleRemoveDebtor();
                                    }}
                                >
                                    <XIcon className="ml-2" />
                                    <span className="sr-only">Remove Customer</span>
                                </Button>
                            ) : (
                                <ChevronDownIcon className="ml-2 h-5 w-5 opacity-50" />
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex h-[72vh] w-1/2 flex-col justify-between rounded-lg bg-white p-4 shadow-md">
                <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2">
                    <div className="col-span-2 flex items-center gap-2">
                        <Label htmlFor="stockCode" className="w-24 text-right">
                            Stock Code:
                        </Label>
                        <Input
                            id="stockCode"
                            value={formProduct?.code || ''}
                            readOnly
                            onClick={() => setIsProductSelectionModalOpen(true)}
                            className="flex-1 cursor-pointer"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="unitPrice" className="w-24 text-right">
                            Unit Price:
                        </Label>
                        <Input
                            id="unitPrice"
                            value={formProduct?.retailPrice.toFixed(2) || ''}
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
                        <Input id="taxRate" value={`${(formTaxRate * 100).toFixed(0)}%`} readOnly className="flex-1" />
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
                    <div className="col-span-2 flex items-center gap-2">
                        <Label htmlFor="lineTotal" className="w-24 text-right">
                            Line Total:
                        </Label>
                        <Input id="lineTotal" value={lineTotal.toFixed(2)} readOnly className="flex-1 font-bold" />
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
                            <span className="font-medium">${subTotal.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                            <span>Total Discount:</span>
                            <span className="font-medium">${totalDiscount.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-lg font-bold">
                            <span>SALE TOTAL:</span>
                            <span>${total.toFixed(2)}</span>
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

                        <Button
                            className="flex-1 bg-red-600 text-white hover:bg-red-700"
                            size="lg"
                            onClick={handleSuspendPayment}
                        >
                            Suspend
                        </Button>
                    </div>
                </div>
            </div>

            <ProductSelection
                isOpen={isProductSelectionModalOpen}
                onClose={() => setIsProductSelectionModalOpen(false)}
                products={PRODUCTS}
                onSelectProduct={handleSelectProductForForm}
                onViewProductDetails={handleOpenProductDetailsModal}
            />

            <ProductDetailsDialog
                isOpen={isProductDetailsModalOpen}
                onClose={() => setIsProductDetailsModalOpen(false)}
                product={productDetailsModalContent}
            />

            <DebtorSelection
                isOpen={isDebtorSelectionModalOpen}
                onClose={() => setIsDebtorSelectionModalOpen(false)}
                onSelectDebtor={handleSelectDebtor}
            />

            <Dialog open={isSerialNumberModalOpen} onOpenChange={setIsSerialNumberModalOpen}>
                <DialogContent className="flex max-h-[80vh] flex-col sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>
                            Select Serial Number for {selectedProductForSerialNumber?.description}
                        </DialogTitle>
                        <DialogDescription>
                            Double-click or single-click a serial number to select it.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex-1 overflow-hidden">
                        <div className="h-full overflow-y-auto">
                            <ListOnlyTable
                                columns={serialNumberColumns}
                                data={SERIAL_NUMBERS}
                                onRowDoubleClick={(row) => handleSelectSerialNumber(row as SerialNumber)}
                                onRowClick={(row) => handleSelectSerialNumber(row as SerialNumber)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsSerialNumberModalOpen(false)}>
                            Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={isPaymentModalOpen} onOpenChange={setIsPaymentModalOpen}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                        <DialogTitle>Payment Options</DialogTitle>
                        <DialogDescription>Select your preferred payment method.</DialogDescription>
                    </DialogHeader>
                    <RadioGroup
                        value={selectedPaymentMethod}
                        onValueChange={setSelectedPaymentMethod}
                        className="grid gap-4 py-4"
                    >
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="cash" id="cash" />
                            <Label htmlFor="cash">Cash</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="discount-coupons" id="discount-coupons" />
                            <Label htmlFor="discount-coupons">Discount Coupons</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                            <RadioGroupItem value="vouchers" id="vouchers" />
                            <Label htmlFor="vouchers">Vouchers</Label>
                        </div>
                    </RadioGroup>
                    <DialogFooter>
                        <Button onClick={handleConfirmPayment}>
                            Confirm {selectedPaymentMethod.replace('-', ' ')}
                        </Button>
                        <Button variant="outline" onClick={() => setIsPaymentModalOpen(false)}>
                            Cancel
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
