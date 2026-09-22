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
    UserTillUpdateSchema,
    userTillCreateSchema,
    userTillUpdateSchema,
    useCreateUserTill,
    useUpdateUserTill,
} from '@/api-queries/user/user-tills';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { TillDetails, useGetTills } from '@/api-queries/masters/tills';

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
    const updateItemData = useUpdateUserTill();

    const isEditing = !!editData;

    const form = useForm<UserTillCreateSchema | UserTillUpdateSchema>({
        resolver: zodResolver(isEditing ? userTillUpdateSchema : userTillCreateSchema),
        defaultValues: {
            tillId: editData?.tillId || '',
            userId,
            ...(editData ? { id: editData.id } : { timezone: moment.tz.guess() }),
        },
    });

    const { handleSubmit, control } = form;

    function onSubmit(values: UserTillCreateSchema | UserTillUpdateSchema) {
        if (editData) {
            if (!editData.id) return toast.error('Till ID is required');

            return updateItemData.mutate(values as UserTillUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('User Till updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('User Till updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(values as UserTillCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('User Till created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('User Till creation failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response.data.message || 'Internal Server Error!');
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
                    <DialogTitle>{isEditing ? 'Edit User Till' : 'Assign New Till'}</DialogTitle>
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
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                                {editData ? 'Update User Till' : 'Assign Till'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default UserTillForm;
