import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// APIs & Types
import {
    MEMBERSHIP_STATUS_OPTIONS,
    MembershipDetails,
    MembershipCreateSchema,
    MembershipUpdateSchema,
    MembershipFormSchema,
    describeMembershipRules,
    membershipFormSchema,
    useCreateMembership,
    useUpdateMembership,
} from '@/api-queries/loyalty/memberships';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { toast } from 'sonner';
import { Textarea } from '@/components/ui/textarea';
import { useAuthUser } from '@/stores/auth-user.store';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';

interface MembershipFormProps {
    open: boolean;
    onClose: () => void;
    editData: MembershipDetails | null;
}

const MembershipForm = ({ open, editData, onClose }: MembershipFormProps) => {
    const createItemData = useCreateMembership();
    const updateItemData = useUpdateMembership();
    const companyId = useAuthUser((state) => state?.user?.companyId);
    const domainId = useAuthUser((state) => state?.user?.domainId);

    const isEditing = !!editData;

    const form = useForm<MembershipFormSchema>({
        resolver: zodResolver(membershipFormSchema) as any,
        defaultValues: {
            name: editData?.name || '',
            code: editData?.code || '',
            pointsPerSpending: editData?.pointsPerSpending ?? 0,
            redeemRate: editData?.redeemRate ?? 0,
            description: editData?.description || '',
            status: editData?.status || 'ACTIVE',
            ...(editData ? { id: editData.id } : { timezone: moment.tz.guess(), companyId, domainId }),
        },
    });

    const { handleSubmit, control, watch } = form;

    // Live explanation of the rules the cashier will see while this plan is in use.
    const pointsPerSpending = watch('pointsPerSpending');
    const redeemRate = watch('redeemRate');
    const ruleExplanation = describeMembershipRules({
        pointsPerSpending: Number(pointsPerSpending),
        redeemRate: Number(redeemRate),
    });

    function onSubmit(values: MembershipFormSchema) {
        if (editData) {
            if (!editData.id) return toast.error('Membership ID is required');

            return updateItemData.mutate(values as MembershipUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Membership updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error(data?.message || 'Membership updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(values as MembershipCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Membership created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error(data?.message || 'Membership creation failed');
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
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Membership' : 'Add New Membership'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-6">
                        <div className="mb-0 grid gap-6 py-4">
                            <div className="flex items-start gap-4">
                                <Label htmlFor="name" className="min-w-[120px] text-sm font-medium">
                                    Name <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input placeholder="eg : Gold" {...field} />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="code" className="min-w-[120px] text-sm font-medium">
                                    Code <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="code"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input placeholder="eg : GOLD_PREMIUM" {...field} />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="pointsPerSpending" className="min-w-[120px] text-sm font-medium">
                                    Spend per point
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="pointsPerSpending"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        placeholder="eg : 10 (0 disables earning)"
                                                        {...field}
                                                        value={Number.isFinite(field.value) ? field.value : ''}
                                                        onChange={(e) =>
                                                            field.onChange(
                                                                e.target.value === ''
                                                                    ? undefined
                                                                    : e.target.valueAsNumber,
                                                            )
                                                        }
                                                    />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="redeemRate" className="min-w-[120px] text-sm font-medium">
                                    Value per point
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="redeemRate"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        placeholder="eg : 0.5 (0 disables redemption)"
                                                        {...field}
                                                        value={Number.isFinite(field.value) ? field.value : ''}
                                                        onChange={(e) =>
                                                            field.onChange(
                                                                e.target.value === ''
                                                                    ? undefined
                                                                    : e.target.valueAsNumber,
                                                            )
                                                        }
                                                    />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="status" className="mt-2 min-w-[120px] text-sm font-medium">
                                    Status
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="status"
                                        render={({ field }) => (
                                            <FormItem>
                                                <Select value={field.value} onValueChange={field.onChange}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select status" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {MEMBERSHIP_STATUS_OPTIONS.map((option) => (
                                                            <SelectItem key={option.value} value={option.value}>
                                                                {option.label}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="description" className="mt-2 min-w-[120px] text-sm font-medium">
                                    Description <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="description"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Textarea
                                                        placeholder="Please enter Description of the membership"
                                                        rows={4}
                                                        {...field}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div className="rounded-md border border-blue-100 bg-blue-50 p-3 text-xs text-blue-800">
                                <span className="font-semibold">Rule preview: </span>
                                {ruleExplanation}
                            </div>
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
                                {editData ? 'Update Membership' : 'Create Membership'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default MembershipForm;
