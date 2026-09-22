'use client';

import moment from 'moment-timezone';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import SelectPopover from '@/components/select-popover';
import { cleanDataPayload } from '@/utils/helpers';
import {
    DELIVERY_CYCLES,
    PurchaseOrderCreateSchema,
    purchaseOrderCreateSchema,
    useCreatePurchaseOrder,
    useGetPurchaseOrderProductHistory,
    type PurchaseOrderProductHistoryRow,
} from '@/api-queries/purchase-orders';
import { useCreditorList } from '@/api-queries/creditor';
import { useGetWarehouses, type WarehouseDetails } from '@/api-queries/warehouse';
import POItemsEditor from './components/po-items-editor';

interface PurchaseOrderFormProps {
    open: boolean;
    onClose: () => void;
}

const PurchaseOrderForm = ({ open, onClose }: PurchaseOrderFormProps) => {
    const suppliers = useCreditorList({})?.data?.data?.rows;
    const warehousesRes = useGetWarehouses({ limit: 1000, offset: 0 });
    const warehouses: WarehouseDetails[] = Array.isArray(warehousesRes?.data?.data)
        ? (warehousesRes.data.data as WarehouseDetails[])
        : (((warehousesRes?.data?.data as unknown as { rows?: WarehouseDetails[] } | undefined)?.rows || []) as WarehouseDetails[]);

    const createItemData = useCreatePurchaseOrder();

    const form = useForm<PurchaseOrderCreateSchema>({
        resolver: zodResolver(purchaseOrderCreateSchema),
        defaultValues: {
            companyCreditorId: '',
            warehouseId: '',
            expectedDeliveryDate: '',
            deliveryCycle: '',
            paymentTerms: '',
            notes: '',
            qualityNotes: '',
            items: [],
            timezone: moment.tz.guess(),
        },
    });

    const { handleSubmit, control } = form;
    const watchedItems = useWatch({ control, name: 'items' }) || [];

    const historyProductIds = watchedItems.map((i) => i.companyStockDetailId).filter(Boolean);
    const historyQuery = useGetPurchaseOrderProductHistory({ productIds: historyProductIds });
    const historyRows: PurchaseOrderProductHistoryRow[] =
        (historyQuery?.data as { data?: PurchaseOrderProductHistoryRow[] } | undefined)?.data || [];

    function onSubmit(values: PurchaseOrderCreateSchema) {
        const payload = cleanDataPayload(values);

        createItemData.mutate(payload as PurchaseOrderCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Purchase Order created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Purchase Order creation failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    }

    function onOpenChange() {
        form.reset();
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="sm:max-w-[860px] overflow-hidden"
                style={{ display: 'flex', flexDirection: 'column', maxHeight: 'calc(100dvh - 0.5rem)' }}
            >
                <DialogHeader>
                    <DialogTitle className="font-semibold">Add New Purchase Order</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-md border border-blue-500 bg-gray-100 p-3 text-xs"
                    >
                        <div className="min-h-0 flex-1 overflow-auto">
                            <div className="grid grid-cols-2 items-start gap-3">
                                <FormField
                                    control={control}
                                    name="companyCreditorId"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Supplier <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <SelectPopover
                                                    options={(suppliers || []).map((data) => ({
                                                        label: `${data.name} (${data.accountNumber})`,
                                                        value: data.id,
                                                    }))}
                                                    title="Supplier"
                                                    selectedValue={field.value}
                                                    onSelect={field.onChange}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="warehouseId"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Warehouse <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <SelectPopover
                                                    options={warehouses.map((w) => ({
                                                        label: w.warehouse || w.name,
                                                        value: w.id,
                                                    }))}
                                                    title="Warehouse"
                                                    selectedValue={field.value}
                                                    onSelect={field.onChange}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="expectedDeliveryDate"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Expected Delivery Date <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input type="date" {...field} className="h-7 text-xs" />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="deliveryCycle"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Delivery Cycle <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <SelectPopover
                                                    options={DELIVERY_CYCLES.map((c) => ({ label: c, value: c }))}
                                                    title="Delivery Cycle"
                                                    selectedValue={field.value}
                                                    onSelect={field.onChange}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="paymentTerms"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">Payment Terms</Label>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    className="h-7 text-xs"
                                                    placeholder="e.g. Net 30 days, delivered to store"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="notes"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">Notes</Label>
                                            <FormControl>
                                                <Input {...field} className="h-7 text-xs" placeholder="Enter notes" />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="qualityNotes"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">Quality Notes</Label>
                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    className="h-7 text-xs"
                                                    placeholder="Enter order-level quality notes"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <Separator className="my-3" />

                            <FormField
                                control={control}
                                name="items"
                                render={() => (
                                    <FormItem className="gap-1">
                                        <POItemsEditor
                                            items={watchedItems}
                                            onChange={(items) => form.setValue('items', items, { shouldValidate: true })}
                                        />
                                        <FormMessage className="text-[10px]" />
                                    </FormItem>
                                )}
                            />

                            {historyRows.length > 0 && (
                                <div className="rounded-md border border-blue-100 bg-blue-50/50 p-2 text-xs">
                                    <div className="mb-1 font-semibold text-blue-700">Last Purchases (from GRVs)</div>
                                    <div className="space-y-2">
                                        {historyRows.map((row) => {
                                            const item = watchedItems.find(
                                                (i) => i.companyStockDetailId === row.companyStockDetailId,
                                            );
                                            const recent = row.recentPurchases || [];
                                            return (
                                                <div key={row.companyStockDetailId} className="rounded border border-blue-200 bg-white p-2">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <div className="font-medium">
                                                            {item?.description || item?.skuCode || row.companyStockDetailId}
                                                        </div>
                                                        <span className="text-[10px] text-muted-foreground">
                                                            {row.totalPurchaseCount != null ? `${row.totalPurchaseCount} purchases` : ''}
                                                            {row.averagePurchasePrice != null
                                                                ? ` · Avg R ${Number(row.averagePurchasePrice).toFixed(2)}`
                                                                : ''}
                                                        </span>
                                                        {historyQuery.isFetching && (
                                                            <span className="text-[10px] text-muted-foreground">loading...</span>
                                                        )}
                                                    </div>
                                                    {row.lastPurchasePrice != null && (
                                                        <div className="mt-1 text-[10px] text-muted-foreground">
                                                            Last purchase:{' '}
                                                            <span className="font-semibold text-blue-700">
                                                                R {Number(row.lastPurchasePrice).toFixed(2)}
                                                            </span>
                                                            {row.lastPurchaseDate
                                                                ? ` on ${moment(row.lastPurchaseDate).format('DD MMM YYYY')}`
                                                                : ''}
                                                            {row.lastSupplierName ? ` · ${row.lastSupplierName}` : ''}
                                                            {row.lastGrvNumber ? ` · ${row.lastGrvNumber}` : ''}
                                                        </div>
                                                    )}
                                                    {recent.length > 0 && (
                                                        <div className="mt-1 space-y-0.5">
                                                            {recent.map((p, i) => (
                                                                <div
                                                                    key={String(p.grvNumber || `${row.companyStockDetailId}-${i}`)}
                                                                    className="grid grid-cols-4 gap-2 text-[10px] text-muted-foreground"
                                                                >
                                                                    <span>GRV: {p.grvNumber || '—'}</span>
                                                                    <span>{p.supplierName || '—'}</span>
                                                                    <span>
                                                                        {p.purchaseDate ? moment(p.purchaseDate).format('DD MMM YY') : '—'}
                                                                    </span>
                                                                    <span className="text-right font-mono">
                                                                        {p.purchasePrice != null
                                                                            ? `R ${Number(p.purchasePrice).toFixed(2)}${p.quantity != null ? ` × ${p.quantity}` : ''}`
                                                                            : '—'}
                                                                    </span>
                                                                </div>
                                                            ))}
                                                            {recent.length >= 2 &&
                                                                row.secondLastPurchasePrice != null && (
                                                                    <div className="text-[10px] text-muted-foreground">
                                                                        Transaction before last:{' '}
                                                                        <span className="font-semibold text-gray-700">
                                                                            R {Number(row.secondLastPurchasePrice).toFixed(2)}
                                                                        </span>
                                                                        {row.secondLastSupplierName ? ` from ${row.secondLastSupplierName}` : ''}
                                                                    </div>
                                                                )}
                                                        </div>
                                                    )}
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex shrink-0 justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700">
                                Create Purchase Order
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default PurchaseOrderForm;
