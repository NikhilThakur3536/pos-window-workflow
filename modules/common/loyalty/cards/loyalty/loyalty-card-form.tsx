import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { generateUUIDForData } from '@/utils/helpers';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import {
    LoyaltyCardDetails,
    LoyaltyCardCreateSchema,
    LoyaltyCardUpdateSchema,
    LoyaltyCardFormSchema,
    loyaltyCardFormSchema,
    useCreateLoyaltyCard,
    useUpdateLoyaltyCard,
} from '@/api-queries/loyalty/loyalty-cards';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';

interface LoyaltyCardFormProps {
    open: boolean;
    onClose: () => void;
    editData: LoyaltyCardDetails | null;
}

type CreateMode = 'GENERATED' | 'PREPRINTED';

/** Physical card master create/edit. Card number and barcode are immutable after creation. */
export default function LoyaltyCardForm({ open, editData, onClose }: LoyaltyCardFormProps) {
    const createItemData = useCreateLoyaltyCard();
    const updateItemData = useUpdateLoyaltyCard();
    const isEditing = !!editData;
    const [mode, setMode] = useState<CreateMode>('GENERATED');
    // Generated once per creation attempt and retained across retries.
    const clientDocumentIdRef = useRef('');

    const form = useForm<LoyaltyCardFormSchema>({
        resolver: zodResolver(loyaltyCardFormSchema) as any,
        defaultValues: {
            name: editData?.name || '',
            description: editData?.description || '',
            status: editData?.status || 'ACTIVE',
            ...(editData ? { id: editData.id } : { clientDocumentId: '' }),
        },
    });

    const { handleSubmit, control, reset, setValue } = form;

    useEffect(() => {
        if (!open) return;
        clientDocumentIdRef.current = generateUUIDForData();
        setMode('GENERATED');
        reset({
            name: editData?.name || '',
            description: editData?.description || '',
            status: editData?.status || 'ACTIVE',
            ...(editData ? { id: editData.id } : { clientDocumentId: clientDocumentIdRef.current }),
        });
    }, [open, editData]);

    // Keep cardNumber/barcode out of generated mode so the backend creates them.
    useEffect(() => {
        if (isEditing || mode === 'PREPRINTED') return;
        setValue('cardNumber', undefined);
        setValue('barcode', undefined);
    }, [mode, isEditing]);

    function onSubmit(values: LoyaltyCardFormSchema) {
        if (editData) {
            if (!editData.id) return toast.error('Loyalty Card ID is required');

            return updateItemData.mutate(
                {
                    id: editData.id,
                    name: values.name,
                    description: values.description,
                    status: values.status,
                } as LoyaltyCardUpdateSchema,
                {
                    onSuccess: (data) => {
                        if (!data.success) {
                            toast.error(data.message || 'Loyalty Card updation failed');
                            return;
                        }
                        toast.success('Loyalty Card updated successfully');
                        onClose();
                    },
                    onError: (error: any) => {
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    },
                },
            );
        }

        if (!clientDocumentIdRef.current) clientDocumentIdRef.current = generateUUIDForData();

        createItemData.mutate(
            {
                ...(values as LoyaltyCardCreateSchema),
                clientDocumentId: clientDocumentIdRef.current,
                ...(mode === 'GENERATED' ? { cardNumber: undefined, barcode: undefined } : {}),
            },
            {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Loyalty Card creation failed');
                        return;
                    }
                    toast.success(
                        data.data?.cardNumber
                            ? `Loyalty Card ${data.data.cardNumber} created successfully`
                            : 'Loyalty Card created successfully',
                    );
                    onClose();
                },
                onError: (error: any) => {
                    // Form values and the retained UUID remain so the same request can be retried.
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Edit Loyalty Card' : 'Add New Loyalty Card'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit as any)} className="space-y-5">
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
                                                <Input placeholder="eg : Gold Loyalty Card" {...field} />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {!isEditing && (
                                <div className="grid gap-2">
                                    <Label>Card identifiers</Label>
                                    <Select value={mode} onValueChange={(value) => setMode(value as CreateMode)}>
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="GENERATED">Generate automatically</SelectItem>
                                            <SelectItem value="PREPRINTED">Use existing printed card</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <p className="text-[11px] text-gray-500">
                                        {mode === 'GENERATED'
                                            ? 'The backend generates a unique card number and barcode.'
                                            : 'Enter the identifiers already printed on the physical card. Leading zeros are kept.'}
                                    </p>
                                </div>
                            )}

                            {isEditing ? (
                                <div className="grid grid-cols-2 gap-3 rounded-md border bg-gray-50 p-3 text-sm">
                                    <div>
                                        <div className="text-xs text-gray-500">Card number</div>
                                        <div className="font-mono">{editData?.cardNumber}</div>
                                    </div>
                                    <div>
                                        <div className="text-xs text-gray-500">Barcode</div>
                                        <div className="font-mono">{editData?.barcode}</div>
                                    </div>
                                    <p className="col-span-2 text-[11px] text-amber-700">
                                        Card number and barcode cannot be changed after creation.
                                    </p>
                                </div>
                            ) : (
                                mode === 'PREPRINTED' && (
                                    <div className="grid grid-cols-2 gap-3">
                                        <div className="grid gap-2">
                                            <Label>
                                                Card number <MandatoryField />
                                            </Label>
                                            <FormField
                                                control={control}
                                                name="cardNumber"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormControl>
                                                            <Input
                                                                placeholder="0001234567"
                                                                inputMode="numeric"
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
                                            <Label>
                                                Barcode <MandatoryField />
                                            </Label>
                                            <FormField
                                                control={control}
                                                name="barcode"
                                                render={({ field }) => (
                                                    <FormItem>
                                                        <FormControl>
                                                            <Input
                                                                placeholder="0001234567"
                                                                inputMode="numeric"
                                                                {...field}
                                                                value={field.value || ''}
                                                            />
                                                        </FormControl>
                                                        <FormMessage className="!text-xs" />
                                                    </FormItem>
                                                )}
                                            />
                                        </div>
                                    </div>
                                )
                            )}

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
                                                    <SelectItem value="INACTIVE">Blocked</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label>Description</Label>
                                <FormField
                                    control={control}
                                    name="description"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Textarea
                                                    placeholder="Optional description of the loyalty card"
                                                    rows={3}
                                                    {...field}
                                                />
                                            </FormControl>
                                            <FormMessage />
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
                                disabled={createItemData.isPending || updateItemData.isPending}
                            >
                                {isEditing ? 'Update Loyalty Card' : 'Create Loyalty Card'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
