import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// APIs & Types
import {
    UserTillDetails,
    UserTillCreateSchema,
    userTillCreateSchema,
    useCreateUserTill,
} from '@/api-queries/user/user-tills';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { toast } from 'sonner';
import { TillDetails, useGetTills } from '@/api-queries/masters/tills';
import { AxiosError } from 'axios';

interface UserTillFormProps {
    open: boolean;
    onClose: () => void;
    editData: UserTillDetails | null;
    userId: string;
    userType: string;
    companyDebtorId?: string;
}

const UserTillForm = ({ open, editData, onClose, userId, userType, companyDebtorId }: UserTillFormProps) => {
    const tillsList = useGetTills({ scope: 'ALL' })?.data?.data?.rows;

    const isStoreCashier = userType === 'COMPANY-DEBTOR-USER';

    // Store cashiers may only be assigned a store till mapped to their own
    // companyDebtorId. Company/other cashiers may only be assigned company tills.
    const assignableTills = (tillsList || []).filter((till: TillDetails) =>
        isStoreCashier ? till.companyDebtorId === companyDebtorId : !till.companyDebtorId,
    );

    const createItemData = useCreateUserTill();

    const isEditing = !!editData;

    // Assignment and reassignment both go through tillAssign/create. The API never
    // accepts a userId/tillId change through tillAssign/update, and calling create
    // with the same till/user pair is safe: the backend returns the existing active
    // assignment instead of creating a duplicate.
    const form = useForm<UserTillCreateSchema>({
        resolver: zodResolver(userTillCreateSchema),
        defaultValues: {
            tillId: editData?.tillId || '',
            userId,
            timezone: moment.tz.guess(),
        },
    });

    const { handleSubmit, control, formState } = form;

    function onSubmit(values: UserTillCreateSchema) {
        const isReassign = isEditing && editData?.tillId !== values.tillId;

        createItemData.mutate(values, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success(
                        isReassign
                            ? `${editData?.till?.name || 'Till'} reassigned successfully`
                            : 'Till assigned successfully',
                    );
                    form.reset();
                    onClose();
                } else {
                    toast.error('Till assignment failed');
                }
            },
            onError: (error) => {
                // A till that still has an open cashier session cannot be reassigned.
                // Surface the backend message and keep the dialog open so the current
                // cashier assignment is never silently overwritten.
                const axiosError = error as AxiosError<{ message?: string }>;
                const message = axiosError?.response?.data?.message;
                if (axiosError?.response?.status === 409) {
                    toast.error(message || 'This till has an open cashier session. Close it before reassigning.');
                    return;
                }
                toast.error(message || 'Internal Server Error!');
            },
        });
    }

    function onOpenChange() {
        form.reset();
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[540px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Reassign Till' : 'Assign New Till'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="flex-1">
                            <FormField
                                control={control}
                                name="tillId"
                                render={({ field }) => (
                                    <FormItem className="flex-grow">
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="border-input !h-10 rounded-md border bg-white px-2 py-1">
                                                    <SelectValue placeholder="Assign a till" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {assignableTills.map((data: TillDetails) => (
                                                        <SelectItem key={data.id} value={data.id}>
                                                            {data.name} ({data.tillNumber})
                                                        </SelectItem>
                                                    ))}
                                    {assignableTills.length === 0 && (
                                        <div className="px-2 py-2 text-xs text-muted-foreground">
                                            {isStoreCashier
                                                ? 'No store till exists for this cashier\'s store.'
                                                : 'No company till exists.'}
                                        </div>
                                    )}
                                </SelectContent>
                            </Select>
                        </FormControl>
                        <FormMessage className="!-mt-2 !text-xs" />
                    </FormItem>
                )}
            />
            {isEditing && (
                <p className="text-xs text-muted-foreground">
                    Reassigning moves this cashier to the selected till. The current assignment is only replaced
                    once the new till has no open cashier session.
                </p>
            )}
        </div>

        <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
                Cancel
            </Button>
            <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={createItemData.isPending || formState.isSubmitting}
            >
                {createItemData.isPending
                    ? 'Saving...'
                    : isEditing
                      ? 'Reassign Till'
                      : 'Assign Till'}
            </Button>
        </div>
    </form>

                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default UserTillForm;
