import { StockDetails, useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import { GoodsReceivingSchema, goodsReceivingSchema, useCreateGoodsReceiving } from '@/api-queries/goods-receiving';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { CreditorDialog } from '@/modules/common/point-of-sale/hoc/creditor-dialog';
import { ProductSelection } from '@/modules/common/point-of-sale/hoc/product-selection';
import { useNetworkStore } from '@/stores/network.store';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDownIcon, CirclePlus, Trash2Icon } from 'lucide-react';
import { Dispatch, SetStateAction, useEffect, useState } from 'react';
import { useForm, useFormContext, UseFormReturn } from 'react-hook-form';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Label } from '@/components/ui/label';
import { useInvoiceCountState } from '@/stores/invoice-count.store';
import { generateInvoiceNumber } from '@/utils/helpers';
import { CartItemPricingType } from '@/api-queries/point-of-sale';
import { toast } from 'sonner';
import moment from 'moment-timezone';

type GRVItemsList = {
    companyStockDetailId: string;
    code: string;
    description: string;
    type: string;
    unitPrice: number;
    additionalCost: number;
    quantity: number;
    discount: number;
    total: number;
};

const columns = [
    {
        key: 'code',
        label: 'Code',
    },
    {
        key: 'description',
        label: 'Description',
    },
    {
        key: 'type',
        label: 'Type',
    },
    {
        key: 'unitPrice',
        label: 'Unit Price',
    },
    {
        key: 'additionalCost',
        label: 'Additional Cost',
    },
    {
        key: 'quantity',
        label: 'Quantity',
    },
    {
        key: 'discount',
        label: 'Discount (%)',
    },
    {
        key: 'total',
        label: 'Total',
    },
    {
        key: 'delete',
        label: 'Delete',
    },
];

export default function GoodsReceiving() {
    const create = useCreateGoodsReceiving();
    const form = useForm<GoodsReceivingSchema>({
        resolver: zodResolver(goodsReceivingSchema),
        defaultValues: {
            companyCreditorId: '',
            name: '',
            transactionType: 'Purchase',
            address: '',
            telephone: '',
            email: '',
            taxNumber: '',
            invoiceDiscountPercentage: 0,
            grvDate: '',
            supplierInvoiceNumber: '',
            deliveryMethod: '',
            orderNumber: '',
            grvMemo: '',
            deliveryNoteNumber: '',
            sourceDocument: '',
            invoiceInclusive: true,
            warehouseId: '',
            internalOrderNo: '',
            documentGpPercentage: 0,
            goodsTotal: 0,
            discountAmount: 0,
            taxAmount: 0,
            totalQuantity: 0,
            items: [],
            timezone: moment.tz.guess(),
        },
    });

    const onSubmit = (data: GoodsReceivingSchema) => {
        create.mutate(data, {
            onSuccess: (data) => {
                console.log('Data:', data);
            },
        });
    };

    return (
        <Form {...form}>
            <form
                onSubmit={form.handleSubmit(onSubmit, (err) => console.log(err))}
                className="grid grid-cols-2 gap-4 overflow-y-auto px-4 py-2 md:grid-cols-2 lg:grid-cols-4"
            >
                <AccountDetailsForm />
                <GRVDetialsForm />
                <TotalsForm />
                <div className="col-span-2 mt-4 flex justify-end lg:col-span-4">
                    <Button type="submit" variant="default" className="px-6 py-2 text-sm font-semibold">
                        Save
                    </Button>
                </div>
            </form>
            <ItemsTable form={form} />
        </Form>
    );
}

function AccountDetailsForm() {
    const form = useFormContext<GoodsReceivingSchema>();
    const [isCreditorDialogOpen, setIsCreditorDialogOpen] = useState(false);

    return (
        <div className="space-y-1">
            <h3 className="text-sm font-semibold text-gray-700">Account Details</h3>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Name</FormLabel>
                <div className="relative flex-grow">
                    <FormField
                        control={form.control}
                        name="name"
                        render={({ field }) => (
                            <FormItem>
                                <FormControl>
                                    <Input
                                        className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                        readOnly
                                        onClick={() => setIsCreditorDialogOpen(true)}
                                        {...field}
                                    />
                                </FormControl>
                                <FormMessage className="!-mt-2 !text-xs" />
                            </FormItem>
                        )}
                    />
                    <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                </div>
            </div>
            <div className="space-y-2">
                <FormLabel className="text-xs">Address Details</FormLabel>
                <FormField
                    control={form.control}
                    name="address"
                    render={({ field }) => (
                        <FormItem>
                            <FormControl>
                                <Textarea className="border-input h-12 rounded-md border bg-white text-xs" {...field} />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Tel</FormLabel>
                <FormField
                    control={form.control}
                    name="telephone"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Email</FormLabel>
                <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Tax</FormLabel>
                <FormField
                    control={form.control}
                    name="taxNumber"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">GRV Disc (%)</FormLabel>
                <FormField
                    control={form.control}
                    name="invoiceDiscountPercentage"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    type="number"
                                    step="0.01"
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            {isCreditorDialogOpen && (
                <CreditorDialog
                    isOpen={isCreditorDialogOpen}
                    onClose={() => setIsCreditorDialogOpen(false)}
                    onSelectCreditor={(debtor) => {
                        form.setValue('companyCreditorId', debtor.id);
                        form.setValue('name', debtor.name);
                        form.setValue('address', debtor.deliveryAddress || '');
                        form.setValue('telephone', debtor?.telephoneNumberOne || '');
                        form.setValue('email', debtor?.emailAddress || '');
                        setIsCreditorDialogOpen(false);
                    }}
                />
            )}
        </div>
    );
}

function GRVDetialsForm() {
    const form = useFormContext<GoodsReceivingSchema>();
    const today = new Date().toISOString().split('T')[0];
    const grvInvoiceCount = useInvoiceCountState((state) => state.grvInvoiceCount);

    useEffect(() => {
        const newInvoiceNumber = generateInvoiceNumber('GRV', grvInvoiceCount + 1);
        form.setValue('supplierInvoiceNumber', newInvoiceNumber);
    }, [grvInvoiceCount]);

    useEffect(() => {
        form.setValue('grvDate', today, { shouldValidate: true });
    }, [form, today]);

    return (
        <div className="space-y-1">
            <h3 className="text-sm font-semibold text-gray-700">GRV Details</h3>

            <div className="flex items-center gap-2">
                <Label htmlFor="grvDate" className="w-28 shrink-0 text-xs">
                    GRV Date
                </Label>
                <FormField
                    control={form.control}
                    name="grvDate"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    type="date"
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                    value={today}
                                    readOnly
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>

            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Delivery Method</FormLabel>
                <FormField
                    control={form.control}
                    name="deliveryMethod"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Order Number</FormLabel>
                <FormField
                    control={form.control}
                    name="orderNumber"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Supplier Invoice Number</FormLabel>
                <FormField
                    control={form.control}
                    name="supplierInvoiceNumber"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">GRV Memo</FormLabel>
                <FormField
                    control={form.control}
                    name="grvMemo"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
        </div>
    );
}

function TotalsForm() {
    const form = useFormContext<GoodsReceivingSchema>();
    return (
        <div className="space-y-1">
            <h3 className="text-sm font-semibold text-gray-700">Totals</h3>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">GRV Inclusive</FormLabel>
                <FormField
                    control={form.control}
                    name="invoiceInclusive"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <RadioGroup
                                    onValueChange={(val) => field.onChange(val === 'yes')}
                                    value={field.value ? 'yes' : 'no'}
                                    className="flex space-x-4"
                                >
                                    <FormItem className="flex items-center gap-3">
                                        <FormControl>
                                            <RadioGroupItem value="yes" />
                                        </FormControl>
                                        <FormLabel className="font-normal">Yes</FormLabel>
                                    </FormItem>
                                    <FormItem className="flex items-center gap-3">
                                        <FormControl>
                                            <RadioGroupItem value="no" />
                                        </FormControl>
                                        <FormLabel className="font-normal">No</FormLabel>
                                    </FormItem>
                                </RadioGroup>
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Goods Total</FormLabel>
                <FormField
                    control={form.control}
                    name="goodsTotal"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    type="number"
                                    step="0.01"
                                    readOnly
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-right text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Discount Amnt</FormLabel>
                <FormField
                    control={form.control}
                    name="discountAmount"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    type="number"
                                    step="0.01"
                                    readOnly
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-right text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
            <div className="flex items-center gap-2">
                <FormLabel className="w-28 shrink-0 text-xs">Tax Amount</FormLabel>
                <FormField
                    control={form.control}
                    name="taxAmount"
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                            <FormControl>
                                <Input
                                    type="number"
                                    step="0.01"
                                    readOnly
                                    className="border-input h-7 rounded-md border bg-white px-2 py-1 text-right text-xs"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage className="!-mt-2 !text-xs" />
                        </FormItem>
                    )}
                />
            </div>
        </div>
    );
}

function ItemsTable({ form }: { form: UseFormReturn<GoodsReceivingSchema> }) {
    const isOnline = useNetworkStore((state) => state?.online);

    const [items, setItems] = useState<GRVItemsList[]>([]);
    const [isItemDialogOpen, setIsItemDialogOpen] = useState(false);
    const [collectionFee] = useState(0.0);
    const [deliveryFee] = useState(0.0);
    void useCompanyStockDetailsList({
        limit: 1000,
        offset: 0,
    });
    const companyCreditorId = form.watch('companyCreditorId') || '';

    const itemsWithTotal = items.map((item) => ({
        ...item,
        total: item.quantity * item.unitPrice * (1 - item.discount / 100),
    }));
    const totalAmount = itemsWithTotal.reduce((sum, item) => sum + item.total, 0);

    const handleSelectProduct = (product: StockDetails, companyStockPrice: CartItemPricingType) => {
        const newProductItem = {
            companyStockDetailId: product.id,
            code: product.itemCode,
            description: product.description,
            type: companyStockPrice.type.name,
            unitPrice: companyStockPrice.priceInclusive,
            additionalCost: 0,
            quantity: 1,
            discount: 0,
            total: companyStockPrice.priceInclusive,
        };

        setItems((prevItems) => {
            const existingItemIndex = prevItems.findIndex((item) => item.companyStockDetailId === product.id);
            if (existingItemIndex > -1) {
                toast.error('This item is already in the cart!!');
                return prevItems;
            }

            setIsItemDialogOpen(false);
            return [...prevItems, newProductItem];
        });
    };

    return (
        <div className="mt-4 p-2">
            <div>
                <div className="mb-2 flex w-full justify-end gap-2">
                    <Button onClick={() => setIsItemDialogOpen(true)} variant="outline">
                        <CirclePlus className="h-6 w-6 text-gray-600" />
                        <span className="text-xs">Add</span>
                    </Button>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            {columns.map((col) => (
                                <TableHead key={col.key}>{col.label}</TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {items.map((item) => {
                            return <ProductList key={item.code} item={item} setItems={setItems} />;
                        })}
                    </TableBody>
                </Table>
            </div>

            <Card className="mt-4 flex flex-row items-end justify-between p-2 text-xs">
                <div className="space-y-2">
                    <div className="flex items-center gap-2">
                        <p className="w-28 shrink-0 font-medium">Collection Fee:</p>
                        <Input
                            type="number"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                            value={collectionFee}
                            readOnly
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <p className="w-28 shrink-0 font-medium">Delivery Fee:</p>
                        <Input
                            type="number"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                            value={deliveryFee}
                            readOnly
                        />
                    </div>
                </div>
                <div>
                    <div className="flex items-center gap-2">
                        <p className="w-28 shrink-0 font-medium">Total Amount:</p>
                        <Input
                            type="number"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                            value={totalAmount}
                            readOnly
                        />
                    </div>
                </div>
            </Card>

            {isItemDialogOpen && (
                <ProductSelection
                    isOpen={isItemDialogOpen}
                    onClose={() => setIsItemDialogOpen(false)}
                    onSelectProduct={handleSelectProduct}
                    companyDebtorId={companyCreditorId}
                    key={companyCreditorId}
                    isOnline={isOnline}
                    // onSelectSerialNumber={handleSelectSerialNumber}
                    // isSerialNumberOpen={isSerialNumberModalOpen}
                    // setIsSerialNumberOpen={setIsSerialNumberModalOpen}
                />
            )}
        </div>
    );
}

function ProductList({ item, setItems }: { item: GRVItemsList; setItems: Dispatch<SetStateAction<GRVItemsList[]>> }) {
    const total = item.quantity * item.unitPrice * (1 - item.discount / 100);

    const handleRemoveFromCart = (companyStockDetailId: string) => {
        setItems((prevItems) => prevItems.filter((item) => !(item.companyStockDetailId === companyStockDetailId)));
    };

    return (
        <TableRow key={item.code}>
            <TableCell key={item.code}>{item.code}</TableCell>
            <TableCell>{item.description}</TableCell>
            <TableCell>{item.type}</TableCell>
            <TableCell>{item.unitPrice}</TableCell>
            <TableCell>{item.additionalCost}</TableCell>
            <TableCell>
                <Input
                    type="number"
                    defaultValue={item.quantity}
                    onChange={(e) =>
                        setItems((prev) =>
                            prev.map((item) =>
                                item.companyStockDetailId === item.companyStockDetailId
                                    ? { ...item, quantity: Number(e.target.value) }
                                    : item,
                            ),
                        )
                    }
                    min={1}
                    className="h-6 w-10 p-0 text-right text-xs"
                />
            </TableCell>
            <TableCell>
                <Input
                    type="number"
                    defaultValue={item.discount}
                    onChange={(e) =>
                        setItems((prev) =>
                            prev.map((item) =>
                                item.companyStockDetailId === item.companyStockDetailId
                                    ? { ...item, discount: Number(e.target.value) }
                                    : item,
                            ),
                        )
                    }
                    className="h-6 w-10 p-0 text-right text-xs"
                />
            </TableCell>
            <TableCell>{total}</TableCell>
            <TableCell>
                <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 text-red-500 hover:text-red-700"
                    onClick={(e) => {
                        e.preventDefault();
                        handleRemoveFromCart(item.companyStockDetailId);
                    }}
                >
                    <Trash2Icon className="h-4 w-4" />
                    <span className="sr-only">Remove item</span>
                </Button>
            </TableCell>
        </TableRow>
    );
}
