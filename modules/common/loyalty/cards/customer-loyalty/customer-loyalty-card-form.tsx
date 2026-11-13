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
import { useGetB2CCustomers, B2CCustomerDetails } from '@/api-queries/b2c-customers';
import { MembershipDetails, useGetMemberships, describeMembershipRules } from '@/api-queries/loyalty/memberships';
import { useGetEligibleLoyaltyCards, LoyaltyCardDetails } from '@/api-queries/loyalty/loyalty-cards';
import {
    CustomerLoyaltyCardDetails,
    CustomerLoyaltyCardCreateSchema,
    CustomerLoyaltyCardUpdateSchema,
    customerLoyaltyCardCreateSchema,
    customerLoyaltyCardUpdateSchema,
    useCreateCustomerLoyaltyCard,
    useUpdateCustomerLoyaltyCard,
} from '@/api-queries/loyalty/customer-cards';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';

interface CustomerLoyaltyCardFormProps {
    open: boolean;
    onClose: () => void;
    editData: CustomerLoyaltyCardDetails | null;
}

const toDateTimeInput = (value?: string | null) =>
    value ? moment(value).format('YYYY-MM-DDTHH:mm') : moment().format('YYYY-MM-DDTHH:mm');
const toDateInput = (value?: string | null) => (value ? moment(value).format('YYYY-MM-DD') : '');

/** Issues or edits a customer loyalty account. Holder and card identity are immutable on edit. */
export default function CustomerLoyaltyCardForm({ open, editData, onClose }: CustomerLoyaltyCardFormProps) {
    const isEditing = !!editData;

    const customers = useGetB2CCustomers({ limit: 100, search: '', status: 'ACTIVE' }, { enabled: open });
    const memberships = useGetMemberships({ limit: 100, status: 'ACTIVE' }, { enabled: open });
    // Eligible endpoint only: never populate the issue dropdown from the unfiltered /all list.
    const eligibleCards = useGetEligibleLoyaltyCards({ limit: 100, search: '' }, { enabled: open && !isEditing });

    const createItemData = useCreateCustomerLoyaltyCard();
    const updateItemData = useUpdateCustomerLoyaltyCard();

    const form = useForm<CustomerLoyaltyCardCreateSchema | CustomerLoyaltyCardUpdateSchema>({
        resolver: zodResolver(isEditing ? customerLoyaltyCardUpdateSchema : customerLoyaltyCardCreateSchema),
        defaultValues: {
            customerId: editData?.customerId || '',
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
            customerId: editData?.customerId || '',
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

    function onSubmit(values: CustomerLoyaltyCardCreateSchema | CustomerLoyaltyCardUpdateSchema) {
        const expiryDate = values.expiryDate
            ? moment(values.expiryDate).endOf('day').toISOString()
            : isEditing
              ? null
              : undefined;

        const payload = {
            customerId: values.customerId,
            loyaltyCardId: values.loyaltyCardId,
            membershipId: values.membershipId,
            issueDate: values.issueDate ? moment(values.issueDate).toISOString() : undefined,
            expiryDate,
            status: values.status || 'ACTIVE',
        };

        if (editData) {
            if (!editData.id) return toast.error('Customer Card ID is required');
            return updateItemData.mutate({ ...payload, id: editData.id } as CustomerLoyaltyCardUpdateSchema, {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Customer card update failed');
                        return;
                    }
                    toast.success('Customer card updated successfully');
                    onClose();
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            });
        }

        createItemData.mutate(payload as CustomerLoyaltyCardCreateSchema, {
            onSuccess: (data) => {
                if (!data.success) {
                    toast.error(data.message || 'Customer card issuance failed');
                    return;
                }
                toast.success('Customer card issued successfully');
                onClose();
            },
            onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
        });
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[640px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Customer Account' : 'Issue Card to Customer'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid gap-3 py-2">
                            <div className="grid gap-2">
                                <Label>
                                    Customer <MandatoryField />
                                </Label>
                                {isEditing ? (
                                    <div className="rounded-md border bg-gray-50 px-3 py-2 text-sm">
                                        {editData?.customer?.name || 'Selected customer'}
                                        <span className="ml-2 text-xs text-gray-500">
                                            Holder cannot be changed after issuance.
                                        </span>
                                    </div>
                                ) : (
                                    <FormField
                                        control={control}
                                        name="customerId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <SelectPopover
                                                        title="customer"
                                                        options={(customers?.data?.data?.rows || []).map(
                                                            (customer: B2CCustomerDetails) => ({
                                                                label: `${customer.name} (${customer.phone})`,
                                                                value: customer.id,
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
