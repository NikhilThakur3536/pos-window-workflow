import React from 'react';
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { type Control } from 'react-hook-form';
import { PromotionCreateSchema, PromotionUpdateSchema } from '@/api-queries/promotions';

interface BIAGDPBFormFieldsProps {
    control: Control<PromotionCreateSchema | PromotionUpdateSchema>;
}

const BIAGDPBFormFields = ({ control }: BIAGDPBFormFieldsProps) => {
    return (
        <>
            <div className="flex items-center gap-2">
                <Label className="text-xs font-medium">Quantity to Buy (X) :</Label>

                <FormField
                    control={control}
                    name="quantityToBuy"
                    render={({ field }) => (
                        <FormItem className="flex-1 gap-0">
                            <FormControl>
                                <Input
                                    className="h-6 text-[11px]"
                                    type="number"
                                    step={1}
                                    {...field}
                                    onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                                />
                            </FormControl>
                            <FormMessage className="!text-[11px]" />
                        </FormItem>
                    )}
                />
            </div>

            <div className="flex items-center gap-2">
                <Label className="text-xs font-medium">Discount Percentage :</Label>

                <FormField
                    control={control}
                    name="discountPercent"
                    render={({ field }) => (
                        <FormItem className="flex-1 gap-0">
                            <FormControl>
                                <Input
                                    className="h-6 text-[11px]"
                                    type="number"
                                    step={1}
                                    min={0}
                                    max={100}
                                    {...field}
                                    onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                                />
                            </FormControl>
                            <FormMessage className="!text-[11px]" />
                        </FormItem>
                    )}
                />
            </div>

            <div className="flex items-center gap-2">
                <Label className="text-xs font-medium">Free Quantity :</Label>

                <FormField
                    control={control}
                    name="freeQuantity"
                    render={({ field }) => (
                        <FormItem className="flex-1 gap-0">
                            <FormControl>
                                <Input
                                    className="h-6 text-[11px]"
                                    type="number"
                                    step={1}
                                    value={0}
                                    disabled
                                    {...field}
                                />
                                <FormMessage className="!text-[11px]" />
                            </FormControl>
                        </FormItem>
                    )}
                />
            </div>
        </>
    );
};

export default BIAGDPBFormFields;