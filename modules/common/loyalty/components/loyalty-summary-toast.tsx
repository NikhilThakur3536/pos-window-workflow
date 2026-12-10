import type { QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiUrls } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import type { LoyaltySaleSummary } from '@/api-queries/loyalty';

/**
 * Refreshes every screen that shows a holder's loyalty balance or history after a sale
 * that posted points. Card master, both account lists and the transaction history all
 * read the same balance, so they are invalidated together.
 */
export function invalidateLoyaltyQueries(queryClient: QueryClient) {
    [
        apiUrls.loyalty.loyaltyCards,
        apiUrls.loyalty.customerLoyaltyCards,
        apiUrls.loyalty.debtorLoyaltyCards,
        apiUrls.loyalty.transactions,
    ].forEach((endpoint) => {
        queryClient.invalidateQueries({ queryKey: [getApiKey(endpoint)] });
    });
}

/**
 * Small success popup shown only when the backend actually applied loyalty points to the
 * sale (loyaltySummary.applied === true). When applied is false the selected holder had no
 * usable active loyalty account, so nothing is shown. Card scan stays optional for
 * lookup/redemption and is never required for earning.
 */
export function showLoyaltySummaryToast(summary?: LoyaltySaleSummary | null) {
    if (!summary?.applied) return;

    const balanceLine =
        typeof summary.balanceBeforeSale === 'number' && typeof summary.balanceAfterSale === 'number'
            ? `Balance: ${summary.balanceBeforeSale} → ${summary.balanceAfterSale} pts`
            : typeof summary.balanceAfterSale === 'number'
              ? `Balance: ${summary.balanceAfterSale} pts`
              : null;

    const lines = [
        typeof summary.earnedPoints === 'number' ? `Earned: ${summary.earnedPoints} pts` : null,
        typeof summary.redeemedPoints === 'number' && summary.redeemedPoints > 0
            ? `Redeemed: ${summary.redeemedPoints} pts`
            : null,
        balanceLine,
        summary.cardNumber ? `Card: ${summary.cardNumber}` : null,
    ].filter(Boolean) as string[];

    toast.success('Loyalty points updated', {
        description: lines.length ? lines.join(' • ') : undefined,
        duration: 6000,
    });
}

/** Shows the popup (when applied) and refreshes the loyalty balance/history screens. */
export function handleLoyaltySaleSummary(queryClient: QueryClient, summary?: LoyaltySaleSummary | null) {
    if (!summary?.applied) return;
    showLoyaltySummaryToast(summary);
    invalidateLoyaltyQueries(queryClient);
}
