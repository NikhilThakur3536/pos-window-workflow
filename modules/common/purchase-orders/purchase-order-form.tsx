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
} from '@/api-queries/purchase-orders';
import { useCreditorList } from '@/api-queries/creditor';
import { useGetWarehouses } from '@/api-queries/warehouse';
import POItemsEditor from './components/po-items-editor';

interface PurchaseOrderFormProps {
    open: boolean;
    onClose: () => void;
}

const PurchaseOrderForm = ({ open, onClose }: PurchaseOrderFormProps) => {
    const suppliers = useCreditorList({})?.data?.data?.rows;
    //@ts-ignorew
    const warehouses = useGetWarehouses({ limit: 1000, offset: 0 })?.data?.data?.rows || [];

    const createItemData = useCreatePurchaseOrder();

    const form = useForm<PurchaseOrderCreateSchema>({
        resolver: zodResolver(purchaseOrderCreateSchema),
        defaultValues: {
            companyCreditorId: '',
            warehouseId: '',
            expectedDeliveryDate: '',
            deliveryCycle: '',
            notes: '',
            qualityNotes: '',
            items: [],
            timezone: moment.tz.guess(),
        },
    });

    const { handleSubmit, control } = form;
    const watchedItems = useWatch({ control, name: 'items' }) || [];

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
            <DialogContent className="sm:max-w-[860px]">
                <DialogHeader>
                    <DialogTitle className="font-semibold">Add New Purchase Order</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-3 rounded-md border border-blue-500 bg-gray-100 p-3 text-xs"
                    >
                        <div className="max-h-[70vh] overflow-auto">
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
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <POItemsEditor
                                            items={watchedItems}
                                            onChange={(items) => form.setValue('items', items, { shouldValidate: true })}
                                        />
                                        <FormMessage className="text-[10px]" />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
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
