import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Form, FormItem, FormField, FormControl, FormMessage, FormLabel } from '@/components/ui/form';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

// APIs & Types
import {
    type PromotionDetails,
    type PromotionCreateSchema,
    type PromotionUpdateSchema,
    promotionCreateSchema,
    promotionUpdateSchema,
    useCreatePromotion,
    useUpdatePromotion,
} from '@/api-queries/promotions';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { Info, ShoppingCart, Tag, X } from 'lucide-react';
import { cleanDataPayload } from '@/utils/helpers';
import { PromotionTypesDetails, useGetPromotionTypes } from '@/api-queries/promotions/types';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { useEffect, useState } from 'react';
import B1G1FormFields from './types/2-b1g1/form-fields';
import B1FRVFormFields from './types/5-b1frv/form-fields';
import B1GDPFormFields from './types/3-b1gdp/form-fields';
import B1GDVFormFields from './types/4-b1gdv/form-fields';

interface PromotionFormProps {
    onClose: () => void;
    editData: PromotionDetails | null;
}

const PromotionForm = ({ editData, onClose }: PromotionFormProps) => {
    const createItemData = useCreatePromotion();
    const updateItemData = useUpdatePromotion();

    const { data, isLoading } = useGetPromotionTypes({});
    const promotionTypes = data?.data?.rows || [];

    const isEditing = !!editData;

    const form = useForm<PromotionCreateSchema | PromotionUpdateSchema>({
        resolver: zodResolver(isEditing ? promotionUpdateSchema : promotionCreateSchema),
        defaultValues: {
            status: editData?.status || 'ACTIVE',
            promotionDescription: editData?.promotionDescription || '',
            promotionBatchCode: editData?.promotionBatchCode || '',
            startDate: editData?.startDate || '',
            endDate: editData?.endDate || '',
            startTime: editData?.startTime || '',
            endTime: editData?.endTime || '',
            openEnded: editData?.openEnded || false,
            cashOnly: editData?.cashOnly || false,
            loyaltyOnly: editData?.loyaltyOnly || false,
            qualifyingItemsRule: editData?.qualifyingItemsRule || 'ANY',
            promotionTypeId: editData?.promotionTypeId || promotionTypes?.[0]?.id || '',
            ...(editData ? { id: editData.id } : { timezone: moment.tz.guess() }),

            // Buy 1 Get 1
            quantityToBuy: editData?.quantityToBuy || 0,
            freeQuantity: editData?.freeQuantity || 0,
            progressiveLevel: editData?.progressiveLevel || 'NONE',
            discountPercent: editData?.discountPercent || 0,
            discountPercents: editData?.discountPercents || [],
            discountValue: editData?.discountValue || 0,
            discountValues: editData?.discountValues || [],
            totalToPay: editData?.totalToPay || 0,
        },
    });

    const { handleSubmit, control, watch, setValue } = form;

    const openEnded = watch('openEnded');
    const promotionTypeId = watch('promotionTypeId');
    const [selectedPromotion, setSelectedPromotion] = useState<PromotionTypesDetails | null>(
        editData?.promotionType || promotionTypes?.[0] || null,
    );

    useEffect(() => {
        if (promotionTypes) {
            let promotionType;
            if (editData) {
                promotionType = editData?.promotionType;
                setValue('promotionTypeId', promotionType?.id);
                setSelectedPromotion(promotionType);
            } else {
                promotionType = promotionTypes?.[0];
                setValue('promotionTypeId', promotionType?.id);
                setSelectedPromotion(promotionType);
            }
        }
    }, [promotionTypes, editData]);

    function onSubmit(values: PromotionCreateSchema | PromotionUpdateSchema) {
        const payload = cleanDataPayload(values);
        console.log(payload);

        // if (editData) {
        //     if (!editData.id) return toast.error('Promotion ID is required');
        //     return updateItemData.mutate(payload as PromotionUpdateSchema, {
        //         onSuccess: (data) => {
        //             if (data.success) {
        //                 toast.success('Promotion updated successfully');
        //                 form.reset();
        //                 onClose();
        //             } else {
        //                 toast.error('Promotion updation failed');
        //             }
        //         },
        //         onError: (error) => {
        //             // @ts-ignore
        //             toast.error(error?.response?.data?.message || 'Internal Server Error!');
        //         },
        //     });
        // }
        // createItemData.mutate(payload as PromotionCreateSchema, {
        //     onSuccess: (data) => {
        //         if (data.success) {
        //             toast.success('Promotion created successfully');
        //             form.reset();
        //             onClose();
        //         } else {
        //             toast.error('Promotion creation failed');
        //         }
        //     },
        //     onError: (error) => {
        //         // @ts-ignore
        //         toast.error(error?.response.data.message || 'Internal Server Error!');
        //     },
        // });
    }

    // Resetting form values

    useEffect(() => {
        if (promotionTypeId) {
            form.reset({
                ...form.getValues(),
                quantityToBuy: 0,
                freeQuantity: 0,
                progressiveLevel: 'NONE',
                discountPercent: 0,
                discountValue: 0,
                totalToPay: 0,
            });
        }
    }, [promotionTypeId]);

    return (
        <PageLoader isLoading={isLoading}>
            <Form {...form}>
                <form onSubmit={handleSubmit(onSubmit, (err) => console.log(err))}>
                    <div className="my-2 w-full">
                        {promotionTypes && (
                            <div className="flex h-[69.5vh] bg-gray-50">
                                <div className="w-72 border-r border-gray-200 bg-white">
                                    <div className="border-b border-gray-200 p-1">
                                        <h2 className="text-sm font-semibold text-gray-900">Promotion Types</h2>
                                    </div>

                                    <div className={`h-[93%] overflow-y-auto p-1 ${isEditing ? 'bg-gray-50' : ''}`}>
                                        {promotionTypes?.map((type) => (
                                            <button
                                                key={type.id}
                                                type="button"
                                                disabled={isEditing}
                                                onClick={() => {
                                                    setValue('promotionTypeId', type.id);
                                                    setSelectedPromotion(type);
                                                }}
                                                className={`w-full rounded-md p-1 text-left transition-colors ${
                                                    promotionTypeId === type.id
                                                        ? 'border border-blue-200 bg-blue-50 font-medium text-blue-700'
                                                        : 'text-gray-700 hover:bg-gray-50'
                                                }`}
                                            >
                                                <div className="text-xs">
                                                    {type.typeName} ({type.code})
                                                </div>
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex flex-1 flex-col overflow-y-auto">
                                    <div className="overflow-hidden border-r-0">
                                        <div className="flex items-center gap-2 border-b border-gray-200 bg-white p-1">
                                            <Tag className="h-4 w-4 text-green-600" />
                                            <h2 className="text-sm font-semibold text-gray-900">Promotion Details</h2>
                                        </div>

                                        <div className="space-y-1.5 p-4">
                                            <div className="grid grid-cols-3 gap-3 border-gray-300">
                                                <div className="space-y-2">
                                                    <div className="flex items-center gap-2">
                                                        <Label className="min-w-[80px] text-xs font-medium">
                                                            Active:
                                                        </Label>
                                                        <FormField
                                                            control={control}
                                                            name="status"
                                                            render={({ field }) => (
                                                                <Checkbox
                                                                    checked={field.value === 'ACTIVE'}
                                                                    onCheckedChange={(val) =>
                                                                        field.onChange(val ? 'ACTIVE' : 'INACTIVE')
                                                                    }
                                                                />
                                                            )}
                                                        />
                                                        <span className="text-[11px]">Tick for Yes</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <Label className="min-w-[80px] text-xs font-medium">
                                                            Batch
                                                            <MandatoryField parentFontSize />
                                                        </Label>
                                                        <FormField
                                                            control={control}
                                                            name="promotionBatchCode"
                                                            render={({ field }) => (
                                                                <FormItem className="w-full">
                                                                    <FormControl>
                                                                        <Input
                                                                            className="h-6 text-[11px]"
                                                                            placeholder="Enter batch code"
                                                                            {...field}
                                                                        />
                                                                    </FormControl>
                                                                </FormItem>
                                                            )}
                                                        />
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <Label className="min-w-[80px] text-xs font-medium">
                                                            Cash Only:
                                                        </Label>
                                                        <FormField
                                                            control={control}
                                                            name="cashOnly"
                                                            render={({ field }) => (
                                                                <Checkbox
                                                                    checked={field.value}
                                                                    onCheckedChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <span className="text-[11px]">Tick for Yes</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <Label className="min-w-[80px] text-xs font-medium">
                                                            Loyalty Only:
                                                        </Label>
                                                        <FormField
                                                            control={control}
                                                            name="loyaltyOnly"
                                                            render={({ field }) => (
                                                                <Checkbox
                                                                    checked={field.value}
                                                                    onCheckedChange={field.onChange}
                                                                />
                                                            )}
                                                        />
                                                        <span className="text-[11px]">Tick for Yes</span>
                                                    </div>

                                                    <div className="flex items-center gap-2">
                                                        <Label className="min-w-[80px] text-xs font-medium">
                                                            Description <MandatoryField parentFontSize />
                                                        </Label>
                                                        <FormField
                                                            control={control}
                                                            name="promotionDescription"
                                                            render={({ field }) => (
                                                                <FormItem className="w-full">
                                                                    <FormControl>
                                                                        <Input
                                                                            className="h-6 text-[11px]"
                                                                            placeholder="Enter description..."
                                                                            {...field}
                                                                        />
                                                                    </FormControl>
                                                                </FormItem>
                                                            )}
                                                        />
                                                    </div>
                                                </div>

                                                <div className="rounded-md border border-gray-200">
                                                    <div className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold">
                                                        Day Span Of Promotion
                                                    </div>

                                                    <div className="space-y-2 p-2 text-[11px]">
                                                        <div className="flex items-center gap-4">
                                                            <Label className="w-16 text-[11px] font-medium">
                                                                Start Date:
                                                            </Label>
                                                            <FormField
                                                                control={control}
                                                                name="startDate"
                                                                render={({ field }) => (
                                                                    <Input
                                                                        type="date"
                                                                        className="h-6 w-max text-[11px]"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-4">
                                                            <Label className="w-16 text-[11px] font-medium">
                                                                End Date:
                                                            </Label>
                                                            <FormField
                                                                control={control}
                                                                name="endDate"
                                                                render={({ field }) => (
                                                                    <Input
                                                                        type="date"
                                                                        disabled={openEnded}
                                                                        className="h-6 w-max text-[11px]"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-4">
                                                            <Label className="text-[11px] font-medium">
                                                                Open Ended:
                                                            </Label>
                                                            <FormField
                                                                control={control}
                                                                name="openEnded"
                                                                render={({ field }) => (
                                                                    <Checkbox
                                                                        checked={field.value}
                                                                        onCheckedChange={(checked) => {
                                                                            field.onChange(checked);
                                                                            if (checked) {
                                                                                setValue('endDate', '');
                                                                            }
                                                                        }}
                                                                    />
                                                                )}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="rounded-md border border-gray-200">
                                                    <div className="rounded-md bg-white px-2 py-1 text-[11px] font-semibold">
                                                        Time Span In Each Day
                                                    </div>

                                                    <div className="space-y-2 p-2 text-[11px]">
                                                        <div className="flex items-center gap-4">
                                                            <Label className="w-16 text-[11px] font-medium">
                                                                Start Time:
                                                            </Label>
                                                            <FormField
                                                                control={control}
                                                                name="startTime"
                                                                render={({ field }) => (
                                                                    <Input
                                                                        type="time"
                                                                        className="h-6 w-max text-[11px]"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>

                                                        <div className="flex items-center gap-4">
                                                            <Label className="w-16 text-[11px] font-medium">
                                                                End Time:
                                                            </Label>
                                                            <FormField
                                                                control={control}
                                                                name="endTime"
                                                                render={({ field }) => (
                                                                    <Input
                                                                        type="time"
                                                                        className="h-6 w-max text-[11px]"
                                                                        {...field}
                                                                    />
                                                                )}
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex-1 overflow-hidden border-r-0 px-4">
                                        <div className="grid w-full grid-cols-3 items-start gap-3">
                                            {selectedPromotion?.code === 'B1G1' ? (
                                                <B1G1FormFields control={control} key={promotionTypeId} />
                                            ) : selectedPromotion?.code === 'B1GDP' ? (
                                                <B1GDPFormFields
                                                    control={control}
                                                    key={promotionTypeId}
                                                    watch={watch}
                                                    setValue={setValue}
                                                />
                                            ) : selectedPromotion?.code === 'B1GDV' ? (
                                                <B1GDVFormFields
                                                    control={control}
                                                    key={promotionTypeId}
                                                    watch={watch}
                                                    setValue={setValue}
                                                />
                                            ) : selectedPromotion?.code === 'B1FRV' ? (
                                                <B1FRVFormFields control={control} key={promotionTypeId} />
                                            ) : null}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="border-b border-gray-200">
                                            <div className="flex w-full items-center justify-between bg-white p-1">
                                                <div className="flex items-center gap-2">
                                                    <ShoppingCart className="h-4 w-4 text-green-600" />
                                                    <h2 className="text-sm font-semibold text-gray-900">
                                                        Promotion Items
                                                    </h2>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <span className="py-2 text-xs">
                                                        The client will be eligible for the promotion once which item in
                                                        the grid are present in the sale?
                                                    </span>

                                                    <FormField
                                                        control={form.control}
                                                        name="qualifyingItemsRule"
                                                        render={({ field }) => (
                                                            <FormItem className="flex-grow">
                                                                <FormControl>
                                                                    <RadioGroup
                                                                        value={field.value}
                                                                        onValueChange={field.onChange}
                                                                        className="flex gap-1"
                                                                    >
                                                                        <FormItem className="flex items-center gap-1 border bg-white p-1">
                                                                            <FormControl>
                                                                                <RadioGroupItem value="ANY" />
                                                                            </FormControl>
                                                                            <FormLabel className="text-xs font-normal">
                                                                                Any Item
                                                                            </FormLabel>
                                                                        </FormItem>

                                                                        <FormItem className="flex items-center gap-1 border bg-white p-1">
                                                                            <FormControl>
                                                                                <RadioGroupItem value="ALL" />
                                                                            </FormControl>
                                                                            <FormLabel className="text-xs font-normal">
                                                                                All Items
                                                                            </FormLabel>
                                                                        </FormItem>
                                                                    </RadioGroup>
                                                                </FormControl>
                                                            </FormItem>
                                                        )}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="overflow-auto" style={{ height: '19vh' }}>
                                            <table className="w-full text-xs">
                                                <thead className="sticky top-0 border-b bg-gray-50">
                                                    <tr>
                                                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                                                            Item Code
                                                        </th>
                                                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                                                            Item Name
                                                        </th>
                                                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                                                            Category
                                                        </th>
                                                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                                                            Quantity
                                                        </th>
                                                        <th className="px-3 py-1.5 text-left font-medium text-gray-500">
                                                            Price
                                                        </th>
                                                        <th className="px-3 py-1.5 text-right font-medium text-gray-500">
                                                            Actions
                                                        </th>
                                                    </tr>
                                                </thead>
                                                <tbody>
                                                    <tr>
                                                        <td colSpan={6} className="p-4 text-center">
                                                            <p className="text-xs text-gray-500 italic">
                                                                No items added yet
                                                            </p>
                                                            <button
                                                                type="button"
                                                                className="mt-2 rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                                                            >
                                                                Add Items
                                                            </button>
                                                        </td>
                                                    </tr>
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-3 flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                            {editData ? 'Update Promotion' : 'Create Promotion'}
                        </Button>
                    </div>
                </form>
            </Form>
        </PageLoader>
    );
};

export default PromotionForm;
