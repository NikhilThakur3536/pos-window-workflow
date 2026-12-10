import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { toast } from 'sonner';
import {
    B2CCustomerDetails,
    B2CCustomerCreateSchema,
    B2CCustomerUpdateSchema,
    b2cCustomerCreateSchema,
    b2cCustomerUpdateSchema,
    useCreateB2CCustomer,
    useUpdateB2CCustomer,
} from '@/api-queries/b2c-customers';

interface CustomerFormProps {
    open: boolean;
    onClose: () => void;
    editData: B2CCustomerDetails | null;
}

/** Registers/edits a POS customer. Name and phone are the only required fields. */
export default function CustomerForm({ open, editData, onClose }: CustomerFormProps) {
    const createCustomer = useCreateB2CCustomer();
    const updateCustomer = useUpdateB2CCustomer();
    const isEditing = !!editData;

    const form = useForm<B2CCustomerCreateSchema | B2CCustomerUpdateSchema>({
        resolver: zodResolver(isEditing ? b2cCustomerUpdateSchema : b2cCustomerCreateSchema),
        defaultValues: {
            name: editData?.name || '',
            phone: editData?.phone || '',
            email: editData?.email || '',
            address: editData?.address || '',
            status: editData?.status || 'ACTIVE',
            ...(editData ? { id: editData.id } : {}),
        },
    });

    const { handleSubmit, control } = form;

    const success = (data: { success: boolean; message?: string }, message: string) => {
        if (!data.success) {
            toast.error(data.message || message);
            return;
        }
        toast.success(message);
        form.reset();
        onClose();
    };

    const failure = (error: any) => {
        toast.error(error?.response?.data?.message || 'Internal Server Error!');
    };

    function onSubmit(values: B2CCustomerCreateSchema | B2CCustomerUpdateSchema) {
        // An empty optional email is omitted rather than sent as an invalid address.
        const payload = {
            ...values,
            ...(values.email === '' ? { email: undefined } : {}),
        };

        if (editData) {
            return updateCustomer.mutate(payload as B2CCustomerUpdateSchema, {
                onSuccess: (data) => success(data, 'Customer updated successfully'),
                onError: failure,
            });
        }

        createCustomer.mutate(payload as B2CCustomerCreateSchema, {
            onSuccess: (data) => success(data, 'Customer created successfully'),
            onError: failure,
        });
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Customer' : 'Add Customer'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid gap-4 py-2">
                            <div className="grid gap-2">
                                <Label>
                                    Name <MandatoryField />
                                </Label>
                                <FormField
                                    control={control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input placeholder="Customer name" {...field} />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label>
                                    Phone <MandatoryField />
                                </Label>
                                <FormField
                                    control={control}
                                    name="phone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input placeholder="0712345678" inputMode="tel" {...field} />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label>Email</Label>
                                <FormField
                                    control={control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Input
                                                    type="email"
                                                    placeholder="customer@example.com"
                                                    {...field}
                                                    value={field.value || ''}
                                                />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label>Address</Label>
                                <FormField
                                    control={control}
                                    name="address"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Textarea rows={2} placeholder="Optional address" {...field} />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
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
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={createCustomer.isPending || updateCustomer.isPending}
                            >
                                {isEditing ? 'Update Customer' : 'Create Customer'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
