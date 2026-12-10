import { useEffect, useMemo, useRef, useState } from 'react';
import {
    getLoyaltyDiscount,
    LoyaltyPointRedemptionDetails,
    useGetAccountSaleLoyalty,
    useGetAccountSaleLoyaltyMt,
    useGetCashSaleLoyalty,
} from '@/api-queries/loyalty';
import {
    getOfflineRedemptionMessage,
    getOfflineRedemptionStatus,
    getPendingPrepare,
    isLocalPosBackend,
    offlineRedemptionStatusKey,
    prepareOfflineRedemption,
    releaseOfflineGrant,
    useOfflineRedemptionStatus,
    type OfflineRedemptionCardRef,
    type OfflineRedemptionStatus,
} from '@/api-queries/loyalty/offline-redemption';
import { useQueryClient } from '@tanstack/react-query';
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

const PREPARATION_REQUIRED_MESSAGE =
    'Connect and prepare points on this terminal to redeem offline. Earning is still available.';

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
    const companyId = useAuthUser((state) => state.company?.id);
    const queryClient = useQueryClient();
    // Prepare / Status / Release exist only on the local POS backend (EXE).
    const isLocalBackend = isLocalPosBackend();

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
    // Bumped after prepare / refresh / release so the checkout preview is recalculated.
    const [previewNonce, setPreviewNonce] = useState(0);
    const [preparePointsInput, setPreparePointsInput] = useState('');
    const [isPreparing, setIsPreparing] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [isReleasing, setIsReleasing] = useState(false);
    const [offlineNotice, setOfflineNotice] = useState('');

    const assignment = useMemo(() => getUsableAssignment(resolvedCard), [resolvedCard]);
    const membership = assignment?.membership;
    const preview = previewMutation.data?.data;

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

    // Offline redemption status for the selected card (local backend only). It is read
    // fresh for every card / holder / company and never cached as authority.
    const ownerType = saleType === 'ACCOUNT_SALE' ? 'DEBTOR' : 'CUSTOMER';
    const offlineCard = useMemo<OfflineRedemptionCardRef | null>(
        () => (canUseCard && resolvedCardNumber ? { ownerType, loyaltyCardNumber: resolvedCardNumber } : null),
        [canUseCard, resolvedCardNumber, ownerType],
    );
    const statusQuery = useOfflineRedemptionStatus(companyId, offlineCard, open && isLocalBackend && !!holderId);
    const status: OfflineRedemptionStatus | undefined = statusQuery.data?.data;
    const pendingPrepare = companyId && offlineCard ? getPendingPrepare(companyId, offlineCard) : null;

    // Wallet points: the backend wallet total. Prepared: remaining offline allowance on this
    // terminal. Maximum redeemable now: only the current checkout preview decides it.
    const availablePoints = Number(
        status?.availablePoints ?? preview?.availablePoints ?? assignment?.availablePoints ?? 0,
    );
    const preparedRemaining = status?.offlineAllowanceRemaining ?? preview?.offlineAllowanceRemaining;
    const maxRedeemable = Math.max(0, Number(preview?.maxRedeemablePoints ?? 0));
    const redemptionAvailable = preview?.redemptionAvailable !== false;
    const redemptionReasonCode = preview?.redemptionReasonCode || status?.redemptionReasonCode || null;
    const preparationRequired =
        preview?.redemptionPreparationRequired === true ||
        status?.preparationRequired === true ||
        redemptionReasonCode === 'OFFLINE_ALLOWANCE_PREPARATION_REQUIRED';
    const grantIds = Array.from(new Set([...(status?.grantIds ?? []), ...(preview?.offlineGrantIds ?? [])]));
    const redemptionUnavailableMessage = preparationRequired
        ? PREPARATION_REQUIRED_MESSAGE
        : redemptionReasonCode
          ? getOfflineRedemptionMessage(
                { code: redemptionReasonCode },
                `Redemption is not available (${redemptionReasonCode}). Earning still applies.`,
            )
          : 'Redemption is not available right now. Earning still applies.';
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

    const refreshAfterOfflineChange = async () => {
        await queryClient.invalidateQueries({ queryKey: offlineRedemptionStatusKey(companyId, offlineCard) });
        setPreviewNonce((n) => n + 1);
    };

    const handlePrepare = async () => {
        if (!companyId || !offlineCard || isPreparing) return;
        const points = Number(preparePointsInput);
        if (!pendingPrepare && (!Number.isInteger(points) || points <= 0)) {
            toast.error('Enter a positive whole number of points to prepare.');
            return;
        }
        setIsPreparing(true);
        setOfflineNotice('');
        try {
            const result = await prepareOfflineRedemption(companyId, offlineCard, points);
            if (result.success) {
                const capacity = result.data?.grant?.capacityPoints ?? result.pending.points;
                toast.success(
                    result.replayedPending
                        ? `The earlier preparation of ${result.pending.points} points was completed.`
                        : `${capacity} points prepared for offline use on this terminal.`,
                );
                setPreparePointsInput('');
            } else {
                setOfflineNotice(getOfflineRedemptionMessage(result, 'Points could not be prepared.'));
            }
        } catch (error) {
            setOfflineNotice(
                getOfflineRedemptionMessage(error, 'Points could not be prepared. Retry to resend the same request.'),
            );
        } finally {
            setIsPreparing(false);
            await refreshAfterOfflineChange();
        }
    };

    const handleRefreshPrepared = async () => {
        if (!offlineCard || isRefreshing) return;
        setIsRefreshing(true);
        setOfflineNotice('');
        try {
            const result = await getOfflineRedemptionStatus(offlineCard, true);
            if (result?.success && result.data) {
                const next = { ...result.data };
                // A refresh that could not reach the cloud must never raise the usable allowance.
                if (
                    next.refreshStatus === 'OFFLINE_CACHE' &&
                    preparedRemaining != null &&
                    Number(next.offlineAllowanceRemaining ?? 0) > Number(preparedRemaining)
                ) {
                    next.offlineAllowanceRemaining = Number(preparedRemaining);
                }
                queryClient.setQueryData(offlineRedemptionStatusKey(companyId, offlineCard), {
                    ...result,
                    data: next,
                });
                if (next.refreshStatus === 'OFFLINE_CACHE') {
                    setOfflineNotice('Cloud connection failed; showing the existing prepared points on this terminal.');
                } else if (next.refreshStatus === 'REFRESHED') {
                    toast.success('Prepared points refreshed.');
                }
                setPreviewNonce((n) => n + 1);
            } else {
                setOfflineNotice(getOfflineRedemptionMessage(result, 'Prepared points could not be refreshed.'));
            }
        } catch (error) {
            setOfflineNotice(getOfflineRedemptionMessage(error, 'Prepared points could not be refreshed.'));
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleRelease = async () => {
        if (!companyId || !grantIds.length || isReleasing) return;
        setIsReleasing(true);
        setOfflineNotice('');
        const failures: string[] = [];
        try {
            // Every active grant (including exhausted ones) must close before another
            // terminal can prepare this card.
            for (const grantId of grantIds) {
                try {
                    const result = await releaseOfflineGrant(companyId, grantId);
                    if (!result?.success) failures.push(getOfflineRedemptionMessage(result, 'Release failed.'));
                } catch (error) {
                    failures.push(
                        getOfflineRedemptionMessage(error, 'Release failed. Retry to resend the same release.'),
                    );
                }
            }
            if (failures.length) {
                // Spending stays fenced on the backend; nothing is re-enabled here.
                setOfflineNotice(Array.from(new Set(failures)).join(' '));
            } else {
                toast.success('Offline allowance released on this terminal.');
            }
        } finally {
            setIsReleasing(false);
            await refreshAfterOfflineChange();
        }
    };

    const reset = () => {
        setCardInput(initialCardNumber || '');
        setResolvedCard(null);
        setResolvedCardNumber('');
        setRedeemPointsInput('0');
        setHolderError('');
        setPreparePointsInput('');
        setOfflineNotice('');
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
            setPreparePointsInput('');
            setOfflineNotice('');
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
        previewNonce,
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

                                {isLocalBackend && canUseCard && (
                                    <div className="col-span-2 space-y-2 rounded-xl border p-3">
                                        <div className="flex items-center justify-between">
                                            <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
                                                Prepared on this terminal
                                            </p>
                                            <p className="text-lg font-semibold text-purple-600">
                                                {statusQuery.isLoading ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    `${Number(preparedRemaining ?? 0)} pts`
                                                )}
                                            </p>
                                        </div>
                                        {pendingPrepare ? (
                                            <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-800">
                                                A preparation of {pendingPrepare.points} points has no confirmed result
                                                yet. Prepare resends that same request.
                                            </p>
                                        ) : (
                                            <Input
                                                type="number"
                                                min={1}
                                                step={1}
                                                placeholder="Points to prepare"
                                                value={preparePointsInput}
                                                disabled={isPreparing}
                                                onChange={(event) => setPreparePointsInput(event.target.value)}
                                            />
                                        )}
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                type="button"
                                                size="sm"
                                                onClick={() => void handlePrepare()}
                                                disabled={isPreparing || (!pendingPrepare && !preparePointsInput)}
                                            >
                                                {isPreparing ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : pendingPrepare ? (
                                                    'Retry preparation'
                                                ) : (
                                                    'Prepare for offline use'
                                                )}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => void handleRefreshPrepared()}
                                                disabled={isRefreshing}
                                            >
                                                {isRefreshing ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    'Refresh prepared points'
                                                )}
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => void handleRelease()}
                                                disabled={isReleasing || grantIds.length === 0}
                                            >
                                                {isReleasing ? (
                                                    <Loader2 className="h-4 w-4 animate-spin" />
                                                ) : (
                                                    'Release allowance'
                                                )}
                                            </Button>
                                        </div>
                                        {statusQuery.isError && (
                                            <p className="text-xs text-red-600">
                                                {getOfflineRedemptionMessage(
                                                    statusQuery.error,
                                                    'Could not read the offline redemption status.',
                                                )}
                                            </p>
                                        )}
                                        {offlineNotice && <p className="text-xs text-red-600">{offlineNotice}</p>}
                                    </div>
                                )}

                                <div className="col-span-2">
                                    <label className="text-xs font-medium text-gray-600">Redeem Points</label>
                                    <Input
                                        type="number"
                                        min={0}
                                        max={maxRedeemable}
                                        step={1}
                                        value={redeemPointsInput}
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
