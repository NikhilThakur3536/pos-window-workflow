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
import { MinusIcon, PlusIcon, Trash2Icon } from 'lucide-react';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ProductSelection } from './product-selection';
import { ProductDetailsDialog } from './product-details';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

interface Product {
    code: string;
    description: string;
    barcode: string;
    supplierCode: string;
    onhand: number;
    retailPrice: number;
    hasSerialNumber: boolean;
}

interface CartItem extends Product {
    quantity: number;
    selectedSerialNumber?: string;
    lineDiscount: number;
    lineTotal: number;
}

interface SerialNumber {
    serial: string;
    description: string;
}

const PRODUCTS: Product[] = [
    {
        code: 'P001',
        description: 'Ergonomic Wireless Mouse with adjustable DPI settings and long battery life.',
        barcode: '123456789012',
        supplierCode: 'SUP001',
        onhand: 150,
        retailPrice: 25.99,
        hasSerialNumber: false,
    },
    {
        code: 'P002',
        description: 'Mechanical Keyboard with RGB backlighting and tactile switches for gaming.',
        barcode: '123456789013',
        supplierCode: 'SUP002',
        onhand: 80,
        retailPrice: 79.99,
        hasSerialNumber: true,
    },
    {
        code: 'P003',
        description: 'USB-C Hub with HDMI, USB 3.0, and SD card reader for laptops.',
        barcode: '123456789014',
        supplierCode: 'SUP003',
        onhand: 200,
        retailPrice: 35.5,
        hasSerialNumber: false,
    },
    {
        code: 'P004',
        description: 'Noise-Cancelling Headphones with comfortable earcups and clear audio.',
        barcode: '123456789015',
        supplierCode: 'SUP004',
        onhand: 120,
        retailPrice: 120.0,
        hasSerialNumber: true,
    },
    {
        code: 'P005',
        description: 'Portable SSD 1TB for fast data transfer and backup.',
        barcode: '123456789016',
        supplierCode: 'SUP005',
        onhand: 90,
        retailPrice: 99.0,
        hasSerialNumber: false,
    },
    {
        code: 'P006',
        description: 'Webcam 1080p with built-in microphone for video calls.',
        barcode: '123456789017',
        supplierCode: 'SUP006',
        onhand: 180,
        retailPrice: 45.0,
        hasSerialNumber: false,
    },
    {
        code: 'P007',
        description: 'Gaming Monitor 27-inch 144Hz with FreeSync technology.',
        barcode: '123456789018',
        supplierCode: 'SUP007',
        onhand: 60,
        retailPrice: 299.99,
        hasSerialNumber: true,
    },
    {
        code: 'P008',
        description: 'Smartwatch with heart rate monitor and fitness tracking.',
        barcode: '123456789019',
        supplierCode: 'SUP008',
        onhand: 110,
        retailPrice: 150.0,
        hasSerialNumber: true,
    },
    {
        code: 'P009',
        description: 'Bluetooth Speaker with deep bass and waterproof design.',
        barcode: '123456789020',
        supplierCode: 'SUP009',
        onhand: 250,
        retailPrice: 55.0,
        hasSerialNumber: false,
    },
    {
        code: 'P010',
        description: 'Wireless Charger Pad for smartphones and earbuds.',
        barcode: '123456789021',
        supplierCode: 'SUP010',
        onhand: 300,
        retailPrice: 19.99,
        hasSerialNumber: false,
    },
    {
        code: 'P011',
        description: 'Laptop Stand adjustable height and angle for ergonomic use.',
        barcode: '123456789022',
        supplierCode: 'SUP011',
        onhand: 100,
        retailPrice: 29.99,
        hasSerialNumber: false,
    },
    {
        code: 'P012',
        description: 'Portable Projector Mini with built-in battery for outdoor movies.',
        barcode: '123456789023',
        supplierCode: 'SUP012',
        onhand: 40,
        retailPrice: 180.0,
        hasSerialNumber: true,
    },
    {
        code: 'P013',
        description: 'Smart Home Hub compatible with various smart devices.',
        barcode: '123456789024',
        supplierCode: 'SUP013',
        onhand: 70,
        retailPrice: 89.0,
        hasSerialNumber: true,
    },
    {
        code: 'P014',
        description: 'Action Camera 4K with image stabilization and waterproof casing.',
        barcode: '123456789025',
        supplierCode: 'SUP014',
        onhand: 50,
        retailPrice: 220.0,
        hasSerialNumber: true,
    },
    {
        code: 'P015',
        description: 'Drone with HD camera and GPS for aerial photography.',
        barcode: '123456789026',
        supplierCode: 'SUP015',
        onhand: 30,
        retailPrice: 350.0,
        hasSerialNumber: true,
    },
    {
        code: 'P016',
        description: 'E-Reader with glare-free screen and long battery life.',
        barcode: '123456789027',
        supplierCode: 'SUP016',
        onhand: 95,
        retailPrice: 110.0,
        hasSerialNumber: false,
    },
    {
        code: 'P017',
        description: 'Robot Vacuum Cleaner with smart mapping and auto-recharge.',
        barcode: '123456789028',
        supplierCode: 'SUP017',
        onhand: 25,
        retailPrice: 280.0,
        hasSerialNumber: true,
    },
    {
        code: 'P018',
        description: 'Air Purifier with HEPA filter for allergies and pet dander.',
        barcode: '123456789029',
        supplierCode: 'SUP018',
        onhand: 65,
        retailPrice: 160.0,
        hasSerialNumber: false,
    },
    {
        code: 'P019',
        description: 'Smart Light Bulbs color changing and voice control compatible.',
        barcode: '123456789030',
        supplierCode: 'SUP019',
        onhand: 400,
        retailPrice: 15.0,
        hasSerialNumber: false,
    },
    {
        code: 'P020',
        description: 'Portable Blender USB rechargeable for smoothies on the go.',
        barcode: '123456789031',
        supplierCode: 'SUP020',
        onhand: 130,
        retailPrice: 30.0,
        hasSerialNumber: false,
    },
    {
        code: 'P021',
        description: 'Digital Photo Frame with Wi-Fi and cloud storage.',
        barcode: '123456789032',
        supplierCode: 'SUP021',
        onhand: 75,
        retailPrice: 65.0,
        hasSerialNumber: false,
    },
    {
        code: 'P022',
        description: 'Electric Toothbrush with multiple brushing modes and timer.',
        barcode: '123456789033',
        supplierCode: 'SUP022',
        onhand: 160,
        retailPrice: 49.99,
        hasSerialNumber: false,
    },
    {
        code: 'P023',
        description: 'Fitness Tracker with sleep monitoring and step counter.',
        barcode: '123456789034',
        supplierCode: 'SUP023',
        onhand: 210,
        retailPrice: 39.99,
        hasSerialNumber: false,
    },
    {
        code: 'P024',
        description: 'Smart Scale with body composition analysis and app sync.',
        barcode: '123456789035',
        supplierCode: 'SUP024',
        onhand: 85,
        retailPrice: 70.0,
        hasSerialNumber: false,
    },
];

const SERIAL_NUMBERS: SerialNumber[] = [
    { serial: 'SN001-A1B2C3D4', description: 'Batch A, Production Run 1' },
    { serial: 'SN002-E5F6G7H8', description: 'Batch A, Production Run 2' },
    { serial: 'SN003-I9J0K1L2', description: 'Batch B, Production Run 1' },
    { serial: 'SN004-M3N4O5P6', description: 'Batch B, Production Run 2' },
    { serial: 'SN005-Q7R8S9T0', description: 'Batch C, Production Run 1' },
    { serial: 'SN006-U1V2W3X4', description: 'Batch C, Production Run 2' },
    { serial: 'SN007-Y5Z6A7B8', description: 'Batch D, Production Run 1' },
    { serial: 'SN008-C9D0E1F2', description: 'Batch D, Production Run 2' },
];

export default function POSScreen() {
    const [cartItems, setCartItems] = useState<CartItem[]>([]);
    const [isProductSelectionModalOpen, setIsProductSelectionModalOpen] = useState(false);
    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);
    const [selectedProductForSerialNumber, setSelectedProductForSerialNumber] = useState<Product | null>(null);
    const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
    const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('cash');

    const [isProductDetailsModalOpen, setIsProductDetailsModalOpen] = useState(false);
    const [productDetailsModalContent, setProductDetailsModalContent] = useState<Product | null>(null);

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
    }, [selectedPaymentMethod]);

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

    return (
        <div className="flex h-screen w-full gap-4 bg-gray-100 px-2 py-0">
            <div className="flex h-[72vh] w-1/2 flex-col rounded-lg bg-white p-4 shadow-md">
                <h2 className="mb-4 text-xl font-semibold">Tax Invoice (Inclusive)</h2>
                <div className="flex-1 overflow-hidden">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable columns={cartColumns} data={cartItems} />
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
                        <Button className="flex-1" size="lg" onClick={handleAddProductToCart} disabled={!formProduct}>
                            Add to Cart
                        </Button>
                        <Button className="flex-1" size="lg" onClick={handleAcceptPayment}>
                            Accept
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
