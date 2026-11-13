import moment from 'moment-timezone';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import SelectPopover from '@/components/select-popover';
import { useDebtorList } from '@/api-queries/debtor';
import { MembershipDetails, useGetMemberships, describeMembershipRules } from '@/api-queries/loyalty/memberships';
import { useGetEligibleLoyaltyCards, LoyaltyCardDetails } from '@/api-queries/loyalty/loyalty-cards';
import {
    DebtorLoyaltyCardDetails,
    DebtorLoyaltyCardCreateSchema,
    DebtorLoyaltyCardUpdateSchema,
    debtorLoyaltyCardCreateSchema,
    debtorLoyaltyCardUpdateSchema,
    useCreateDebtorLoyaltyCard,
    useUpdateDebtorLoyaltyCard,
} from '@/api-queries/loyalty/debtor-cards';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { CompanyCreditor } from '@/types';

interface DebtorLoyaltyCardFormProps {
    open: boolean;
    onClose: () => void;
    editData: DebtorLoyaltyCardDetails | null;
}

const toDateTimeInput = (value?: string | null) =>
    value ? moment(value).format('YYYY-MM-DDTHH:mm') : moment().format('YYYY-MM-DDTHH:mm');
const toDateInput = (value?: string | null) => (value ? moment(value).format('YYYY-MM-DD') : '');

/** Issues or edits a debtor loyalty account. Holder and card identity are immutable on edit. */
export default function DebtorLoyaltyCardForm({ open, editData, onClose }: DebtorLoyaltyCardFormProps) {
    const isEditing = !!editData;

    const debtors = useDebtorList({ limit: 100, search: '', status: 'ACTIVE' }, { enabled: open });
    const memberships = useGetMemberships({ limit: 100, status: 'ACTIVE' }, { enabled: open });
    const eligibleCards = useGetEligibleLoyaltyCards({ limit: 100, search: '' }, { enabled: open && !isEditing });

    const createItemData = useCreateDebtorLoyaltyCard();
    const updateItemData = useUpdateDebtorLoyaltyCard();

    const form = useForm<DebtorLoyaltyCardCreateSchema | DebtorLoyaltyCardUpdateSchema>({
        resolver: zodResolver(isEditing ? debtorLoyaltyCardUpdateSchema : debtorLoyaltyCardCreateSchema),
        defaultValues: {
            debtorId: editData?.debtorId || '',
            loyaltyCardId: editData?.loyaltyCardId || '',
            membershipId: editData?.membershipId || '',
            issueDate: toDateTimeInput(editData?.issueDate),
            expiryDate: toDateInput(editData?.expiryDate),
            status: editData?.status || 'ACTIVE',
            ...(editData ? { id: editData.id } : {}),
        },
    });

    const { handleSubmit, control, reset, watch } = form;

    useEffect(() => {
        if (!open) return;
        reset({
            debtorId: editData?.debtorId || '',
            loyaltyCardId: editData?.loyaltyCardId || '',
            membershipId: editData?.membershipId || '',
            issueDate: toDateTimeInput(editData?.issueDate),
            expiryDate: toDateInput(editData?.expiryDate),
            status: editData?.status || 'ACTIVE',
            ...(editData ? { id: editData.id } : {}),
        });
    }, [open, editData]);

    const activeMemberships = (memberships?.data?.data?.rows || []).filter(
        (plan: MembershipDetails) => plan.status === 'ACTIVE',
    );
    const cardOptions = eligibleCards?.data?.data?.rows || [];
    const selectedMembership = activeMemberships.find((plan: MembershipDetails) => plan.id === watch('membershipId'));

    function onSubmit(values: DebtorLoyaltyCardCreateSchema | DebtorLoyaltyCardUpdateSchema) {
        const expiryDate = values.expiryDate
            ? moment(values.expiryDate).endOf('day').toISOString()
            : isEditing
              ? null
              : undefined;

        const payload = {
            debtorId: values.debtorId,
            loyaltyCardId: values.loyaltyCardId,
            membershipId: values.membershipId,
            issueDate: values.issueDate ? moment(values.issueDate).toISOString() : undefined,
            expiryDate,
            status: values.status || 'ACTIVE',
        };

        if (editData) {
            if (!editData.id) return toast.error('Debtor Card ID is required');
            return updateItemData.mutate({ ...payload, id: editData.id } as DebtorLoyaltyCardUpdateSchema, {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Debtor card update failed');
                        return;
                    }
                    toast.success('Debtor card updated successfully');
                    onClose();
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            });
        }

        createItemData.mutate(payload as DebtorLoyaltyCardCreateSchema, {
            onSuccess: (data) => {
                if (!data.success) {
                    toast.error(data.message || 'Debtor card issuance failed');
                    return;
                }
                toast.success('Debtor card issued successfully');
                onClose();
            },
            onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
        });
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[640px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Debtor Account' : 'Issue Card to Debtor'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid gap-3 py-2">
                            <div className="grid gap-2">
                                <Label>
                                    Debtor <MandatoryField />
                                </Label>
                                {isEditing ? (
                                    <div className="rounded-md border bg-gray-50 px-3 py-2 text-sm">
                                        {editData?.CompanyDebtor?.name || 'Selected debtor'}
                                        <span className="ml-2 text-xs text-gray-500">
                                            Holder cannot be changed after issuance.
                                        </span>
                                    </div>
                                ) : (
                                    <FormField
                                        control={control}
                                        name="debtorId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <SelectPopover
                                                        title="debtor"
                                                        options={(debtors?.data?.data?.rows || []).map(
                                                            (debtor: CompanyCreditor) => ({
                                                                label: `${debtor.name}${debtor.accountNumber ? ` (${debtor.accountNumber})` : ''}`,
                                                                value: debtor.id,
                                                            }),
                                                        )}
                                                        selectedValue={field.value}
                                                        onSelect={field.onChange}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label>
                                    Membership <MandatoryField />
                                </Label>
                                <FormField
                                    control={control}
                                    name="membershipId"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <SelectPopover
                                                    title="membership"
                                                    options={activeMemberships.map((plan: MembershipDetails) => ({
                                                        label: `${plan.name} (${plan.code})`,
                                                        value: plan.id,
                                                    }))}
                                                    selectedValue={field.value}
                                                    onSelect={field.onChange}
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                                {selectedMembership && (
                                    <p className="text-xs text-gray-500">
                                        {describeMembershipRules(selectedMembership)}
                                    </p>
                                )}
                            </div>

                            <div className="grid gap-2">
                                <Label>
                                    Physical card <MandatoryField />
                                </Label>
                                {isEditing ? (
                                    <div className="rounded-md border bg-gray-50 px-3 py-2 text-sm">
                                        {editData?.loyaltyCard?.name} ({editData?.loyaltyCard?.cardNumber})
                                        <span className="ml-2 text-xs text-gray-500">
                                            Use Replace to move the account to a different card.
                                        </span>
                                    </div>
                                ) : (
                                    <FormField
                                        control={control}
                                        name="loyaltyCardId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <SelectPopover
                                                        title="card"
                                                        options={cardOptions.map((card: LoyaltyCardDetails) => ({
                                                            label: `${card.name} (${card.cardNumber})`,
                                                            value: card.id,
                                                        }))}
                                                        selectedValue={field.value}
                                                        onSelect={field.onChange}
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="grid gap-2">
                                    <Label>Issue date</Label>
                                    <FormField
                                        control={control}
                                        name="issueDate"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input type="datetime-local" {...field} value={field.value || ''} />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                                <div className="grid gap-2">
                                    <Label>Expiry date</Label>
                                    <FormField
                                        control={control}
                                        name="expiryDate"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input type="date" {...field} value={field.value || ''} />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                                <p className="text-[10px] text-gray-500">Leave empty for no expiry.</p>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label>Status</Label>
                                <FormField
                                    control={control}
                                    name="status"
                                    render={({ field }) => (
                                        <FormItem>
                                            <Select value={field.value || 'ACTIVE'} onValueChange={field.onChange}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="ACTIVE">Active</SelectItem>
                                                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <p className="rounded-md bg-blue-50 p-3 text-xs text-blue-800">
                                A new account always starts at zero points. Points cannot be set or edited here.
                            </p>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={createItemData.isPending || updateItemData.isPending}
                            >
                                {isEditing ? 'Update Account' : 'Issue Card'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
