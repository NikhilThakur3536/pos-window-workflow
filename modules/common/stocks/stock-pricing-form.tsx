import {
    CompanyStockPricing,
    useCompanyStockPricingList,
    useCreateCompanyStockPricing,
} from '@/api/company/stock-pricing';
import { useCompanyStockPricingTypeList } from '@/api/company/stock-pricing-type';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { createStockPricingSchema, CreateStockPricingSchema } from '@/schema/company/stock-details';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryState } from 'nuqs';
import { HTMLInputTypeAttribute } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';

const EMPTY_ROW = {
    companyStockPricingTypeId: '',
    priceExclusive: 0,
    priceInclusive: 0,
    markupPercent: 0,
    gpPercent: 0,
    markupPercentLatestCost: 0,
    gpPercentLatestCost: 0,
    markupPercentFutureCost: 0,
    gpPercentFutureCost: 0,
    enable: false,
};

type FIELD_KEYS_TYPE = {
    key: keyof CreateStockPricingSchema['pricingTypes'][0];
    label: string;
    type: HTMLInputTypeAttribute;
};

const FIELD_KEYS: FIELD_KEYS_TYPE[] = [
    { key: 'priceExclusive', label: 'Price Exclusive', type: 'number' },
    { key: 'priceInclusive', label: 'Price Inclusive', type: 'number' },
    { key: 'markupPercent', label: 'Markup %', type: 'number' },
    { key: 'gpPercent', label: 'GP %', type: 'number' },
    { key: 'markupPercentLatestCost', label: 'Markup % (Latest Cost)', type: 'number' },
    { key: 'gpPercentLatestCost', label: 'GP % (Latest Cost)', type: 'number' },
    { key: 'markupPercentFutureCost', label: 'Markup % (Future Cost)', type: 'number' },
    { key: 'gpPercentFutureCost', label: 'GP % (Future Cost)', type: 'number' },
    { key: 'enable', label: 'Enable', type: 'checkbox' },
];

function StockPricingWrapper({ initialData }: { initialData?: CompanyStockPricing[] }) {
    const [stockId] = useQueryState('stockId', { defaultValue: '' });

    const create = useCreateCompanyStockPricing();
    const pricingTypes = useCompanyStockPricingTypeList();
    const pricingTypesList = pricingTypes.data?.data || [];

    const defaultRows =
        initialData && initialData.length > 0
            ? {
                  companyStockDetailId: stockId,
                  pricingTypes: initialData.map((item) => ({
                      priceExclusive: Number(item.priceExclusive),
                      priceInclusive: Number(item.priceInclusive),
                      markupPercent: Number(item.markupPercent),
                      gpPercent: Number(item.gpPercent),
                      markupPercentLatestCost: Number(item.markupPercentLatestCost),
                      gpPercentLatestCost: Number(item.gpPercentLatestCost),
                      markupPercentFutureCost: Number(item.markupPercentFutureCost),
                      gpPercentFutureCost: Number(item.gpPercentFutureCost),
                      companyStockPricingTypeId: item.companyStockPricingTypeId || '',
                      enable: Boolean(item.enable),
                  })),
                  costLevels: [],
                  costTypes: {
                      averageCost: 0,
                      highestCost: 0,
                      previousCost: 0,
                      latestCost: 0,
                      baseCost: 0,
                      managerCost: 0,
                      futureCost: 0,
                  },
                  settings: {
                      recommendedGpPercent: 0,
                      priceVariantGroupId: '',
                      unitCost: 0,
                      futureCost: 0,
                  },
              }
            : {
                  companyStockDetailId: stockId,
                  pricingTypes: Array.from({ length: 5 }, () => ({ ...EMPTY_ROW })),
                  costLevels: [],
                  costTypes: {
                      averageCost: 0,
                      highestCost: 0,
                      previousCost: 0,
                      latestCost: 0,
                      baseCost: 0,
                      managerCost: 0,
                      futureCost: 0,
                  },
                  settings: {
                      recommendedGpPercent: 0,
                      priceVariantGroupId: '',
                      unitCost: 0,
                      futureCost: 0,
                  },
              };

    const form = useForm({
        resolver: zodResolver(createStockPricingSchema),
        defaultValues: defaultRows,
    });

    console.log(form.formState.errors);

    const { fields, append, remove } = useFieldArray({
        control: form.control,
        name: 'pricingTypes',
    });

    function onSubmit(data: CreateStockPricingSchema) {
        console.log(data);
        data.costLevels = [];
        delete data.costLevels;
        // data.status = 'active';
        // data.timezone = 'Asia/Kolkata';
        create.mutate(data, {
            onSuccess: (t) => {
                console.log(t);
                // handle success
            },
        });
    }

    return (
        <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <div className="overflow-x-auto">
                    <table className="min-w-full border text-xs">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border p-2" />
                                <td className="border p-2 text-center font-semibold">Price Type</td>
                                {FIELD_KEYS.map((col) => (
                                    <th key={col.key} className="border p-2 font-medium text-gray-700">
                                        {col.label}
                                    </th>
                                ))}
                                <th className="border p-2" />
                            </tr>
                        </thead>
                        <tbody>
                            {fields.map((field, idx) => (
                                <tr key={field.id} className="even:bg-gray-50">
                                    <td className="border p-2 text-center font-semibold">{idx + 1}</td>
                                    <td className="border p-2 text-center font-semibold">
                                        <FormField
                                            control={form.control}
                                            name={`pricingTypes.${idx}.companyStockPricingTypeId`}
                                            render={({ field }) => (
                                                <Select
                                                    {...field}
                                                    value={field.value || ''}
                                                    onValueChange={field.onChange}
                                                >
                                                    <SelectTrigger className="h-7 text-xs">
                                                        <SelectValue placeholder="Select type" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {pricingTypesList.map((item) => (
                                                            <SelectItem key={item.id} value={item.id}>
                                                                {item.name}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                    </td>
                                    {FIELD_KEYS.map((col) => (
                                        <td key={col.key} className="border p-2">
                                            <FormField
                                                control={form.control}
                                                name={`pricingTypes.${idx}.${col.key}`}
                                                render={({ field }) => (
                                                    <FormItem className="m-0">
                                                        <FormControl>
                                                            {col.type === 'checkbox' ? (
                                                                <Checkbox
                                                                    checked={field.value as boolean}
                                                                    onCheckedChange={field.onChange}
                                                                    onBlur={field.onBlur}
                                                                    name={field.name}
                                                                />
                                                            ) : (
                                                                <Input
                                                                    {...field}
                                                                    type={col.type}
                                                                    className="h-7 text-xs"
                                                                    value={field.value as string}
                                                                />
                                                            )}
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                        </td>
                                    ))}
                                    <td className="border p-2 text-center">
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            className="h-7 px-3"
                                            onClick={() => remove(idx)}
                                        >
                                            Remove
                                        </Button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="mt-8 flex flex-col gap-6 md:flex-row">
                    {/* Recommended Retail Based On */}
                    <div className="bg-muted flex-1 rounded border p-4">
                        <div className="mb-2 text-sm font-semibold">Recommended Retail Based On</div>
                        <div className="text-muted-foreground mb-3 text-xs">* Recommended GP%: Not Assigned</div>
                        <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="col-span-1 flex flex-col gap-2">
                                {[1, 2, 3, 4, 5].map((level) => (
                                    <FormField
                                        key={level}
                                        control={form.control}
                                        name={`costLevels.${level - 1}.value`}
                                        render={({ field }) => (
                                            <div className="flex items-center gap-2">
                                                <span className="w-20">Cost Level {level}</span>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    className="h-7 w-20 text-xs"
                                                    {...field}
                                                    value={(field.value || '') as string}
                                                />
                                            </div>
                                        )}
                                    />
                                ))}
                            </div>
                            <div className="col-span-2 flex flex-col gap-2">
                                {[
                                    { label: 'Average Cost', key: 'averageCost' },
                                    { label: 'Latest Cost', key: 'latestCost' },
                                    { label: 'Base Cost', key: 'baseCost' },
                                    { label: 'Future Cost', key: 'futureCost' },
                                    { label: 'Previous Cost', key: 'previousCost' },
                                    { label: 'Manager Cost', key: 'managerCost' },
                                ].map((cost) => (
                                    <FormField
                                        key={cost.key}
                                        control={form.control}
                                        // @ts-ignore
                                        name={`costTypes.${cost.key}`}
                                        render={({ field }) => (
                                            <div className="flex items-center gap-2">
                                                <span className="w-24">{cost.label}</span>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    className="h-7 w-20 text-xs"
                                                    {...field}
                                                    value={(field.value || '') as string}
                                                />
                                            </div>
                                        )}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                    {/* Pricing */}
                    <div className="bg-muted flex-1 rounded border p-4">
                        <div className="mb-2 text-sm font-semibold">Pricing</div>
                        <div className="flex flex-col gap-2 text-xs">
                            <FormField
                                control={form.control}
                                name="settings.recommendedGpPercent"
                                render={({ field }) => (
                                    <div className="flex items-center gap-2">
                                        <span className="w-32">Recommended GP%</span>
                                        <Input
                                            type="number"
                                            step="0.01"
                                            className="h-7 w-20 text-xs"
                                            {...field}
                                            value={(field.value || '') as string}
                                        />
                                    </div>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="settings.priceVariantGroupId"
                                render={({ field }) => (
                                    <div className="flex items-center gap-2">
                                        <span className="w-32">Price Variant Group</span>
                                        <select
                                            className="h-7 w-32 rounded border px-2 text-xs"
                                            {...field}
                                            value={field.value ?? ''}
                                        >
                                            <option value="">Select</option>
                                            {/* TODO: Populate with actual variant groups */}
                                        </select>
                                    </div>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="settings.unitCost"
                                render={({ field }) => (
                                    <div className="flex items-center gap-2">
                                        <span className="w-32">Unit Cost</span>
                                        <Input
                                            type="number"
                                            step="0.001"
                                            className="h-7 w-20 text-xs"
                                            {...field}
                                            value={(field.value || '') as string}
                                        />
                                    </div>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="settings.futureCost"
                                render={({ field }) => (
                                    <div className="flex items-center gap-2">
                                        <span className="w-32">Future Cost</span>
                                        <Input
                                            type="number"
                                            step="0.001"
                                            className="h-7 w-20 text-xs"
                                            {...field}
                                            value={(field.value || '') as string}
                                        />
                                    </div>
                                )}
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-between pt-6">
                    <Button
                        type="button"
                        variant="outline"
                        className="h-10 bg-transparent px-6"
                        onClick={() => append({ ...EMPTY_ROW })}
                    >
                        Add Pricing Row
                    </Button>
                    <Button type="submit" className="h-10 bg-green-600 px-6 hover:bg-green-700">
                        Accept
                    </Button>
                </div>
            </form>
        </Form>
    );
}

export default function StockPricingForm() {
    const [stockId] = useQueryState('stockId', { defaultValue: '' });
    const stockPricing = useCompanyStockPricingList(stockId);
    return <StockPricingWrapper initialData={stockPricing.data?.rows} />;
}
