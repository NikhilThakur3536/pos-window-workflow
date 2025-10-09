import React, { useEffect, useCallback, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { toast } from 'sonner';
import {
    useCreateStockContractPrice,
    useUpdateStockContractPrice,
    createPriceDiscountSchema,
    updatePriceDiscountSchema,
    StockContractPrice,
} from '@/api-queries/contract-prices';
import { useDebtorList } from '@/api-queries/debtor';
import { StockDetails, useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import SelectPopover from '@/components/select-popover';
import { CompanyCreditor } from '@/types';
import { contractPricesDebtorFilters } from '.';

interface StockContractPriceFormProps {
    open: boolean;
    onClose: () => void;
    editData: StockContractPrice | null;
}

const StockContractPriceForm = React.memo(({ open, onClose, editData }: StockContractPriceFormProps) => {
    const createItemData = useCreateStockContractPrice();
    const updateItemData = useUpdateStockContractPrice();

    const debtors = useDebtorList({})?.data?.data?.rows;
    const stocks = useCompanyStockDetailsList({})?.data?.data?.rows;

    const isEditing = !!editData;

    const defaultValues = useMemo(
        () => ({
            discountType: editData?.discountType || 'Discount per Product per Debtor',
            sellPriceExcl: editData?.sellPriceExcl ?? 0,
            sellPriceIncl: editData?.sellPriceIncl ?? 0,
            latestCost: editData?.latestCost ?? 0,
            profitAtLatestCost: editData?.profitAtLatestCost ?? undefined,
            gpPercent: editData?.gpPercent ?? undefined,
            discountPercent: editData?.discountPercent ?? 0,
            startDate: editData?.startDate || format(new Date(), 'yyyy-MM-dd'),
            endDate: editData?.endDate ?? undefined,
            debtorCode: editData?.debtorCode ?? undefined,
            productCode: editData?.productCode ?? undefined,
            departmentCode: editData?.departmentCode ?? undefined,
            companyStockDetailId: editData?.companyStockDetailId ?? undefined,
            ...(editData?.discountType !== 'Discount per Product per Debtor'
                ? { minorDepartmentCode: editData?.minorDepartmentCode ?? undefined }
                : {}),
            debtorGroupCode: editData?.debtorGroupCode ?? undefined,
            id: editData?.id ?? undefined,
        }),
        [editData],
    );

    const form = useForm({
        resolver: zodResolver(isEditing ? updatePriceDiscountSchema : createPriceDiscountSchema),
        mode: 'onSubmit',
        reValidateMode: 'onSubmit',
        defaultValues,
    });

    const { handleSubmit, control, watch, formState, reset, setValue } = form;
    const discountType = watch('discountType');

    useEffect(() => {
        if (isEditing && editData?.companyStockDetailId) {
            setValue('companyStockDetailId', editData.companyStockDetailId);
        }
    }, [editData, isEditing, setValue]);

    const isSubmitDisabled = useMemo(() => {
        if (!formState.isValid) {
            console.log('Form Errors:', formState.errors);
            return true;
        }

        if (!isEditing) {
            if (discountType === 'Discount per Product per Debtor') {
                const debtorCode = form.getValues('debtorCode');
                const productCode = form.getValues('productCode');
                if (!debtorCode || !productCode) {
                    if (!debtorCode) form.setError('debtorCode', { message: 'Debtor Code is required' });
                    if (!productCode) form.setError('productCode', { message: 'Product Code is required' });
                    return true;
                }
            } else if (discountType === 'Discount per Department per Debtor') {
                if (!form.getValues('debtorCode')) {
                    form.setError('debtorCode', { message: 'Debtor Code is required' });
                    return true;
                }
            } else if (
                discountType === "Discount per Product per Debtor's Group" ||
                discountType === "Discount per Department per Debtor's group"
            ) {
                if (!form.getValues('debtorGroupCode')) {
                    form.setError('debtorGroupCode', { message: 'Debtor Group Code is required' });
                    return true;
                }
            }
        } else {
            if (!form.getValues('id')) {
                form.setError('id', { message: 'ID is required for updating' });
                return true;
            }
        }
        return false;
    }, [discountType, form, isEditing, formState.isValid, formState.errors]);

    const debounce = (fn: Function, delay: number) => {
        let timeoutId: NodeJS.Timeout;
        return (...args: any[]) => {
            clearTimeout(timeoutId);
            timeoutId = setTimeout(() => fn(...args), delay);
        };
    };

    const onSubmit = useCallback(
        (values: any) => {
            form.clearErrors(['debtorCode', 'productCode', 'debtorGroupCode', 'companyStockDetailId', 'id']);

            if (values.discountType === 'Discount per Product per Debtor') {
                delete values.minorDepartmentCode;
            }

            if (isEditing) {
                if (!values.id) {
                    toast.error('Stock Contract Price ID is required');
                    return;
                }
                updateItemData.mutate(
                    { id: values.id, ...values },
                    {
                        onSuccess: (data) => {
                            if (data.success) {
                                toast.success('Stock Contract Price updated successfully');
                                reset();
                                onClose();
                            } else {
                                toast.error('Stock Contract Price update failed');
                            }
                        },
                        onError: (error: any) => {
                            toast.error(error?.response?.data?.message || 'Internal Server Error!');
                        },
                    },
                );
            } else {
                // Remove id from payload for create
                delete values.id;
                createItemData.mutate(values, {
                    onSuccess: (data) => {
                        if (data.success) {
                            toast.success('Stock Contract Price created successfully');
                            reset();
                            onClose();
                        } else {
                            toast.error('Stock Contract Price creation failed');
                        }
                    },
                    onError: (error: any) => {
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    },
                });
            }
        },
        [isEditing, createItemData, updateItemData, reset, onClose, form],
    );

    useEffect(() => {
        return () => console.log('StockContractPriceForm unmounted');
    }, [editData]);

    return (
        <>
            <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                        <DialogTitle>
                            {isEditing ? 'Edit Stock Contract Price' : 'Add New Stock Contract Price'}
                        </DialogTitle>
                        <DialogDescription>
                            {isEditing
                                ? 'Update the details of the stock contract price.'
                                : 'Enter the details to create a new stock contract price.'}
                        </DialogDescription>
                    </DialogHeader>
                    <Form {...form}>
                        <form onSubmit={handleSubmit(onSubmit)}>
                            <div className="max-h-[70vh] space-y-4 overflow-auto" onWheel={(e) => e.stopPropagation()}>
                                <div>
                                    <FormField
                                        control={control}
                                        name="discountType"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Discount Types <MandatoryField />
                                                </Label>

                                                <FormControl>
                                                    {contractPricesDebtorFilters && (
                                                        <SelectPopover
                                                            options={contractPricesDebtorFilters.map((data) => ({
                                                                label: data,
                                                                value: data,
                                                            }))}
                                                            title="discount type"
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

                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={control}
                                        name="discountPercent"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="discountPercent">Discount Percent *</Label>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        placeholder="e.g., 10"
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value
                                                                ? parseFloat(e.target.value)
                                                                : 0;
                                                            debounce(() => field.onChange(value), 300)();
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />

                                    {(discountType === 'Discount per Product per Debtor' ||
                                        discountType === 'Discount per Department per Debtor') && (
                                        <FormField
                                            control={control}
                                            name="debtorCode"
                                            render={({ field }) => (
                                                <FormItem className="gap-1">
                                                    <Label className="gap-1 text-xs">
                                                        Company Debtor <MandatoryField />
                                                    </Label>

                                                    <FormControl>
                                                        {debtors && (
                                                            <SelectPopover
                                                                options={debtors.map((data: CompanyCreditor) => ({
                                                                    label: `${data.name} (${data.accountNumber})`,
                                                                    value: data.id,
                                                                }))}
                                                                title="company debtor"
                                                                selectedValue={field.value}
                                                                onSelect={field.onChange}
                                                            />
                                                        )}
                                                    </FormControl>
                                                    <FormMessage className="text-[10px]" />
                                                </FormItem>
                                            )}
                                        />
                                    )}

                                    {discountType === 'Discount per Product per Debtor' && (
                                        <FormField
                                            control={control}
                                            name="productCode"
                                            render={({ field }) => (
                                                <FormItem className="gap-1">
                                                    <Label className="gap-1 text-xs">
                                                        Product <MandatoryField />
                                                    </Label>

                                                    <FormControl>
                                                        {stocks && (
                                                            <SelectPopover
                                                                options={stocks.map((data: StockDetails) => ({
                                                                    label: `${data.description} ${data.itemCode ? `(${data.itemCode})` : ''}`,
                                                                    value: data.id,
                                                                }))}
                                                                title="products"
                                                                selectedValue={field.value}
                                                                onSelect={field.onChange}
                                                            />
                                                        )}
                                                    </FormControl>
                                                    <FormMessage className="text-[10px]" />
                                                </FormItem>
                                            )}
                                        />
                                    )}

                                    {(discountType === "Discount per Product per Debtor's Group" ||
                                        discountType === "Discount per Department per Debtor's group") && (
                                        <FormField
                                            control={control}
                                            name="debtorGroupCode"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <Label htmlFor="debtorGroupCode">Debtor Group Code *</Label>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="e.g., GROUP789"
                                                            {...field}
                                                            value={field.value ?? ''}
                                                        />
                                                    </FormControl>
                                                    <FormMessage className="text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    )}
                                    {discountType !== 'Discount per Product per Debtor' && (
                                        <FormField
                                            control={control}
                                            name="departmentCode"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <Label htmlFor="departmentCode">Department Code</Label>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="e.g., DEPT123"
                                                            {...field}
                                                            value={field.value ?? ''}
                                                        />
                                                    </FormControl>
                                                    <FormMessage className="text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    )}
                                    {discountType === 'Discount per Product per Debtor' && (
                                        <FormField
                                            control={control}
                                            name="gpPercent"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <Label htmlFor="gpPercent">GP Percent *</Label>
                                                    <FormControl>
                                                        <Input
                                                            type="number"
                                                            placeholder="e.g., 20"
                                                            {...field}
                                                            value={field.value ?? ''}
                                                            onChange={(e) => {
                                                                const value = e.target.value
                                                                    ? parseFloat(e.target.value)
                                                                    : 0;
                                                                debounce(() => field.onChange(value), 300)();
                                                            }}
                                                        />
                                                    </FormControl>
                                                    <FormMessage className="text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    )}
                                    {discountType !== 'Discount per Product per Debtor' && (
                                        <FormField
                                            control={control}
                                            name="minorDepartmentCode"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <Label htmlFor="minorDepartmentCode">Minor Department Code</Label>
                                                    <FormControl>
                                                        <Input
                                                            placeholder="e.g., MINOR456"
                                                            {...field}
                                                            value={field.value ?? ''}
                                                        />
                                                    </FormControl>
                                                    <FormMessage className="text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    )}
                                    <FormField
                                        control={control}
                                        name="sellPriceExcl"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="sellPriceExcl">Sell Price Excl. *</Label>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        placeholder="e.g., 100.00"
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value
                                                                ? parseFloat(e.target.value)
                                                                : 0;
                                                            debounce(() => field.onChange(value), 300)();
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={control}
                                        name="sellPriceIncl"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="sellPriceIncl">Sell Price Incl. *</Label>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        placeholder="e.g., 120.00"
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value
                                                                ? parseFloat(e.target.value)
                                                                : 0;
                                                            debounce(() => field.onChange(value), 300)();
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={control}
                                        name="latestCost"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="latestCost">Latest Cost *</Label>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        placeholder="e.g., 80.00"
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value
                                                                ? parseFloat(e.target.value)
                                                                : 0;
                                                            debounce(() => field.onChange(value), 300)();
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={control}
                                        name="profitAtLatestCost"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="profitAtLatestCost">Profit @ Latest Cost *</Label>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        placeholder="e.g., 20.00"
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={(e) => {
                                                            const value = e.target.value
                                                                ? parseFloat(e.target.value)
                                                                : 0;
                                                            debounce(() => field.onChange(value), 300)();
                                                        }}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="startDate"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="startDate">Start Date *</Label>
                                                <FormControl>
                                                    <Input type="date" {...field} value={field.value ?? ''} />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={control}
                                        name="endDate"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Label htmlFor="endDate">End Date</Label>
                                                <FormControl>
                                                    <Input type="date" {...field} value={field.value ?? ''} />
                                                </FormControl>
                                                <FormMessage className="text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <div className="flex justify-end gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={onClose}
                                        disabled={formState.isSubmitting}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="submit"
                                        className="bg-blue-600 hover:bg-blue-700"
                                        disabled={
                                            formState.isSubmitting ||
                                            createItemData.isPending ||
                                            updateItemData.isPending ||
                                            isSubmitDisabled
                                        }
                                    >
                                        {formState.isSubmitting || createItemData.isPending || updateItemData.isPending
                                            ? 'Processing...'
                                            : isEditing
                                              ? 'Update Stock Contract Price'
                                              : 'Create Stock Contract Price'}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
});

export default StockContractPriceForm;
