import moment from 'moment-timezone';
import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';

// APIs & Types

import {
    GoodsDiscountDetails,
    GoodsDiscountCreateSchema,
    GoodsDiscountUpdateSchema,
    goodsDiscountCreateSchema,
    goodsDiscountUpdateSchema,
    useCreateGoodsDiscount,
    useUpdateGoodsDiscount,
} from '@/api-queries/goods-discount';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { Separator } from '@/components/ui/separator';
import { cleanDataPayload } from '@/utils/helpers';
import { useCreditorList } from '@/api-queries/creditor';
import { StockDetails, useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import SelectPopover from '@/components/select-popover';
import { CompanyCreditor } from '@/types';
import { Plus, Trash2 } from 'lucide-react';

interface GoodsDiscountFormProps {
    open: boolean;
    onClose: () => void;
    editData: GoodsDiscountDetails | null;
}

const GoodsDiscountForm = ({ open, editData, onClose }: GoodsDiscountFormProps) => {
    const creditors = useCreditorList({})?.data?.data?.rows;
    const stockDetails = useCompanyStockDetailsList({})?.data?.data?.rows;

    const createItemData = useCreateGoodsDiscount();
    const updateItemData = useUpdateGoodsDiscount();

    const isEditing = !!editData;

    const form = useForm<GoodsDiscountCreateSchema | GoodsDiscountUpdateSchema>({
        resolver: zodResolver(isEditing ? goodsDiscountUpdateSchema : goodsDiscountCreateSchema),
        defaultValues: {
            companyCreditorId: editData?.CompanyCreditor.id || '',
            companyStockDetailId: editData?.CompanyStockDetail.id || '',
            discounts: editData?.discounts || [],
            ...(editData ? { companyStockQtyDiscountId: editData.id } : { timezone: moment.tz.guess() }),
        },
    });

    const { handleSubmit, control, watch, setValue } = form;

    const discountPercents = watch('discounts') || [];

    const { fields, append, remove } = useFieldArray({
        control,
        name: 'discounts',
    });

    function onSubmit(values: GoodsDiscountCreateSchema | GoodsDiscountUpdateSchema) {
        const payload = cleanDataPayload(values);

        if (editData) {
            if (!editData.id) return toast.error('Goods Discount ID is required');

            return updateItemData.mutate(payload as GoodsDiscountUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Goods Discount updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('Goods Discount updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(payload as GoodsDiscountCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Goods Discount created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Goods Discount creation failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response.data.message || 'Internal Server Error!');
            },
        });
    }

    function onOpenChange() {
        form.reset();
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[820px]">
                <DialogHeader>
                    <DialogTitle className="font-semibold">
                        {isEditing ? 'Edit Goods Discount' : 'Add New Goods Discount'}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={handleSubmit(onSubmit, (err) => console.log(err))}
                        className="space-y-3 rounded-md border border-blue-500 bg-gray-100 p-3 text-xs"
                    >
                        <div className="max-h-[70vh] space-y-3 overflow-auto" onWheel={(e) => e.stopPropagation()}>
                            <div className="grid grid-cols-2 items-start gap-3">
                                <FormField
                                    control={control}
                                    name="companyCreditorId"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Company Creditor <MandatoryField />
                                            </Label>

                                            <FormControl>
                                                {creditors && (
                                                    <SelectPopover
                                                        options={creditors.map((data: CompanyCreditor) => ({
                                                            label: `${data.name} (${data.accountNumber})`,
                                                            value: data.id,
                                                        }))}
                                                        title="company creditor"
                                                        selectedValue={field.value}
                                                        onSelect={field.onChange}
                                                    />
                                                )}
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="companyStockDetailId"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Stock <MandatoryField />
                                            </Label>

                                            <FormControl>
                                                {stockDetails && (
                                                    <SelectPopover
                                                        options={stockDetails.map((data: StockDetails) => ({
                                                            label: `${data.description} (${data?.itemCode})`,
                                                            value: data.id,
                                                        }))}
                                                        title="stock"
                                                        selectedValue={field.value}
                                                        onSelect={field.onChange}
                                                    />
                                                )}
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div>
                                <div className="col-span-2 h-[15vh] overflow-y-auto rounded-md border border-gray-200">
                                    <table className="w-full rounded-md text-xs">
                                        <thead className="rounded-md border-b bg-white">
                                            <tr>
                                                <th className="p-1 text-left font-medium text-gray-500">
                                                    Quantity to Buy
                                                </th>
                                                <th className="p-1 text-left font-medium text-gray-500">% Discount</th>
                                                <th className="p-1 text-right font-medium">
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        variant="ghost"
                                                        onClick={() => append({ quantity: 0, discountPercent: 0 })}
                                                        className="h-max gap-1 p-0 text-[11px]"
                                                    >
                                                        <Plus className="h-3 w-3" />
                                                        Add Tier
                                                    </Button>
                                                </th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {fields.length === 0 ? (
                                                <tr>
                                                    <td colSpan={3} className="p-4 text-center text-gray-500 italic">
                                                        No tiers added yet. Click "Add Tier" to begin.
                                                    </td>
                                                </tr>
                                            ) : (
                                                fields.map((fieldItem, index) => (
                                                    <tr key={fieldItem.id} className="border-b">
                                                        <td className="p-1">
                                                            <FormField
                                                                control={control}
                                                                name={`discounts.${index}.quantity`}
                                                                render={({ field }) => (
                                                                    <FormItem>
                                                                        <FormControl>
                                                                            <Input
                                                                                type="number"
                                                                                step={1}
                                                                                className="h-6 text-[11px]"
                                                                                {...field}
                                                                            />
                                                                        </FormControl>
                                                                        <FormMessage className="text-[10px]" />
                                                                    </FormItem>
                                                                )}
                                                            />
                                                        </td>

                                                        <td className="p-1">
                                                            <FormField
                                                                control={control}
                                                                name={`discounts.${index}.discountPercent`}
                                                                render={({ field }) => (
                                                                    <FormItem>
                                                                        <FormControl>
                                                                            <Input
                                                                                type="number"
                                                                                step={0.01}
                                                                                className="h-6 text-[11px]"
                                                                                {...field}
                                                                            />
                                                                        </FormControl>
                                                                        <FormMessage className="text-[10px]" />
                                                                    </FormItem>
                                                                )}
                                                            />
                                                        </td>

                                                        <td className="p-1 text-right">
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => remove(index)}
                                                                className="h-6 w-6 p-0 text-red-600"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </Button>
                                                        </td>
                                                    </tr>
                                                ))
                                            )}
                                        </tbody>
                                    </table>
                                </div>

                                {form.formState.errors.discounts && (
                                    <p className="mt-1 text-[10px] text-red-500">
                                        {form.formState.errors.discounts.message}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700">
                                {isEditing ? 'Update Goods Discount' : 'Create Goods Discount'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default GoodsDiscountForm;
