import React from 'react';
import { FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { type Control } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PROGRESSIVE_LEVELS, PromotionCreateSchema, PromotionUpdateSchema } from '@/api-queries/promotions';

interface B1GDPFormFieldsProps {
    control: Control<PromotionCreateSchema | PromotionUpdateSchema>;
    watch: (name: string) => any;
}

const B1GDPFormFields = ({ control, watch }: B1GDPFormFieldsProps) => {
    const progressiveLevel = watch('progressiveLevel');

    return (
        <>
            <div className="flex items-center gap-2">
                <Label className="text-xs font-medium">Progressive Level: </Label>

                <FormField
                    control={control}
                    name="progressiveLevel"
                    render={({ field }) => (
                        <FormItem className="flex-1 gap-0">
                            <Select onValueChange={field.onChange} value={field.value}>
                                <FormControl>
                                    <SelectTrigger className="h-6 text-[11px]">
                                        <SelectValue placeholder="Select level" />
                                    </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                    {PROGRESSIVE_LEVELS?.map((data) => (
                                        <SelectItem key={data} value={data} className="h-6 text-[11px]">
                                            {data}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </FormItem>
                    )}
                />
            </div>

            {progressiveLevel !== 'NONE' ? null : (
                <>
                    <div className="flex items-center gap-2">
                        <Label className="text-xs font-medium">Pay for quantity :</Label>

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
                        <Label className="text-xs font-medium">% Discount to Receive each :</Label>

                        <FormField
                            control={control}
                            name="discountPercent"
                            render={({ field }) => (
                                <FormItem className="flex-1 gap-0">
                                    <FormControl>
                                        <Input
                                            className="h-6 flex-1 text-[11px]"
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
                </>
            )}
        </>
    );
};

export default B1GDPFormFields;
