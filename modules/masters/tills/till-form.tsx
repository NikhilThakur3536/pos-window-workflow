import moment from 'moment-timezone';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useDebtorList } from '@/api-queries/debtor';

// APIs & Types
import {
    TillDetails,
    TillCreateSchema,
    TillUpdateSchema,
    tillCreateSchema,
    tillUpdateSchema,
    useCreateTill,
    useUpdateTill,
} from '@/api-queries/masters/tills';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';

interface TillFormProps {
    open: boolean;
    onClose: () => void;
    editData: TillDetails | null;
}

type TillScope = 'COMPANY' | 'STORE';

const TillForm = ({ open, editData, onClose }: TillFormProps) => {
    const createItemData = useCreateTill();
    const updateItemData = useUpdateTill();

    const isEditing = !!editData;
    const isStoreTill = !!editData?.companyDebtorId;

    const { data: storeData } = useDebtorList({ limit: 1000, offset: 0 });
    const stores = storeData?.data?.rows || [];

    const [scope, setScope] = useState<TillScope>(isStoreTill ? 'STORE' : 'COMPANY');
    const [companyDebtorId, setCompanyDebtorId] = useState(editData?.companyDebtorId || '');

    const form = useForm<TillCreateSchema | TillUpdateSchema>({
        resolver: zodResolver(isEditing ? tillUpdateSchema : tillCreateSchema),
        defaultValues: {
            name: editData?.name || '',
            tillNumber: editData?.tillNumber || '',
            terminalId: editData?.terminalId || '',
            cashThreshold:
                editData?.cashThreshold !== undefined && editData?.cashThreshold !== null
                    ? Number(editData.cashThreshold)
                    : undefined,
            ...(editData ? { id: editData.id } : { timezone: moment.tz.guess() }),
        },
    });

    const { handleSubmit, control } = form;

    function onSubmit(values: TillCreateSchema | TillUpdateSchema) {
        const payload = {
            ...values,
            ...(scope === 'STORE' && companyDebtorId ? { companyDebtorId } : {}),
        };

        if (editData) {
            if (!editData.id) return toast.error('Till ID is required');

            return updateItemData.mutate(payload as TillUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Till updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('Till updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(payload as TillCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Till created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Till creation failed');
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
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Till' : 'Register New Till'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="mb-0 grid gap-6 py-4">
                            <div className="flex items-start gap-4">
                                <Label className="min-w-[120px] text-sm font-medium">Till Scope</Label>
                                <div className="flex-1">
                                    <Select value={scope} onValueChange={(value) => setScope(value as TillScope)}>
                                        <SelectTrigger className="h-9">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="COMPANY">Company Till</SelectItem>
                                            <SelectItem value="STORE">Store Till</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Company tills are shared across the company. Store tills belong to a single store and
                                        can only be accessed by that store&apos;s cashiers.
                                    </p>
                                </div>
                            </div>

                            {scope === 'STORE' && (
                                <div className="flex items-start gap-4">
                                    <Label className="mt-2 min-w-[120px] text-sm font-medium">
                                        Store <MandatoryField />
                                    </Label>
                                    <div className="flex-1">
                                        <Select value={companyDebtorId} onValueChange={setCompanyDebtorId}>
                                            <SelectTrigger className="h-9">
                                                <SelectValue placeholder="Select a store" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {stores.map((store) => (
                                                    <SelectItem key={store.id} value={store.id}>
                                                        {store.name || store.id}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            )}

                            <div className="flex items-start gap-4">
                                <Label htmlFor="name" className="min-w-[120px] text-sm font-medium">
                                    Till Name <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input placeholder="eg : Till 3" {...field} />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormMessage />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="tillNumber" className="min-w-[120px] text-sm font-medium">
                                    Till Number <MandatoryField />
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="tillNumber"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input placeholder="eg : TILL0003" {...field} />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormMessage />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="terminalId" className="mt-2 min-w-[120px] text-sm font-medium">
                                    Terminal ID :
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="terminalId"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input placeholder="eg : JDHDHDH-1HDIHDKJD-HDHD" {...field} />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormMessage />
                                </div>
                            </div>

                            <div className="flex items-start gap-4">
                                <Label htmlFor="cashThreshold" className="mt-2 min-w-[120px] text-sm font-medium">
                                    Cash Threshold :
                                </Label>
                                <div className="flex-1">
                                    <FormField
                                        control={control}
                                        name="cashThreshold"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        placeholder="Maximum allowed cash in till before alert (e.g. 1000.00)"
                                                        value={field.value ?? ''}
                                                        onChange={(e) =>
                                                            field.onChange(
                                                                e.target.value === '' ? undefined : e.target.valueAsNumber,
                                                            )
                                                        }
                                                    />
                                                </FormControl>
                                                <FormMessage className="!-mt-1 !text-xs" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormMessage />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                                {editData ? 'Update Till' : 'Register Till'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default TillForm;
