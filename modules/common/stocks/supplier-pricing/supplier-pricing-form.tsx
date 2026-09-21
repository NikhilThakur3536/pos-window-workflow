import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
    supplierPricingSchema,
    SupplierPricingSchema,
    SupplierPricingRecord,
    useMutateSupplierPricing,
} from '@/api-queries/suppliers';
import { useCreditorList } from '@/api-queries/creditor';
import { StockDetails, useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import SelectPopover from '@/components/select-popover';
import { CompanyCreditor } from '@/types';

interface SupplierPricingFormProps {
    open: boolean;
    onClose: () => void;
    editData: SupplierPricingRecord | null;
}

const DELIVERY_CYCLES = [
    { label: 'Single Delivery', value: 'SINGLE_DELIVERY' },
    { label: 'Multiple Deliveries', value: 'MULTIPLE_DELIVERIES' },
];

const SupplierPricingForm = ({ open, onClose, editData }: SupplierPricingFormProps) => {
    const mutate = useMutateSupplierPricing();
    const isEditing = !!editData;

    const creditors = useCreditorList({ limit: 500 })?.data?.data?.rows;
    const stocks = useCompanyStockDetailsList({ limit: 500 })?.data?.data?.rows;

    const defaultValues = useMemo(() => {
        const base: SupplierPricingSchema = {
            companyCreditorId: editData?.companyCreditorId || '',
            companyStockDetailId: editData?.companyStockDetailId || '',
            unitCost: editData?.unitCost ?? 0,
            primary: editData?.primary ?? false,
            status: editData?.status || 'ACTIVE',
            reorderLevel: editData?.reorderLevel,
            standardOrderQuantity: editData?.standardOrderQuantity,
            maximumOrderQuantity: editData?.maximumOrderQuantity,
            safetyStockQuantity: editData?.safetyStockQuantity,
            orderMultiple: editData?.orderMultiple,
            minimumOrderQuantity: editData?.minimumOrderQuantity,
            leadTimeDays: editData?.leadTimeDays,
            deliveryCycle: editData?.deliveryCycle,
        };
        return base;
    }, [editData]);

    const form = useForm({
        resolver: zodResolver(supplierPricingSchema),
        defaultValues,
    });

    const { handleSubmit, control, reset } = form;

    useEffect(() => {
        if (open) reset(defaultValues);
    }, [open, defaultValues, reset]);

    const onSubmit = (values: SupplierPricingSchema) => {
        if (isEditing) {
            if (!editData?.id) return toast.error('Supplier pricing ID is required');
            mutate.mutate(
                { action: 'update', data: { ...values, id: editData.id } },
                {
                    onSuccess: (data) => {
                        if (data.success) {
                            toast.success('Supplier pricing updated successfully');
                            reset();
                            onClose();
                        } else {
                            toast.error(data.message || 'Supplier pricing update failed');
                        }
                    },
                    onError: (error: any) => {
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    },
                },
            );
            return;
        }
        mutate.mutate(
            { action: 'create', data: values },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Supplier pricing created successfully');
                        reset();
                        onClose();
                    } else {
                        toast.error(data.message || 'Supplier pricing creation failed');
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    const numberField = (name: keyof SupplierPricingSchema, label: string, required = false, placeholder = '') => (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <Label className="text-xs">
                        {label} {required && <MandatoryField />}
                    </Label>
                    <FormControl>
                        <Input
                            type="number"
                            placeholder={placeholder}
                            value={field.value == null ? '' : Number(field.value)}
                            onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '') return field.onChange(null);
                                const num = parseFloat(raw);
                                field.onChange(Number.isNaN(num) ? null : num);
                            }}
                        />
                    </FormControl>
                    <FormMessage className="text-xs" />
                </FormItem>
            )}
        />
    );

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-2xl">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Supplier Pricing' : 'Add Supplier Pricing'}</DialogTitle>
                    <DialogDescription>
                        {isEditing
                            ? 'Update the supplier cost and order-level fields for this product.'
                            : 'Enter supplier cost and order-level fields for this product.'}
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)}>
                        <div
                            className="max-h-[70vh] space-y-4 overflow-auto pr-4 pb-4"
                            onWheel={(e) => e.stopPropagation()}
                        >
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={control}
                                    name="companyCreditorId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Label className="text-xs">
                                                Supplier <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                {creditors && (
                                                    <SelectPopover
                                                        options={creditors.map((data: CompanyCreditor) => ({
                                                            label: `${data.name} (${data.accountNumber})`,
                                                            value: data.id,
                                                        }))}
                                                        title="supplier"
                                                        selectedValue={field.value}
                                                        onSelect={field.onChange}
                                                    />
                                                )}
                                            </FormControl>
                                            <FormMessage className="text-xs" />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={control}
                                    name="companyStockDetailId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Label className="text-xs">
                                                Product <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                {stocks && (
                                                    <SelectPopover
                                                        options={stocks.map((data: StockDetails) => ({
                                                            label: `${data.description} ${data.itemCode ? `(${data.itemCode})` : ''}`,
                                                            value: data.id,
                                                        }))}
                                                        title="product"
                                                        selectedValue={field.value}
                                                        onSelect={field.onChange}
                                                    />
                                                )}
                                            </FormControl>
                                            <FormMessage className="text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                {numberField('unitCost', 'Unit Cost', true, 'e.g., 125.50')}
                                <FormField
                                    control={control}
                                    name="status"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Label className="text-xs">Status</Label>
                                            <FormControl>
                                                <SelectPopover
                                                    options={[
                                                        { label: 'Active', value: 'ACTIVE' },
                                                        { label: 'Inactive', value: 'INACTIVE' },
                                                    ]}
                                                    title="status"
                                                    selectedValue={field.value || 'ACTIVE'}
                                                    onSelect={field.onChange}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-xs" />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={control}
                                    name="deliveryCycle"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Label className="text-xs">Delivery Cycle</Label>
                                            <FormControl>
                                                <SelectPopover
                                                    options={[
                                                        { label: 'None', value: '' },
                                                        ...DELIVERY_CYCLES,
                                                    ]}
                                                    title="delivery cycle"
                                                    selectedValue={field.value || ''}
                                                    onSelect={(value) => field.onChange(value || null)}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="rounded-md border bg-muted/20 p-3">
                                <Label className="mb-3 block text-xs font-semibold uppercase tracking-wide">
                                    Order-Level Management
                                </Label>
                                <div className="grid grid-cols-3 gap-4">
                                    {numberField('reorderLevel', 'Reorder Level')}
                                    {numberField('standardOrderQuantity', 'Standard Order Qty')}
                                    {numberField('maximumOrderQuantity', 'Maximum Order Qty')}
                                    {numberField('safetyStockQuantity', 'Safety Stock Qty')}
                                    {numberField('orderMultiple', 'Order Multiple')}
                                    {numberField('minimumOrderQuantity', 'Minimum Order Qty')}
                                    {numberField('leadTimeDays', 'Lead Time (Days)')}
                                </div>
                            </div>

                            <FormField
                                control={control}
                                name="primary"
                                render={({ field }) => (
                                    <FormItem className="flex items-center gap-2">
                                        <FormControl>
                                            <Checkbox checked={!!field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <Label className="text-xs">Set as primary supplier</Label>
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={mutate.isPending} className="bg-blue-600 hover:bg-blue-700">
                                {mutate.isPending ? 'Saving...' : isEditing ? 'Update' : 'Save'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default SupplierPricingForm;