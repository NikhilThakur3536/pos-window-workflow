import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import {
    useApproveStockDisposition,
    useCancelStockDisposition,
    useWriteOffStockDisposition,
    useReturnStockDispositionToSupplier,
    StockDisposition,
} from '@/api-queries/nst';
import ApprovalDialog from '@/components/approval/ApprovalDialog';

export type NSTActionType = 'APPROVE' | 'CANCEL' | 'WRITE_OFF' | 'RETURN';

const actionSchema = z.object({
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    reason: z.string().optional(),
});

type ActionValues = z.infer<typeof actionSchema>;

interface NSTActionsDialogProps {
    open: boolean;
    onClose: () => void;
    disposition: StockDisposition | null;
    action: NSTActionType;
}

const NSTActionsDialog = ({ open, onClose, disposition, action }: NSTActionsDialogProps) => {
    const [approvalOpen, setApprovalOpen] = useState(false);
    const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null);

    const approveMut = useApproveStockDisposition();
    const cancelMut = useCancelStockDisposition();
    const writeOffMut = useWriteOffStockDisposition();
    const returnMut = useReturnStockDispositionToSupplier();

    const form = useForm<ActionValues>({
        resolver: zodResolver(actionSchema),
        defaultValues: { quantity: disposition?.remainingQuantity ?? disposition?.allocatedQuantity ?? 1, reason: '' },
    });

    useEffect(() => {
        if (open) {
            form.reset({
                quantity: disposition?.remainingQuantity ?? disposition?.allocatedQuantity ?? 1,
                reason: '',
            });
            setApprovalOpen(false);
            setPendingApprovalId(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, disposition]);

    const isApprove = action === 'APPROVE';

    const runApprove = (approvalToken: string) => {
        if (!disposition) return;
        approveMut.mutate(
            {
                id: disposition.id,
                ...(disposition.companyDebtorId ? { companyDebtorId: disposition.companyDebtorId } : {}),
                reason: form.getValues('reason'),
                approvalToken,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('NST approved successfully');
                        onClose();
                    } else {
                        toast.error(data?.message || 'NST approval failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    const onSubmit = (values: ActionValues) => {
        if (!disposition) return;

        const payload = {
            id: disposition.id,
            ...(disposition.companyDebtorId ? { companyDebtorId: disposition.companyDebtorId } : {}),
            quantity: values.quantity,
            reason: values.reason,
        };

        const config = {
            onSuccess: (data: { success: boolean; message?: string }) => {
                if (data?.success) {
                    toast.success('NST updated successfully');
                    onClose();
                } else {
                    toast.error(data?.message || 'NST update failed');
                }
            },
            onError: (error: unknown) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        };

        if (action === 'CANCEL') cancelMut.mutate(payload, config);
        else if (action === 'WRITE_OFF') writeOffMut.mutate(payload, config);
        else if (action === 'RETURN') returnMut.mutate(payload, config);
    };

    const actionLabel = {
        APPROVE: 'Approve NST',
        CANCEL: 'Cancel NST',
        WRITE_OFF: 'Write-off NST',
        RETURN: 'Return to Supplier',
    }[action];

    return (
        <>
            <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className="sm:max-w-[500px]" onWheel={(e) => e.stopPropagation()}>
                    <DialogHeader>
                        <DialogTitle className="font-semibold">{actionLabel}</DialogTitle>
                    </DialogHeader>

                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        {!isApprove ? (
                            <div className="space-y-3">
                                <div>
                                    <Label className="gap-1 text-xs">
                                        Quantity <MandatoryField parentFontSize />
                                    </Label>
                                    <Input
                                        type="number"
                                        className="h-8 text-xs"
                                        {...form.register('quantity', { valueAsNumber: true })}
                                    />
                                    {form.formState.errors.quantity && (
                                        <p className="text-[10px] text-destructive">
                                            {form.formState.errors.quantity.message}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <Label className="text-xs">Reason</Label>
                                    <Textarea {...form.register('reason')} className="h-16 text-xs" />
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs">
                                This NST allocation requires supervisor approval. Completing this action will open the
                                supervisor approval flow.
                            </p>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type={isApprove ? 'button' : 'submit'}
                                className="bg-blue-600 hover:bg-blue-700"
                                onClick={() => {
                                    if (isApprove) {
                                        setPendingApprovalId(disposition?.approvalId || disposition?.id || null);
                                        setApprovalOpen(true);
                                    }
                                }}
                            >
                                Confirm
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            <ApprovalDialog
                open={approvalOpen}
                onClose={() => setApprovalOpen(false)}
                approvalRequestId={pendingApprovalId || undefined}
                actionLabel={actionLabel}
                onApproved={runApprove}
            />
        </>
    );
};

export default NSTActionsDialog;
