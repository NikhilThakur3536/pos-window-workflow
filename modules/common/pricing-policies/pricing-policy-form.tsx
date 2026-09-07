import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { Checkbox } from '@/components/ui/checkbox';
import { cleanDataPayload } from '@/utils/helpers';
import {
    pricingPolicySchema,
    PricingPolicySchema,
    PricingPolicyDetails,
    useSavePricingPolicy,
} from '@/api-queries/pricing-policy';

interface PricingPolicyFormProps {
    open: boolean;
    onClose: () => void;
    editData: PricingPolicyDetails | null;
}

const PricingPolicyForm = ({ open, editData, onClose }: PricingPolicyFormProps) => {
    const savePolicy = useSavePricingPolicy();
    const isEditing = !!editData;

    const form = useForm<PricingPolicySchema>({
        resolver: zodResolver(pricingPolicySchema),
        defaultValues: {
            name: editData?.name || '',
            transactionType: editData?.transactionType || 'POS',
            maxDiscountPercent: editData?.maxDiscountPercent || 0,
            maxDiscountAmount: editData?.maxDiscountAmount || 0,
            allowPriceOverride: editData?.allowPriceOverride || false,
            requireApprovalAboveLimit: editData?.requireApprovalAboveLimit || false,
            priority: editData?.priority || 10,
            status: editData?.status || 'ACTIVE',
        },
    });

    const { handleSubmit, control } = form;

    const onSubmit = (values: PricingPolicySchema) => {
        const payload = cleanDataPayload(values);

        savePolicy.mutate(
            {
                ...(payload as PricingPolicySchema),
                ...(isEditing && editData ? { id: editData.id } : {}),
                companyStockDetailId: null,
                groupId: null,
                userId: null,
            },
            {
                onSuccess: (res) => {
                    if (res?.success) {
                        toast.success(isEditing ? 'Pricing policy updated' : 'Pricing policy created');
                        form.reset();
                        onClose();
                    } else {
                        toast.error(res?.message || 'Failed to save pricing policy');
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Failed to save pricing policy');
                },
            },
        );
    };

    function onOpenChange() {
        form.reset();
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Pricing Policy' : 'Add Pricing Policy'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <FormField
                            control={control}
                            name="name"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <Label className="text-sm font-medium">
                                        Policy Name <MandatoryField />
                                    </Label>
                                    <FormControl>
                                        <Input placeholder="e.g. Retail POS Discount Limit" {...field} />
                                    </FormControl>
                                    <FormMessage className="!text-xs" />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={control}
                            name="transactionType"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <Label className="text-sm font-medium">
                                        Transaction Type <MandatoryField />
                                    </Label>
                                    <Select value={field.value} onValueChange={field.onChange}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select transaction type" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="POS">POS / Cash Sale</SelectItem>
                                            <SelectItem value="ACCOUNT_SALE">Account Sale</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage className="!text-xs" />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={control}
                                name="maxDiscountPercent"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            Max Discount % <MandatoryField />
                                        </Label>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                {...field}
                                                value={field.value ?? ''}
                                                onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={control}
                                name="maxDiscountAmount"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            Max Discount Amount <MandatoryField />
                                        </Label>
                                        <FormControl>
                                            <Input
                                                type="number"
                                                step="0.01"
                                                {...field}
                                                value={field.value ?? ''}
                                                onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                                            />
                                        </FormControl>
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={control}
                            name="priority"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <Label className="text-sm font-medium">
                                        Priority <MandatoryField />
                                    </Label>
                                    <FormControl>
                                        <Input
                                            type="number"
                                            step="1"
                                            {...field}
                                            value={field.value ?? ''}
                                            onChange={(e) => field.onChange(e.target.valueAsNumber || 0)}
                                        />
                                    </FormControl>
                                    <FormMessage className="!text-xs" />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={control}
                                name="allowPriceOverride"
                                render={({ field }) => (
                                    <FormItem className="flex items-center gap-2 space-y-0">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <Label className="text-sm">Allow price override</Label>
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={control}
                                name="requireApprovalAboveLimit"
                                render={({ field }) => (
                                    <FormItem className="flex items-center gap-2 space-y-0">
                                        <FormControl>
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        </FormControl>
                                        <Label className="text-sm">Require approval above limit</Label>
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={control}
                            name="status"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <Label className="text-sm font-medium">Status</Label>
                                    <Select value={field.value} onValueChange={field.onChange}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select status" />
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

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700" disabled={savePolicy.isPending}>
                                {savePolicy.isPending ? 'Saving...' : isEditing ? 'Update Policy' : 'Create Policy'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default PricingPolicyForm;
