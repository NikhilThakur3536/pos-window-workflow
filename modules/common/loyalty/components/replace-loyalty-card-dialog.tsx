import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import SelectPopover from '@/components/select-popover';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import {
    LoyaltyCardDetails,
    LoyaltyCardOwnerType,
    useGetEligibleLoyaltyCards,
    useReplaceLoyaltyCard,
} from '@/api-queries/loyalty/loyalty-cards';

interface ReplaceLoyaltyCardDialogProps {
    open: boolean;
    onClose: () => void;
    ownerType: LoyaltyCardOwnerType;
    /** Customer/debtor points-account UUID. */
    accountId: string;
    holderName?: string;
    currentCardNumber?: string;
    currentMembershipName?: string;
    onSuccess?: () => void;
}

/**
 * Moves an existing points account to an unused physical card. The account, balance,
 * membership and validity stay the same; only the physical card changes.
 */
export default function ReplaceLoyaltyCardDialog({
    open,
    onClose,
    ownerType,
    accountId,
    holderName,
    currentCardNumber,
    currentMembershipName,
    onSuccess,
}: ReplaceLoyaltyCardDialogProps) {
    const [newLoyaltyCardId, setNewLoyaltyCardId] = useState('');
    const [reason, setReason] = useState('');
    const eligibleCards = useGetEligibleLoyaltyCards({ limit: 100, search: '' }, { enabled: open });
    const { mutate, isPending } = useReplaceLoyaltyCard();

    useEffect(() => {
        if (!open) return;
        setNewLoyaltyCardId('');
        setReason('');
    }, [open]);

    const cardOptions = eligibleCards?.data?.data?.rows || [];
    const canSubmit = !!accountId && !!newLoyaltyCardId && !!reason.trim() && !isPending;

    const handleSubmit = () => {
        if (!canSubmit) return;
        mutate(
            { ownerType, id: accountId, newLoyaltyCardId, reason: reason.trim() },
            {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Card replacement failed');
                        return;
                    }
                    toast.success('Card replaced successfully');
                    onSuccess?.();
                    onClose();
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[540px]">
                <DialogHeader>
                    <DialogTitle>Replace Card</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-2">
                    <div className="rounded-md border bg-gray-50 p-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Holder</span>
                            <span className="font-medium">{holderName || 'Selected account'}</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-gray-500">Current card</span>
                            <span className="font-mono">{currentCardNumber || '—'}</span>
                        </div>
                        {currentMembershipName && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Membership</span>
                                <span>{currentMembershipName}</span>
                            </div>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Replacement card <MandatoryField />
                        </Label>
                        <SelectPopover
                            title="replacement card"
                            options={cardOptions.map((card: LoyaltyCardDetails) => ({
                                label: `${card.name} (${card.cardNumber})`,
                                value: card.id,
                            }))}
                            selectedValue={newLoyaltyCardId}
                            onSelect={setNewLoyaltyCardId}
                        />
                        {!cardOptions.length && !eligibleCards.isLoading && (
                            <p className="text-xs text-amber-600">No unused active card is available.</p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Reason <MandatoryField />
                        </Label>
                        <Textarea
                            rows={3}
                            placeholder="e.g. Lost card, damaged card"
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                        />
                    </div>

                    <p className="rounded-md bg-amber-50 p-3 text-xs text-amber-800">
                        The old card will be deactivated. The points account, balance, plan and validity remain
                        unchanged. A blocked account stays blocked.
                    </p>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={!canSubmit}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Replace Card
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
