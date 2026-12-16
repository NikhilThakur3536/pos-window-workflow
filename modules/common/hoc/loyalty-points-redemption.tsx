import { useEffect, useMemo, useRef, useState } from 'react';
import {
    getLoyaltyDiscount,
    LoyaltyPointRedemptionDetails,
    useGetAccountSaleLoyalty,
    useGetAccountSaleLoyaltyMt,
    useGetCashSaleLoyalty,
} from '@/api-queries/loyalty';
import {
    getUsableAssignment,
    useResolveLoyaltyCard,
    type ResolvedLoyaltyCard,
} from '@/api-queries/loyalty/loyalty-cards';
import { describeMembershipRules } from '@/api-queries/loyalty/memberships';
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthUser } from '@/stores/auth-user.store';

export interface LoyaltyPointsRedemptionProps {
    open: boolean;
    onClose: () => void;
    /** Required for cash sales when redeeming/earning against a card. */
    customerId?: string;
    /** Required for account sales. */
    debtorId?: string;
    totalAmount: number;
    onApply: (data: LoyaltyPointRedemptionDetails) => void;
    saleType: 'ACCOUNT_SALE' | 'CASH_SALE';
    /** Optional pre-resolved card number (for example from a prior scan). */
    initialCardNumber?: string;
    /** Account multi-tax screens preview through debtorInvoicingOrder/mt/checkout-loyalty. */
    multiTax?: boolean;
}

const REDEMPTION_UNAVAILABLE_MESSAGE = 'Redemption is not available right now. Earning still applies.';

/**
 * Cashier-facing loyalty dialog.
 *
 * The cashier scans the printed barcode (or types the card number), the card is resolved and
 * checked for a usable assignment, then the backend preview is asked for the earning and
 * redemption figures. Redeem Points defaults to 0 and only whole points can be chosen.
 * Applying the dialog never writes points; the sale posting endpoint does that.
 */
const LoyaltyPointsRedemption = ({
    open,
    onClose,
    customerId,
    debtorId,
    totalAmount,
    onApply,
    saleType,
    initialCardNumber,
    multiTax = false,
}: LoyaltyPointsRedemptionProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const [cardInput, setCardInput] = useState(initialCardNumber || '');
    const [resolvedCard, setResolvedCard] = useState<ResolvedLoyaltyCard | null>(null);
    const [resolvedCardNumber, setResolvedCardNumber] = useState('');
    const [redeemPointsInput, setRedeemPointsInput] = useState('0');
    const [holderError, setHolderError] = useState('');
    const previewRequestRef = useRef(0);
    // Latest clamp inputs for the debounced preview. Held in a ref (not effect deps) so the
    // preview effect never depends on values derived from the preview response itself —
    // see the effect below for why that would loop.
    const previewClampRef = useRef({ canRedeem: false, maxRedeemable: 0 });

    const resolveMutation = useResolveLoyaltyCard();
    const cashPreview = useGetCashSaleLoyalty();
    const accountPreview = useGetAccountSaleLoyalty();
    const accountPreviewMt = useGetAccountSaleLoyaltyMt();
    const previewMutation = saleType === 'ACCOUNT_SALE' ? (multiTax ? accountPreviewMt : accountPreview) : cashPreview;
    const assignment = useMemo(() => getUsableAssignment(resolvedCard), [resolvedCard]);
    const membership = assignment?.membership;
    // Redemption is decided by the backend alone (cloud only): being online is not enough on a
    // local backend. When it says no, nothing is redeemed whatever else the preview carries.
    const rawPreview = previewMutation.data?.data;
    const preview =
        rawPreview?.redemptionAvailable === false
            ? {
                  ...rawPreview,
                  redeemPointsApplied: 0,
                  redeemPoints: 0,
                  loyaltyDiscountAmount: 0,
                  redeemableValue: 0,
                  finalPayableAmount: totalAmount,
              }
            : rawPreview;

    const holderId = saleType === 'ACCOUNT_SALE' ? debtorId : customerId;
    const assignmentHolderId = saleType === 'ACCOUNT_SALE' ? assignment?.debtorId : assignment?.customerId;

    const usable =
        !!resolvedCard &&
        resolvedCard.status === 'ACTIVE' &&
        !!assignment &&
        assignment.status !== 'INACTIVE' &&
        assignment.isExpired !== true &&
        assignment.isNotYetActive !== true &&
        assignment.usable !== false;

    const holderMatches = !holderId || !assignmentHolderId || holderId === assignmentHolderId;
    const canUseCard = usable && holderMatches && !!holderId;

    const availablePoints = Number(preview?.availablePoints ?? assignment?.availablePoints ?? 0);
    const maxRedeemable = Math.max(0, Number(preview?.maxRedeemablePoints ?? 0));
    const redemptionAvailable = preview?.redemptionAvailable !== false;
    const redemptionUnavailableMessage = preview?.redemptionMessage || REDEMPTION_UNAVAILABLE_MESSAGE;
    const requestedRedeemPoints = Number(redeemPointsInput || 0);
    const canRedeem = canUseCard && redemptionAvailable && maxRedeemable > 0;
    previewClampRef.current = { canRedeem, maxRedeemable };
    const redemptionBlockedReason = !canUseCard
        ? holderError || 'Resolve an eligible card that belongs to the selected holder.'
        : !holderMatches
          ? 'This card belongs to a different holder.'
          : !redemptionAvailable
            ? redemptionUnavailableMessage
            : availablePoints <= 0
              ? 'No points are available for redemption.'
              : '';

    const reset = () => {
        setCardInput(initialCardNumber || '');
        setResolvedCard(null);
        setResolvedCardNumber('');
        setRedeemPointsInput('0');
        setHolderError('');
        previewMutation.reset();
        resolveMutation.reset();
    };

    useEffect(() => {
        if (!open) {
            reset();
            return;
        }
        if (initialCardNumber) {
            handleResolve(initialCardNumber);
        }
    }, [open]);

    const handleResolve = (value?: string) => {
        const lookup = (value ?? cardInput).trim();
        if (!lookup) return;

        setHolderError('');
        previewMutation.reset();

        const applyResolved = (card: ResolvedLoyaltyCard) => {
            const resolvedAssignment = getUsableAssignment(card);
            const resolvedHolderId =
                saleType === 'ACCOUNT_SALE' ? resolvedAssignment?.debtorId : resolvedAssignment?.customerId;
            const expectedHolderId = saleType === 'ACCOUNT_SALE' ? debtorId : customerId;

            if (expectedHolderId && resolvedHolderId && resolvedHolderId !== expectedHolderId) {
                setHolderError('This loyalty card belongs to a different holder.');
            }

            // Sales must use the card number returned by resolve; the printed barcode can differ.
            setResolvedCard(card);
            setResolvedCardNumber(card.cardNumber);
            setRedeemPointsInput('0');
        };

        resolveMutation.mutate(
            { barcode: lookup },
            {
                onSuccess: (data) => {
                    if (data.success && data.data) applyResolved(data.data);
                },
                onError: () => {
                    resolveMutation.mutate(
                        { cardNumber: lookup },
                        {
                            onSuccess: (data) => {
                                if (data.success && data.data) applyResolved(data.data);
                            },
                            onError: (error: any) =>
                                toast.error(error?.response?.data?.message || 'Loyalty card not found'),
                        },
                    );
                },
            },
        );
    };

    // Re-run the preview when the basket, resolved card or chosen points change. The preview
    // only reads figures; it never writes points.
    //
    // Only genuine inputs are dependencies. `maxRedeemable` / `canRedeem` are derived from
    // the preview response, so listing them re-fired this effect on every response and
    // hammered `checkout-loyalty` in an endless loop. They are read from `previewClampRef`
    // instead, so the request now fires once per real change (open/validate or a points edit).
    useEffect(() => {
        if (!open || !canUseCard || !resolvedCardNumber || !holderId) return;
        if (!Number.isInteger(requestedRedeemPoints) || requestedRedeemPoints < 0) return;
        const { canRedeem: canRedeemNow, maxRedeemable: maxRedeemableNow } = previewClampRef.current;
        const effectivePoints = canRedeemNow ? Math.min(requestedRedeemPoints, maxRedeemableNow) : 0;

        const requestId = ++previewRequestRef.current;
        const timer = setTimeout(() => {
            if (!open) return;
            previewMutation.mutate(
                {
                    ...(saleType === 'ACCOUNT_SALE' ? { debtorId, companyDebtorId: debtorId } : { customerId }),
                    loyaltyCardNumber: resolvedCardNumber,
                    totalAmount,
                    redeemPoints: effectivePoints,
                },
                {
                    onError: (error: any) => {
                        if (requestId !== previewRequestRef.current) return;
                        toast.error(error?.response?.data?.message || 'Unable to preview loyalty points');
                    },
                },
            );
        }, 350);

        return () => clearTimeout(timer);
    }, [
        open,
        canUseCard,
        resolvedCardNumber,
        holderId,
        totalAmount,
        requestedRedeemPoints,
        saleType,
        debtorId,
        customerId,
        multiTax,
    ]);

    const appliedRedeemPoints = Number(preview?.redeemPointsApplied ?? 0);
    const loyaltyDiscountAmount = getLoyaltyDiscount(preview);

    const handleApply = () => {
        if (!preview || !resolvedCardNumber) return;
        onApply({
            ...preview,
            loyaltyCardNumber: resolvedCardNumber,
            customerId: saleType === 'CASH_SALE' ? customerId : undefined,
            debtorId: saleType === 'ACCOUNT_SALE' ? debtorId : undefined,
            redeemPoints: appliedRedeemPoints,
            redeemPointsApplied: appliedRedeemPoints,
            loyaltyDiscountAmount,
            // Legacy alias retained for the existing payment screen.
            redeemableValue: loyaltyDiscountAmount,
        });
        onClose();
    };

    const earnedPoints = Number(preview?.earnedPoints ?? 0);
    const balanceAfterSale = Number(preview?.balanceAfterSale ?? availablePoints - appliedRedeemPoints + earnedPoints);

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-h-[92vh] max-w-lg overflow-y-auto">
                <DialogTitle className="text-lg font-semibold text-green-800">Loyalty Points</DialogTitle>

                <div className="space-y-4">
                    <div>
                        <div className="flex gap-2">
                            <Input
                                autoFocus
                                placeholder="Scan barcode or enter card number"
                                value={cardInput}
                                onChange={(event) => setCardInput(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === 'Enter') handleResolve();
                                }}
                                disabled={resolveMutation.isPending}
                            />
                            <Button
                                onClick={() => handleResolve()}
                                disabled={!cardInput.trim() || resolveMutation.isPending}
                                className="w-24"
                            >
                                {resolveMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Validate'}
                            </Button>
                        </div>
                        {holderError && <p className="mt-1 text-xs text-red-500">{holderError}</p>}
                    </div>

                    {resolvedCard && assignment && (
                        <Card className="mt-2 !gap-0 rounded-2xl border bg-gradient-to-br from-gray-50 to-white py-3 shadow-md">
                            <CardHeader className="border-b !pb-2">
                                <CardTitle className="flex items-center justify-between text-lg font-semibold text-gray-800">
                                    <div>
                                        <div>{membership?.name || 'Loyalty member'}</div>
                                        <div className="text-sm font-medium text-gray-500">
                                            {assignment.customer?.name || assignment.debtor?.name || 'Holder'} •{' '}
                                            <span className="font-mono">{resolvedCardNumber}</span>
                                        </div>
                                    </div>
                                    <Badge
                                        className={
                                            canUseCard ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                        }
                                    >
                                        {canUseCard ? 'Usable' : 'Not usable'}
                                    </Badge>
                                </CardTitle>
                            </CardHeader>

                            <CardContent className="grid grid-cols-2 gap-3 px-4 pt-3">
                                <div className="rounded-xl bg-gray-100 p-3 text-center">
                                    <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                        Wallet points
                                    </p>
                                    <p className="text-lg font-semibold text-green-600">{availablePoints}</p>
                                </div>
                                <div className="rounded-xl bg-gray-100 p-3 text-center">
                                    <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                        Maximum redeemable now
                                    </p>
                                    <p className="text-lg font-semibold text-blue-600">{maxRedeemable}</p>
                                </div>

                                <div className="col-span-2">
                                    <label className="text-xs font-medium text-gray-600">Redeem Points</label>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={maxRedeemable}
                                        step={1}
                                        value={redemptionAvailable ? redeemPointsInput : '0'}
                                        disabled={!canRedeem}
                                        onChange={(event) => setRedeemPointsInput(event.target.value)}
                                    />
                                    <p className="mt-1 text-[11px] text-gray-500">
                                        Defaults to 0. Enter whole points to redeem; the backend caps the value.
                                    </p>
                                    {!!redeemPointsInput && !Number.isInteger(Number(redeemPointsInput)) && (
                                        <p className="text-xs text-red-500">Points must be a whole number.</p>
                                    )}
                                </div>

                                {membership && (
                                    <div className="col-span-2 rounded-md bg-blue-50 p-2 text-xs text-blue-800">
                                        {describeMembershipRules(membership)}
                                    </div>
                                )}

                                <div className="rounded-xl bg-gray-100 p-3 text-center">
                                    <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                        You will earn
                                    </p>
                                    <p className="text-lg font-semibold text-blue-600">{earnedPoints} pts</p>
                                </div>
                                <div className="rounded-xl bg-gray-100 p-3 text-center">
                                    <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                        Loyalty discount
                                    </p>
                                    <p className="text-lg font-semibold text-green-600">
                                        {currencySymbol} {loyaltyDiscountAmount.toFixed(2)}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-gray-100 p-3 text-center">
                                    <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                        Final payable
                                    </p>
                                    <p className="text-lg font-semibold text-green-600">
                                        {currencySymbol} {Number(preview?.finalPayableAmount ?? totalAmount).toFixed(2)}
                                    </p>
                                </div>
                                <div className="rounded-xl bg-gray-100 p-3 text-center">
                                    <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                        Balance after sale
                                    </p>
                                    <p className="text-lg font-semibold text-gray-700">{balanceAfterSale} pts</p>
                                </div>

                                {preview && preview.redemptionAvailable === false && (
                                    <div className="col-span-2 rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                                        {redemptionUnavailableMessage}
                                    </div>
                                )}
                                {availablePoints < 0 && (
                                    <div className="col-span-2 rounded-md bg-red-50 p-2 text-xs text-red-700">
                                        This account has a negative balance. Redemption is blocked until enough points
                                        are earned.
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {!resolvedCard && redemptionBlockedReason && (
                        <p className="text-xs text-gray-500">{redemptionBlockedReason}</p>
                    )}

                    {previewMutation.isPending && (
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Loader2 className="h-3 w-3 animate-spin" /> Updating preview…
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleApply} disabled={!preview || !canUseCard || previewMutation.isPending}>
                        {appliedRedeemPoints > 0 ? `Apply ${appliedRedeemPoints} Points` : 'Apply Loyalty'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default LoyaltyPointsRedemption;
