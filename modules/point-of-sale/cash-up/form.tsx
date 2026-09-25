import { useForm, useFieldArray } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthUser } from '@/stores/auth-user.store';

import {
    CashUpDetails,
    CashUpSchema,
    CashUpStatus,
    cashUpSchema,
    CASH_UP_STATUSES,
    useCreateCashUp,
    useUpdateCashUp,
} from '@/api-queries/till-management/cash-up';
import { useGetDenominations, DenominationDetails } from '@/api-queries/till-management/denominations';
import { useGetShifts, ShiftDetails } from '@/api-queries/till-management/shifts';
import { useGetTills, TillDetails } from '@/api-queries/masters/tills';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import moment from 'moment';
import { useEffect } from 'react';

interface CashUpFormProps {
    open: boolean;
    onClose: () => void;
    editData: CashUpDetails | null;
}

const CashUpForm = ({ open, editData, onClose }: CashUpFormProps) => {
    const createItemData = useCreateCashUp();
    const updateItemData = useUpdateCashUp();
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const denominationsList = useGetDenominations({})?.data?.data?.rows;
    const tillsList = useGetTills({})?.data?.data?.rows;

    const isEditing = !!editData;

    const defaultDenominations = () =>
        (denominationsList || []).map((d: DenominationDetails) => ({
            denominationId: d.id,
            count: 0,
        }));

    const form = useForm<CashUpSchema>({
        resolver: zodResolver(cashUpSchema),
        defaultValues: {
            tillId: editData?.tillId || '',
            shiftId: editData?.shiftId || '',
            cashUpDate: editData?.cashUpDate
                ? moment(editData.cashUpDate).format('YYYY-MM-DD')
                : moment().format('YYYY-MM-DD'),
            companyDebtorId: editData?.companyDebtorId || '',
            status: (editData?.status as CashUpStatus) || 'DRAFT',
            denominations: [],
        },
    });

    const { handleSubmit, control, watch } = form;

    const watchedTillId = watch('tillId');

    const selectedTill = tillsList?.find((t: TillDetails) => t.id === watchedTillId);

    const selectedShiftId = watch('shiftId');

    const shiftsList = useGetShifts(
        selectedTill?.tillNumber
            ? { tillNumber: selectedTill.tillNumber, limit: 100 }
            : { tillNumber: '', limit: 0 },
    )?.data?.data?.rows;

    useEffect(() => {
        if (selectedTill?.tillNumber && shiftsList && selectedShiftId) {
            const stillAvailable = shiftsList?.some((s) => s.id === selectedShiftId);
            if (!stillAvailable) form.setValue('shiftId', '');
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedTill?.tillNumber, shiftsList]);

    const { fields, replace } = useFieldArray({ control, name: 'denominations' });

    useEffect(() => {
        if (denominationsList?.length) {
            if (editData?.denominations?.length) {
                replace(
                    editData.denominations.map((cd) => ({
                        denominationId: cd.denominationId,
                        count: cd.count,
                    })),
                );
            } else {
                replace(defaultDenominations());
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [denominationsList, open]);

    const watchedDenominations = watch('denominations');

    const totalAmount = (watchedDenominations || []).reduce((sum, item) => {
        const denom = denominationsList?.find((d: DenominationDetails) => d.id === item.denominationId);
        return sum + (Number(denom?.conversionValue || 0) || 0) * (item.count || 0);
    }, 0);

    function onSubmit(values: CashUpSchema) {
        const payload = { ...values, denominations: values.denominations.filter((d) => d.count > 0) };

        if (editData) {
            if (!editData.id) return toast.error('Cash up ID is required');

            return updateItemData.mutate({ ...payload, id: editData.id }, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Cash up updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('Cash up updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(payload, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Cash up recorded successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Cash up recording failed');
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
            <DialogContent className="sm:max-w-[640px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Cash Up' : 'New Cash Up'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid gap-4 py-2">
                            <div className="flex items-start gap-4">
                                <Label htmlFor="tillId" className="min-w-[120px] text-sm font-medium">
                                    Till <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="tillId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a till" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {tillsList?.map((data: TillDetails) => (
                                                                <SelectItem key={data.id} value={data.id}>
                                                                    {data.name} ({data.tillNumber})
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="shiftId" className="min-w-[120px] text-sm font-medium">
                                    Shift
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="shiftId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Select
                                                        onValueChange={field.onChange}
                                                        value={field.value || undefined}
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a shift" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {shiftsList?.map((data: ShiftDetails) => (
                                                                <SelectItem key={data.id} value={data.id}>
                                                                    {data.tillNumber}{' '}
                                                                    {data.currentShiftNumber !== undefined && data.currentShiftNumber !== null
                                                                        ? `- Shift ${data.currentShiftNumber}`
                                                                        : ''}
                                                                    {data.store?.name ? ` (${data.store.name})` : ''}
                                                                    {data.status ? ` [${data.status}]` : ''}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="cashUpDate" className="min-w-[120px] text-sm font-medium">
                                    Cash Up Date <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="cashUpDate"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input type="date" {...field} />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="status" className="min-w-[120px] text-sm font-medium">
                                    Status
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="status"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Select
                                                        onValueChange={field.onChange}
                                                        value={field.value || 'DRAFT'}
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select status" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {CASH_UP_STATUSES.map((s) => (
                                                                <SelectItem key={s} value={s}>
                                                                    {s.toLowerCase()}
                                                                </SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <Label className="text-sm font-medium">Notes & Coins</Label>
                            </div>
                            <div className="max-h-72 space-y-2 overflow-y-auto rounded-md border p-3">
                                {fields.length === 0 && (
                                    <div className="text-center text-sm text-muted-foreground">
                                        No denominations available. Please add denominations first.
                                    </div>
                                )}
                                {fields.map((field, index) => {
                                    const denom = denominationsList?.find(
                                        (d: DenominationDetails) => d.id === watchedDenominations?.[index]?.denominationId,
                                    );
                                    return (
                                        <div key={field.id} className="flex items-center gap-3">
                                            <div className="w-32 text-sm font-medium">
                                                {denom?.label || 'Denomination'} ({currencySymbol}{' '}
                                                {Number(denom?.conversionValue || 0) || 0})
                                            </div>
                                            <div className="flex-1">
                                                <FormField
                                                    control={control}
                                                    name={`denominations.${index}.count`}
                                                    render={({ field: countField }) => (
                                                        <FormItem>
                                                            <FormControl>
                                                                <Input
                                                                    type="number"
                                                                    min={0}
                                                                    placeholder="Count"
                                                                    value={countField.value ?? ''}
                                                                    onChange={(e) =>
                                                                        countField.onChange(e.target.valueAsNumber || 0)
                                                                    }
                                                                />
                                                            </FormControl>
                                                        </FormItem>
                                                    )}
                                                />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="flex items-center justify-between rounded-md bg-muted px-4 py-3">
                            <span className="text-sm font-medium">Total Amount</span>
                            <span className="text-lg font-bold">
                                {currencySymbol} {totalAmount.toFixed(2)}
                            </span>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                                {editData ? 'Update Cash Up' : 'Save Cash Up'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default CashUpForm;
