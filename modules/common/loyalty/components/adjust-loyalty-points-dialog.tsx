import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { generateUUIDForData } from '@/utils/helpers';
import { LoyaltyCardOwnerType, useAdjustLoyaltyPoints } from '@/api-queries/loyalty/loyalty-cards';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';

interface AdjustLoyaltyPointsDialogProps {
    open: boolean;
    onClose: () => void;
    ownerType: LoyaltyCardOwnerType;
    /** Customer/debtor points-account UUID. */
    accountId: string;
    holderName?: string;
    cardNumber?: string;
    currentBalance: number;
    onSuccess?: () => void;
}

/**
 * Permission-controlled points adjustment. Positive points add, negative points deduct.
 * The client document UUID is generated once per dialog attempt and retained when a failed
 * request is retried, so the backend can reject an accidental double adjustment.
 */
export default function AdjustLoyaltyPointsDialog({
    open,
    onClose,
    ownerType,
    accountId,
    holderName,
    cardNumber,
    currentBalance,
    onSuccess,
}: AdjustLoyaltyPointsDialogProps) {
    const [signedPoints, setSignedPoints] = useState('');
    const [reason, setReason] = useState('');
    const [confirmed, setConfirmed] = useState(false);
    const clientDocumentIdRef = useRef('');

    const { mutate, isPending } = useAdjustLoyaltyPoints();

    useEffect(() => {
        if (!open) return;
        setSignedPoints('');
        setReason('');
        setConfirmed(false);
        clientDocumentIdRef.current = generateUUIDForData();
    }, [open]);

    const points = Number(signedPoints);
    const isWholeNumber = Number.isInteger(points);
    const canSubmit =
        !!accountId && !!signedPoints && isWholeNumber && points !== 0 && !!reason.trim() && confirmed && !isPending;
    const projectedBalance = currentBalance + (isWholeNumber ? points : 0);

    const handleSubmit = () => {
        if (!canSubmit) return;
        if (!clientDocumentIdRef.current) clientDocumentIdRef.current = generateUUIDForData();

        mutate(
            {
                ownerType,
                accountId,
                signedPoints: points,
                reason: reason.trim(),
                clientDocumentId: clientDocumentIdRef.current,
            },
            {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Points adjustment failed');
                        return;
                    }
                    toast.success('Points adjusted successfully');
                    onSuccess?.();
                    onClose();
                },
                // Keep the values and the retained UUID so the same request can be retried.
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[520px]">
                <DialogHeader>
                    <DialogTitle>Adjust Points</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-2">
                    <div className="rounded-md border bg-gray-50 p-3 text-sm">
                        <div className="flex justify-between">
                            <span className="text-gray-500">Holder</span>
                            <span className="font-medium">{holderName || 'Selected account'}</span>
                        </div>
                        {cardNumber && (
                            <div className="flex justify-between">
                                <span className="text-gray-500">Card</span>
                                <span className="font-mono">{cardNumber}</span>
                            </div>
                        )}
                        <div className="flex justify-between">
                            <span className="text-gray-500">Current balance</span>
                            <span className="font-semibold">{currentBalance} points</span>
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Signed points <MandatoryField />
                        </Label>
                        <Input
                            type="number"
                            step={1}
                            placeholder="e.g. 50 to add, -20 to deduct"
                            value={signedPoints}
                            onChange={(event) => setSignedPoints(event.target.value)}
                        />
                        <p className="text-[11px] text-gray-500">Whole points only. Positive adds, negative deducts.</p>
                        {!!signedPoints && !isWholeNumber && (
                            <p className="text-xs text-red-500">Enter a whole number of points.</p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Reason <MandatoryField />
                        </Label>
                        <Textarea
                            rows={3}
                            placeholder="Explain why this balance is being corrected"
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                        />
                    </div>

                    <div className="rounded-md border bg-blue-50 p-3 text-sm text-blue-800">
                        Balance after adjustment:{' '}
                        <span className="font-semibold">
                            {isWholeNumber ? projectedBalance : currentBalance} points
                        </span>
                        {projectedBalance < 0 && (
                            <span className="ml-1 text-red-600">
                                A negative balance blocks redemption until enough points are earned.
                            </span>
                        )}
                    </div>

                    <label className="flex items-start gap-2 text-sm">
                        <input
                            type="checkbox"
                            className="mt-1"
                            checked={confirmed}
                            onChange={(event) => setConfirmed(event.target.checked)}
                        />
                        <span>I confirm this adjustment is authorised and recorded against my user.</span>
                    </label>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={!canSubmit}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Confirm Adjustment
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
