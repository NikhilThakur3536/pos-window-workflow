import { useCompanyStockPricingLevelList } from '@/api-queries/company/stock-level';
import {
    CompanyStockPricing,
    useCompanyStockPricingList,
    useCreateCompanyStockPricing,
    useUpdateCompanyStockPricing,
} from '@/api-queries/company/stock-pricing';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import PricingLevelCombobox from '@/modules/common/company/pricing/pricing-level-combobox';
import PricingTypeCombobox from '../company/pricing/pricing-type-combobox';
import { createStockPricingSchema, CreateStockPricingSchema } from '@/schema/company/stock-details';
import { zodResolver } from '@hookform/resolvers/zod';
import { PlusIcon, Save, XIcon } from 'lucide-react';
import { Fragment, HTMLInputTypeAttribute, ReactNode, useEffect } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCompanyStockPricingTypeList } from '@/api-queries/company/stock-pricing-type';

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
    { key: 'priceInclusive', label: 'Price Inclusive', type: 'number' },
    { key: 'markupPercent', label: 'Markup %', type: 'number' },
    { key: 'gpPercent', label: 'GP %', type: 'number' },
    { key: 'markupPercentLatestCost', label: 'Markup % (Latest Cost)', type: 'number' },
    { key: 'gpPercentLatestCost', label: 'GP % (Latest Cost)', type: 'number' },
    { key: 'markupPercentFutureCost', label: 'Markup % (Future Cost)', type: 'number' },
    { key: 'gpPercentFutureCost', label: 'GP % (Future Cost)', type: 'number' },
    { key: 'enable', label: 'Enable', type: 'checkbox' },
];

function StockPricingWrapper({
    initialData,
    stockId,
    backButton,
    onClose,
}: {
    initialData?: CompanyStockPricing;
    stockId: string;
    backButton?: ReactNode;
    onClose: () => void;
}) {
    const create = useCreateCompanyStockPricing();
    const update = useUpdateCompanyStockPricing();
    void useCompanyStockPricingLevelList({});
    const fn = !!stockId ? update : create;

    const form = useForm({
        resolver: zodResolver(createStockPricingSchema),
        values: !initialData
            ? {
                  companyStockDetailId: stockId,
                  pricingTypes: Array.from({ length: 8 }, () => ({ ...EMPTY_ROW })),
                  costLevels: Array.from({ length: 4 }, () => ({
                      companyStockPricingCostLevelTypeId: '',
                      value: 0,
                      enable: false,
                  })),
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
                  pricingTypes: [
                      ...Array.from({ length: 8 }, (_, i) => {
                          const item = initialData.pricingTypes?.[i];
                          return item
                              ? {
                                    priceExclusive: item.priceExclusive ?? 0,
                                    priceInclusive: item.priceInclusive ?? 0,
                                    markupPercent: item.markupPercent ?? 0,
                                    gpPercent: item.gpPercent ?? 0,
                                    markupPercentLatestCost: item.markupPercentLatestCost ?? 0,
                                    gpPercentLatestCost: item.gpPercentLatestCost ?? 0,
                                    markupPercentFutureCost: item.markupPercentFutureCost ?? 0,
                                    gpPercentFutureCost: item.gpPercentFutureCost ?? 0,
                                    companyStockPricingTypeId: item.companyStockPricingTypeId || '',
                                    enable: Boolean(item.enable),
                                }
                              : { ...EMPTY_ROW };
                      }),
                  ],
                  costLevels: [
                      ...Array.from({ length: 4 }, (_, i) => {
                          const item = initialData.costLevels?.[i];
                          return item
                              ? {
                                    companyStockPricingCostLevelTypeId: item.companyStockPricingCostLevelTypeId || '',
                                    value: item.value ?? 0,
                                    enable: item.type?.enable ?? false,
                                }
                              : { companyStockPricingCostLevelTypeId: '', value: 0, enable: false };
                      }),
                  ],
                  costTypes: {
                      averageCost: initialData.costTypes?.averageCost ?? 0,
                      baseCost: initialData.costTypes?.baseCost ?? 0,
                      futureCost: initialData.costTypes?.futureCost ?? 0,
                      previousCost: initialData.costTypes?.previousCost ?? 0,
                      highestCost: initialData.costTypes?.highestCost ?? 0,
                      latestCost: initialData.costTypes?.latestCost ?? 0,
                      managerCost: initialData.costTypes?.managerCost ?? 0,
                  },
                  settings: {
                      recommendedGpPercent: initialData.settings?.recommendedGpPercent ?? 0,
                      priceVariantGroupId: initialData.settings?.priceVariantGroupId ?? '',
                      unitCost: initialData.settings?.unitCost ?? 0,
                      futureCost: initialData.settings?.futureCost ?? 0,
                  },
              },
    });

    const { handleSubmit } = form;

    const pricingTypes = useFieldArray({
        control: form.control,
        name: 'pricingTypes',
    });

    const costLevel = useFieldArray({
        control: form.control,
        name: 'costLevels',
    });

    const pricingTypesList = useCompanyStockPricingTypeList({});

    useEffect(() => {
        if (pricingTypesList.data?.data && !initialData) {
            const types = pricingTypesList.data.data.reverse().slice(0, 10);
            types.forEach((type, idx) => {
                if (idx < pricingTypes.fields.length) {
                    form.setValue(`pricingTypes.${idx}.companyStockPricingTypeId`, type.id);
                }
            });
        }
    }, [pricingTypesList.data?.data]);

    function onSubmit(data: CreateStockPricingSchema) {
        const payload: any = {
            ...data,
            costLevels: [],
            timezone: 'Asia/Kolkata',
        };
        payload.pricingTypes = data.pricingTypes.filter((item) => item.companyStockPricingTypeId);

        fn.mutate(payload, {
            onSuccess: (res) => {
                if (res.success) {
                    toast.success(`Stock pricing ${stockId ? 'updated' : 'created'} successfully`);
                    form.reset();
                    onClose();
                } else {
                    toast.error(`Stock ${stockId ? 'updation' : 'creation'} failed`);
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    }

    const handleShowHints = () => {
        console.log('Show Hints clicked for default settings');
    };

    const handleAccept = () => {
        handleSubmit(onSubmit)();
    };

    return (
        <Form {...form}>
            <AcceptHintActions
                onShowHints={handleShowHints}
                onAccept={handleAccept}
                containerClassName="flex-none !p-0 border-t-0 absolute right-0 top-0"
                SaveButtonIcon={Save}
                saveButtonTitle="Save"
            >
                {backButton ? backButton : null}
            </AcceptHintActions>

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
                                <th className="border p-2">
                                    <Button type="button" onClick={() => pricingTypes.append({ ...EMPTY_ROW })}>
                                        Add
                                    </Button>
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {pricingTypes.fields.map((field, idx) => (
                                <tr key={field.id} className="even:bg-gray-50">
                                    <td className="border p-2 text-center font-semibold">{idx + 1}</td>
                                    <td className="border p-2 text-center font-semibold">
                                        {pricingTypesList && (
                                            <PricingTypeCombobox
                                                id={form.watch(`pricingTypes.${idx}.companyStockPricingTypeId`)}
                                                pricingTypesList={pricingTypesList.data?.data?.reverse() || []}
                                            />
                                        )}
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
                                            onClick={() => pricingTypes.remove(idx)}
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
                    <div className="bg-muted flex-1 rounded border p-4">
                        <div className="mb-2 text-sm font-semibold">Recommended Retail Based On</div>
                        <div className="text-muted-foreground mb-3 text-xs">* Recommended GP%: Not Assigned</div>
                        <div className="grid grid-cols-2 gap-4 text-xs">
                            <div className="col-span-1 flex flex-col gap-2">
                                <div className="grid grid-cols-[repeat(2,1fr)_max-content] gap-1">
                                    <div className="mb-1 font-medium">Price Level</div>
                                    <div className="mb-1 font-medium">Level Value</div>
                                    <div></div>
                                    {costLevel.fields.map((field, level) => (
                                        <Fragment key={field.id}>
                                            <FormField
                                                control={form.control}
                                                name={`costLevels.${level}.companyStockPricingCostLevelTypeId`}
                                                render={({ field }) => (
                                                    <FormItem className="grid grid-cols-subgrid">
                                                        <FormControl>
                                                            <PricingLevelCombobox
                                                                id={field.value as string}
                                                                setId={field.onChange}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <FormField
                                                key={level}
                                                control={form.control}
                                                name={`costLevels.${level}.value`}
                                                render={({ field }) => (
                                                    <FormItem className="grid grid-cols-subgrid">
                                                        <FormControl>
                                                            <Input
                                                                placeholder="Level Value"
                                                                type="number"
                                                                step="0.01"
                                                                className="h-7 w-full text-xs"
                                                                {...field}
                                                                onChange={field.onChange}
                                                                value={(field.value || '') as string}
                                                            />
                                                        </FormControl>
                                                        <FormMessage />
                                                    </FormItem>
                                                )}
                                            />
                                            <div>
                                                <Button
                                                    size="icon"
                                                    onClick={() => {
                                                        costLevel.append({
                                                            companyStockPricingCostLevelTypeId: '',
                                                            value: 0,
                                                            enable: false,
                                                        });
                                                    }}
                                                >
                                                    <PlusIcon className="h-5 w-5" />
                                                </Button>
                                                <Button
                                                    variant="destructive"
                                                    size="icon"
                                                    onClick={() => {
                                                        costLevel.remove(level);
                                                    }}
                                                >
                                                    <XIcon className="h-5 w-5" />
                                                </Button>
                                            </div>
                                        </Fragment>
                                    ))}
                                </div>
                            </div>
                            <div className="col-span-1 flex flex-col gap-2">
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
                                                <span className="w-28">{cost.label}</span>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    className="h-7 w-full text-xs"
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
                                            value={field.value || ''}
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
            </form>
        </Form>
    );
}

export default function StockPricingForm({
    stockId,
    backButton,
    onClose,
}: {
    stockId: string;
    backButton?: ReactNode;
    onClose: () => void;
}) {
    // const [stockId] = useQueryState('stockId', { defaultValue: '' });
    const stockPricing = useCompanyStockPricingList(stockId);
    const initialData = stockPricing.data?.rows?.[0];
    return stockPricing.isLoading ? null : (
        <StockPricingWrapper stockId={stockId} initialData={initialData} backButton={backButton} onClose={onClose} />
    );
}
