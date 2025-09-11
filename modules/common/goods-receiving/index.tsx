import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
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
import { ChevronDownIcon, CirclePlus } from 'lucide-react';
import { Dispatch, SetStateAction, useState } from 'react';
import { useForm, useFormContext, UseFormReturn } from 'react-hook-form';

type GRVItemsList = {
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
        label: 'Discount',
    },
    {
        key: 'total',
        label: 'Total',
    },
];

export default function GoodsReceiving() {
    const create = useCreateGoodsReceiving();
    const form = useForm({
        resolver: zodResolver(goodsReceivingSchema),
    });

    const onSubmit = (data: GoodsReceivingSchema) => {
        create.mutate(data, {
            onSuccess: (data) => {
                console.log('Data:', data);
            },
        });
    };

    return (
        <div>
            <Form {...form}>
                <form
                    onSubmit={form.handleSubmit(onSubmit)}
                    className="grid grid-cols-2 gap-4 overflow-y-auto px-4 py-2 md:grid-cols-2 lg:grid-cols-4"
                >
                    <AccountDetailsForm />
                    <GRVDetialsForm />
                    <div></div>
                    <TotalsForm />
                </form>
            </Form>
            <ItemsTable form={form} />
        </div>
    );
}

function AccountDetailsForm() {
    const form = useFormContext<GoodsReceivingSchema>();
    const [isCreditorDialogOpne, setIsCreditorDialogOpen] = useState(false);

    return (
        <div className="space-y-1">
            <h3 className="text-sm font-semibold text-gray-700">Account Details</h3>
            <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Name</FormLabel>
                        <FormControl>
                            <div className="relative flex-grow">
                                <Input
                                    className="border-input h-7 w-full cursor-pointer rounded-md border bg-white px-2 py-1 pr-8 text-xs"
                                    readOnly
                                    onClick={() => setIsCreditorDialogOpen(true)}
                                    {...field}
                                />
                                <ChevronDownIcon className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                            </div>
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                    <FormItem className="flex flex-col gap-2">
                        <FormLabel className="text-xs">Address Details</FormLabel>
                        <FormControl>
                            <Textarea className="border-input h-16 rounded-md border bg-white text-xs" {...field} />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="telephone"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Tel</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Email</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="taxNumber"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Tax</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="invoiceDiscountPercentage"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">GRV Disc (%)</FormLabel>
                        <FormControl>
                            <Input
                                type="number"
                                step="0.01"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <CreditorDialog
                isOpen={isCreditorDialogOpne}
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
        </div>
    );
}

function GRVDetialsForm() {
    const form = useFormContext<GoodsReceivingSchema>();
    return (
        <div className="space-y-1">
            <h3 className="text-sm font-semibold text-gray-700">GRV Details</h3>
            <FormField
                control={form.control}
                name="grvDate"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">GRV Date</FormLabel>
                        <FormControl>
                            <Input
                                type="date"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            {/* <FormField
                control={form.control}
                name="deliveryNoteDate"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Org. Document Date</FormLabel>
                        <FormControl>
                            <Input
                                type="date"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            /> */}
            {/* <FormField
                control={form.control}
                name="grvNumber"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">GRV Number</FormLabel>
                        <FormControl>
                            <Input
                                type="number"
                                step="0.01"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            /> */}
            <FormField
                control={form.control}
                name="deliveryMethod"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Delivery Method</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="orderNumber"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Order Number</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="supplierInvoiceNumber"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Supplier Invoice Number</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="grvMemo"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">GRV Memo</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            {/* <FormField
                control={form.control}
                name="deliveryNoteNo"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Delivery Note No</FormLabel>
                        <FormControl>
                            <Input
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            /> */}
        </div>
    );
}

function TotalsForm() {
    const form = useFormContext<GoodsReceivingSchema>();
    return (
        <div className="flex h-full flex-col space-y-1">
            <h3 className="text-sm font-semibold text-gray-700">Totals</h3>
            <div className="rounded bg-white p-1">
                <FormField
                    control={form.control}
                    name="invoiceInclusive"
                    render={({ field }) => (
                        <FormItem className="flex flex-col gap-2">
                            <FormLabel className="w-28 shrink-0 text-xs">GRV Inclusive</FormLabel>
                            <FormControl>
                                <RadioGroup
                                    onValueChange={field.onChange}
                                    defaultValue={String(field.value)}
                                    className="grid grid-cols-2"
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
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>
            <div className="mt-auto"></div>
            <FormField
                control={form.control}
                name="goodsTotal"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Goods Total</FormLabel>
                        <FormControl>
                            <Input
                                type="number"
                                step="0.01"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="discountAmount"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Discount Amnt</FormLabel>
                        <FormControl>
                            <Input
                                type="number"
                                step="0.01"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name="taxAmount"
                render={({ field }) => (
                    <FormItem className="flex items-center gap-2">
                        <FormLabel className="w-28 shrink-0 text-xs">Tax Amount</FormLabel>
                        <FormControl>
                            <Input
                                type="number"
                                step="0.01"
                                className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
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
            {/* <ItemDialog
                isOpen={isItemDialogOpen}
                onClose={() => setIsItemDialogOpen(false)}
                onSelectItem={(data) => {
                    setItems((prev) => [
                        ...prev,
                        {
                            code: data.itemCode,
                            description: data.description,
                            type: 'TEST',
                            unitPrice: 100,
                            additionalCost: 0,
                            quantity: 1,
                            discount: 0,
                            total: 100,
                        },
                    ]);
                }}
            /> */}

            {isItemDialogOpen && (
                <ProductSelection
                    isOpen={isItemDialogOpen}
                    onClose={() => setIsItemDialogOpen(false)}
                    onSelectProduct={(product, companyStockPrice) => {
                        setItems((prev) => [
                            ...prev,
                            {
                                code: product.itemCode,
                                description: product.description,
                                type: companyStockPrice.type.name,
                                unitPrice: companyStockPrice.priceInclusive,
                                additionalCost: 0,
                                quantity: 1,
                                discount: 0,
                                total: companyStockPrice.priceInclusive,
                            },
                        ]);
                    }}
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
                                item.code === item.code ? { ...item, quantity: Number(e.target.value) } : item,
                            ),
                        )
                    }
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
                                item.code === item.code ? { ...item, discount: Number(e.target.value) } : item,
                            ),
                        )
                    }
                    className="h-6 w-10 p-0 text-right text-xs"
                />
            </TableCell>
            <TableCell>{total}</TableCell>
        </TableRow>
    );
}
