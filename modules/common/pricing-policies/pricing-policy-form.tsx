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
import SelectPopover from '@/components/select-popover';
import { useState } from 'react';
import { useGetUserGroups } from '@/api-queries/user-groups';
import { useGetUsers } from '@/api-queries/user';
import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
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

const SCOPE_OPTIONS: { value: string; label: string }[] = [
    { value: 'COMPANY', label: 'Company (all users)' },
    { value: 'GROUP', label: 'User Group' },
    { value: 'USER', label: 'User' },
    { value: 'SKU', label: 'Specific Product / SKU' },
];

const PricingPolicyForm = ({ open, editData, onClose }: PricingPolicyFormProps) => {
    const savePolicy = useSavePricingPolicy();
    const isEditing = !!editData;

    const initialScope: 'COMPANY' | 'GROUP' | 'USER' | 'SKU' = editData?.companyStockDetailId
        ? 'SKU'
        : editData?.groupId
          ? 'GROUP'
          : editData?.userId
            ? 'USER'
            : 'COMPANY';

    const form = useForm<PricingPolicySchema>({
        resolver: zodResolver(pricingPolicySchema),
        defaultValues: {
            name: editData?.name || '',
            transactionType: editData?.transactionType || 'POS',
            scope: initialScope,
            companyStockDetailId: editData?.companyStockDetailId || '',
            groupId: editData?.groupId || '',
            userId: editData?.userId || '',
            maxDiscountPercent: editData?.maxDiscountPercent || 0,
            maxDiscountAmount: editData?.maxDiscountAmount || 0,
            allowPriceOverride: editData?.allowPriceOverride || false,
            requireApprovalAboveLimit: editData?.requireApprovalAboveLimit || false,
            priority: editData?.priority || 10,
            status: editData?.status || 'ACTIVE',
        },
    });

    const { handleSubmit, control, watch, setValue } = form;
    const scope = watch('scope') || initialScope;

    // Scope option data
    const groups = useGetUserGroups({ limit: 100, offset: 0 })?.data?.data || [];
    const users = useGetUsers({ limit: 100, offset: 0 })?.data?.data || [];

    const [productSearch, setProductSearch] = useState('');
    const productsQuery = useCompanyStockDetailsList({
        limit: 20,
        offset: 0,
        status: 'ACTIVE',
        ...(productSearch ? { search: productSearch } : {}),
    });
    const products = productsQuery?.data?.data?.rows || [];

    const onSubmit = (values: PricingPolicySchema) => {
        const isCompanyScope = values.scope !== 'GROUP' && values.scope !== 'USER' && values.scope !== 'SKU';

        savePolicy.mutate(
            {
                name: values.name,
                transactionType: values.transactionType,
                maxDiscountPercent: values.maxDiscountPercent,
                maxDiscountAmount: values.maxDiscountAmount,
                allowPriceOverride: values.allowPriceOverride,
                requireApprovalAboveLimit: values.requireApprovalAboveLimit,
                priority: values.priority,
                status: values.status,
                ...(values.companyStockCategoryId ? { companyStockCategoryId: values.companyStockCategoryId } : {}),
                ...(isEditing && editData ? { id: editData.id } : {}),
                ...(isCompanyScope
                    ? { companyStockDetailId: null, groupId: null, userId: null }
                    : {
                          companyStockDetailId: values.scope === 'SKU' ? values.companyStockDetailId || null : null,
                          groupId: values.scope === 'GROUP' ? values.groupId || null : null,
                          userId: values.scope === 'USER' ? values.userId || null : null,
                      }),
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
            <DialogContent className="sm:max-w-[620px]">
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

                        {/* Rule scope */}
                        <FormField
                            control={control}
                            name="scope"
                            render={({ field }) => (
                                <FormItem className="space-y-2">
                                    <Label className="text-sm font-medium">Rule Scope</Label>
                                    <Select
                                        value={field.value || 'COMPANY'}
                                        onValueChange={(value) => {
                                            field.onChange(value);
                                            if (value === 'COMPANY') {
                                                setValue('companyStockDetailId', '');
                                                setValue('groupId', '');
                                                setValue('userId', '');
                                            }
                                        }}
                                    >
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select scope" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {SCOPE_OPTIONS.map((opt) => (
                                                <SelectItem key={opt.value} value={opt.value}>
                                                    {opt.label}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <FormMessage className="!text-xs" />
                                </FormItem>
                            )}
                        />

                        {scope === 'GROUP' && (
                            <FormField
                                control={control}
                                name="groupId"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            User Group <MandatoryField />
                                        </Label>
                                        <SelectPopover
                                            title="User Group"
                                            onlyTitle="Select user group"
                                            options={groups.map((g) => ({ label: g.name, value: g.id }))}
                                            selectedValue={field.value}
                                            onSelect={field.onChange}
                                        />
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />
                        )}

                        {scope === 'USER' && (
                            <FormField
                                control={control}
                                name="userId"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            User <MandatoryField />
                                        </Label>
                                        <SelectPopover
                                            title="User"
                                            onlyTitle="Select user"
                                            options={users.map((u) => ({
                                                label: `${u.firstName} ${u.surname}${u.staffNumber ? ` (${u.staffNumber})` : ''}`,
                                                value: u.id,
                                            }))}
                                            selectedValue={field.value}
                                            onSelect={field.onChange}
                                        />
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />
                        )}

                        {scope === 'SKU' && (
                            <FormField
                                control={control}
                                name="companyStockDetailId"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            Product / SKU <MandatoryField />
                                        </Label>
                                        <SelectPopover
                                            title="Product"
                                            onlyTitle="Search product / SKU..."
                                            options={products.map((p) => ({
                                                label: `${p.itemCode} - ${p.description}`,
                                                value: p.id,
                                            }))}
                                            selectedValue={field.value}
                                            onSelect={field.onChange}
                                            onSearch={setProductSearch}
                                            isSearching={productsQuery.isFetching}
                                        />
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />
                        )}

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