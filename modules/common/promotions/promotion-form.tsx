import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormItem, FormField, FormControl, FormLabel } from '@/components/ui/form';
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
import { ShoppingCart, Tag, X, XIcon } from 'lucide-react';
import { cleanDataPayload } from '@/utils/helpers';
import { PromotionTypesDetails, useGetPromotionTypes } from '@/api-queries/promotions/types';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { useEffect, useState } from 'react';
import SPItemsSelection from './types/items/sp-items-selection';
import CommonItemsSelection from './types/items/common-items-selection';

// Form Fields
import B1G1FormFields from './types/2-b1g1/form-fields';
import B1GDPFormFields from './types/3-b1gdp/form-fields';
import B1GDVFormFields from './types/4-b1gdv/form-fields';
import B1FRVFormFields from './types/5-b1frv/form-fields';
import BIAGDPTFormFields from './types/9-biagdpt/form-fields';
import BIAGDVTFormFields from './types/10-biagdvt/form-fields';
import SRVGDVTFormFields from './types/11-srvgdvt/form-fields';
import SRVGDPTFormFields from './types/12-srvgdpt/form-fields';
import SRVGIAFormFields from './types/13-srvgia/form-fields';
import BGFRVFormFields from './types/14-bgfrv/form-fields';
import BGGDPGIFormFields from './types/15-bggdpgi/form-fields';
import BGGDVGIFormFields from './types/16-bggdvgi/form-fields';
import BMMGGRDFormFields from './types/18-bmmggrd/form-fields';
import BMMGGPDFormFields from './types/19-bmmggpd/form-fields';
import BIAGVFormFields from './types/20-biagv/form-fields';
import BXGCFFormFields from './types/21-bxgcf/form-fields';
import BAFRVFormFields from './types/22-bafrv/form-fields';
import STVGDAFormFields from './types/23-stvgda/form-fields';
import STVGDPFormFields from './types/24-stvgdp/form-fields';
import CommonGroupsSelection from './types/items/common-groups-selection';
import BMMGPRVFormFields from './types/25-bmmgprv/form-fields';
import { useAuthUser } from '@/stores/auth-user.store';

interface PromotionFormProps {
    onClose: () => void;
    editData: PromotionDetails | null;
}

const PromotionForm = ({ editData, onClose }: PromotionFormProps) => {
    const createItemData = useCreatePromotion();
    const updateItemData = useUpdatePromotion();

    const isCompanyDebtor = useAuthUser((state) => state.user?.userType) === 'COMPANY-DEBTOR-USER';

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
            ...(editData ? { companyStockPromotionId: editData.id } : { timezone: moment.tz.guess() }),

            // Optional Fields
            quantityToBuy: editData?.quantityToBuy || 0,
            freeQuantity: editData?.freeQuantity || 0,
            progressiveLevel: editData?.progressiveLevel || 'NONE',
            reoccurence: editData?.reoccurence || 'STAGGERED',
            progressiveScale: editData?.progressiveScale || [],
            discountPercent: editData?.discountPercent || 0,
            discountValue: editData?.discountValue || 0,
            totalToPay: editData?.totalToPay || 0,
            priceToPayPerItem: editData?.priceToPayPerItem || 0,

            // Items
            qualifyingItems: editData?.CompanyStockPromotionItems
                ? editData?.CompanyStockPromotionItems?.map((data) => ({
                      companyStockDetailId: data?.CompanyStockDetail?.id,
                      code: data?.CompanyStockDetail?.itemCode,
                      description: data?.CompanyStockDetail?.description,
                      ...(data?.promotionalPrice ? { promotionalPrice: data?.promotionalPrice } : {}),
                      ...(data?.quantityGiven ? { quantityGiven: data?.quantityGiven } : {}),
                  }))
                : [],

            // Groups
            qualifyingGroups: editData?.CompanyStockPromotionGroup
                ? editData?.CompanyStockPromotionGroup?.map((data) => ({
                      companyStockPromotionId: data?.group?.id,
                      colorCode: data?.group?.colorCode,
                      groupName: data?.group?.groupName,
                      ...(data?.quantityGiven ? { quantityGiven: data?.quantityGiven } : {}),
                  }))
                : [],
        },
    });

    const { handleSubmit, control, watch, setValue } = form;

    const promotionTypeId = watch('promotionTypeId');
    const [selectedPromotion, setSelectedPromotion] = useState<PromotionTypesDetails | null>(
        editData?.CompanyStockPromotionType || promotionTypes?.[0] || null,
    );

    useEffect(() => {
        if (promotionTypes) {
            let promotionType;
            if (editData) {
                promotionType = editData?.CompanyStockPromotionType;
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

        if (payload.startDate && payload.endDate && moment(payload.startDate).isAfter(payload.endDate)) {
            toast.error('Promotion Start date cannot be greater than end date.');
            return;
        }

        if (editData) {
            if (!editData.id) return toast.error('Promotion ID is required');
            return updateItemData.mutate(payload as PromotionUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Promotion updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('Promotion updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }
        createItemData.mutate(payload as PromotionCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Promotion created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Promotion creation failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response.data.message || 'Internal Server Error!');
            },
        });
    }

    // Resetting form values

    useEffect(() => {
        if (promotionTypeId && !isEditing) {
            form.reset({
                ...form.getValues(),
                quantityToBuy: 0,
                freeQuantity: 0,
                progressiveLevel: 'NONE',
                reoccurence: 'STAGGERED',
                discountPercent: 0,
                discountValue: 0,
                progressiveScale: [],
                totalToPay: 0,
                priceToPayPerItem: 0,
                qualifyingItems: [],
                qualifyingGroups: [],
            });
        }
    }, [promotionTypeId, isEditing]);

    return (
        <PageLoader isLoading={isLoading}>
            <div className="relative">
                {isCompanyDebtor && <div className="absolute inset-0 z-10 cursor-not-allowed" />}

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
                                                            : isEditing
                                                              ? '!text-gray-400'
                                                              : 'text-gray-700 hover:bg-gray-50'
                                                    } ${isEditing ? '!cursor-not-allowed' : ''}`}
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
                                                <h2 className="text-sm font-semibold text-gray-900">
                                                    Promotion Details
                                                </h2>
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

                                                                <div className="relative flex items-center">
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

                                                                    {watch('startDate') ? (
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="absolute top-0 -right-6 h-6 w-6 p-0 text-[10px] text-red-500 hover:text-black"
                                                                            onClick={() => setValue('startDate', '')}
                                                                        >
                                                                            <XIcon />
                                                                        </Button>
                                                                    ) : null}
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-4">
                                                                <Label className="w-16 text-[11px] font-medium">
                                                                    End Date:
                                                                </Label>
                                                                <div className="relative flex items-center">
                                                                    <FormField
                                                                        control={control}
                                                                        name="endDate"
                                                                        render={({ field }) => (
                                                                            <Input
                                                                                type="date"
                                                                                className="h-6 w-max text-[11px]"
                                                                                {...field}
                                                                            />
                                                                        )}
                                                                    />

                                                                    {watch('endDate') ? (
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="absolute top-0 -right-6 h-6 w-6 p-0 text-[10px] text-red-500 hover:text-black"
                                                                            onClick={() => setValue('endDate', '')}
                                                                        >
                                                                            <XIcon />
                                                                        </Button>
                                                                    ) : null}
                                                                </div>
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
                                                                <div className="relative flex items-center">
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

                                                                    {watch('startTime') ? (
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="absolute top-0 -right-6 h-6 w-6 p-0 text-[10px] text-red-500 hover:text-black"
                                                                            onClick={() => setValue('startTime', '')}
                                                                        >
                                                                            <XIcon />
                                                                        </Button>
                                                                    ) : null}
                                                                </div>
                                                            </div>

                                                            <div className="flex items-center gap-4">
                                                                <Label className="w-16 text-[11px] font-medium">
                                                                    End Time:
                                                                </Label>
                                                                <div className="relative flex items-center">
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

                                                                    {watch('endTime') ? (
                                                                        <Button
                                                                            type="button"
                                                                            variant="ghost"
                                                                            size="icon"
                                                                            className="absolute top-0 -right-6 h-6 w-6 p-0 text-[10px] text-red-500 hover:text-black"
                                                                            onClick={() => setValue('endTime', '')}
                                                                        >
                                                                            <XIcon />
                                                                        </Button>
                                                                    ) : null}
                                                                </div>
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
                                                ) : selectedPromotion?.code === 'BIAGDPT' ? (
                                                    <BIAGDPTFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BIAGDVT' ? (
                                                    <BIAGDVTFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'SRVGDVT' ? (
                                                    <SRVGDVTFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'SRVGDPT' ? (
                                                    <SRVGDPTFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'SRVGIA' ? (
                                                    <SRVGIAFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BGFRV' ? (
                                                    <BGFRVFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BGGDPGI' ? (
                                                    <BGGDPGIFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BGGDVGI' ? (
                                                    <BGGDVGIFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BMMGGRD' ? (
                                                    <BMMGGRDFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BMMGGPD' ? (
                                                    <BMMGGPDFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BIAGV' ? (
                                                    <BIAGVFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BXGCF' ? (
                                                    <BXGCFFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BAFRV' ? (
                                                    <BAFRVFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'STVGDA' ? (
                                                    <STVGDAFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'STVGDP' ? (
                                                    <STVGDPFormFields control={control} key={promotionTypeId} />
                                                ) : selectedPromotion?.code === 'BMMGPRV' ? (
                                                    <BMMGPRVFormFields control={control} key={promotionTypeId} />
                                                ) : null}
                                            </div>
                                        </div>

                                        {selectedPromotion?.code === 'SRVGDVT' ||
                                        selectedPromotion?.code === 'SRVGDPT' ? (
                                            <div>
                                                <div className="border-b border-gray-200">
                                                    <div className="flex h-7 w-full items-center justify-between bg-white p-1"></div>
                                                </div>

                                                <div
                                                    className="overflow-auto bg-gray-300"
                                                    style={{ height: '19vh' }}
                                                ></div>
                                            </div>
                                        ) : (
                                            <div>
                                                <div className="border-b border-gray-200">
                                                    <div className="flex w-full items-center justify-between bg-white p-1">
                                                        <div className="flex items-center gap-2">
                                                            <ShoppingCart className="h-4 w-4 text-green-600" />
                                                            <h2 className="text-sm font-semibold text-gray-900">
                                                                Promotion Items
                                                            </h2>
                                                        </div>

                                                        <div className="flex items-center gap-3 bg-gray-50 px-2">
                                                            <span className="py-2 text-xs">
                                                                The client will be eligible for the promotion once which
                                                                item in the grid are present in the sale?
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
                                                    {selectedPromotion?.code === 'SP' ||
                                                    selectedPromotion?.code === 'BMF' ? (
                                                        <SPItemsSelection
                                                            key={promotionTypeId}
                                                            watch={watch}
                                                            setValue={setValue}
                                                            isQuantityCol={selectedPromotion?.code === 'BMF'}
                                                        />
                                                    ) : selectedPromotion?.code === 'BMMGGRD' ||
                                                      selectedPromotion?.code === 'BMMGGPD' ||
                                                      selectedPromotion?.code === 'BMMGPRV' ? (
                                                        <CommonGroupsSelection
                                                            key={promotionTypeId}
                                                            watch={watch}
                                                            setValue={setValue}
                                                        />
                                                    ) : (
                                                        <CommonItemsSelection
                                                            key={promotionTypeId}
                                                            watch={watch}
                                                            setValue={setValue}
                                                            isQuantityCol={
                                                                selectedPromotion?.code === 'BGFRV' ||
                                                                selectedPromotion?.code === 'BGGDPGI' ||
                                                                selectedPromotion?.code === 'BGGDVGI'
                                                            }
                                                        />
                                                    )}
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {isCompanyDebtor ? null : (
                            <div className="mt-3 flex justify-end gap-3">
                                <Button type="button" variant="outline" onClick={onClose}>
                                    Cancel
                                </Button>
                                <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                                    {editData ? 'Update Promotion' : 'Create Promotion'}
                                </Button>
                            </div>
                        )}
                    </form>
                </Form>
            </div>
        </PageLoader>
    );
};

export default PromotionForm;
