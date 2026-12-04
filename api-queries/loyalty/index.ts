import { useMutation } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { MembershipDetails } from './memberships';
import { LoyaltyCardDetails } from './loyalty-cards';

export type LoyaltyRedemptionPayload = {
    debtorId?: string;
    /** Account-sale holder as named by the checkout-loyalty contract. */
    companyDebtorId?: string;
    customerId?: string;
    loyaltyCardNumber: string;
    totalAmount: number;
    /** Whole points explicitly chosen by the cashier. Defaults to 0 (no redemption). */
    redeemPoints?: number;
};

// --------------------------------------- LOYALTY PREVIEW ---------------------------------------

export interface LoyaltyPointRedemptionDetails {
    loyaltyCardNumber: string;
    loyaltyCardId?: string;
    loyaltyCard?: LoyaltyCardDetails;
    customerLoyaltyCardId?: string;
    debtorLoyaltyCardId?: string;
    customerId?: string;
    debtorId?: string;
    availablePoints: number;
    maxRedeemablePoints?: number;
    /** Points actually applied by the backend preview (may be capped). */
    redeemPointsApplied: number;
    redeemPoints?: number;
    /** Discount value of the applied points. */
    loyaltyDiscountAmount?: number;
    /** Legacy alias for loyaltyDiscountAmount. */
    redeemableValue?: number;
    remainingPointsAfterRedemption?: number;
    earnedPoints: number;
    finalPayableAmount: number;
    /** Preview balance only; never sent back to the server. */
    balanceAfterSale?: number;
    /** False when the connected backend does not permit redemption right now. */
    redemptionAvailable?: boolean;
    /** Why redemption is unavailable, e.g. OFFLINE_ALLOWANCE_PREPARATION_REQUIRED. */
    redemptionReasonCode?: string | null;
    /** Remaining prepared offline allowance on this terminal (local backend). */
    offlineAllowanceRemaining?: number;
    offlineGrantIds?: string[];
    redemptionPreparationRequired?: boolean;
    membership: MembershipDetails;
}

export interface GetAccountSaleLoyaltyResponse {
    success: boolean;
    message: string;
    data: LoyaltyPointRedemptionDetails;
}

/**
 * Result the backend reports on a completed sale after it posted loyalty points for the
 * holder identified by customerId (cash sale) / companyDebtorId (account sale). The
 * frontend no longer sends a loyalty card number; the backend resolves the holder's one
 * active card and membership. `applied: false` means the holder had no usable account.
 */
export interface LoyaltySaleSummary {
    applied: boolean;
    earnedPoints?: number;
    redeemedPoints?: number;
    balanceBeforeSale?: number;
    balanceAfterSale?: number;
    cardNumber?: string;
}

export async function getAccountSaleLoyalty(data: LoyaltyRedemptionPayload): Promise<GetAccountSaleLoyaltyResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.accountSaleLoyalty.checkout.url,
            method: apiUrls.loyalty.accountSaleLoyalty.checkout.method,
            data,
        })
    ).data;
}

export const useGetAccountSaleLoyalty = () => {
    return useMutation({
        mutationFn: getAccountSaleLoyalty,
    });
};

// Multi-tenant account-sale preview (same payload, different endpoint).
export async function getAccountSaleLoyaltyMt(data: LoyaltyRedemptionPayload): Promise<GetAccountSaleLoyaltyResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.accountSaleLoyalty.mtCheckout.url,
            method: apiUrls.loyalty.accountSaleLoyalty.mtCheckout.method,
            data,
        })
    ).data;
}

export const useGetAccountSaleLoyaltyMt = () => {
    return useMutation({
        mutationFn: getAccountSaleLoyaltyMt,
    });
};

// --------------------------------------- CASH SALE LOYALTY ---------------------------------------

export interface GetCashSaleLoyaltyResponse {
    success: boolean;
    message: string;
    data: LoyaltyPointRedemptionDetails;
}

export async function getCashSaleLoyalty(data: LoyaltyRedemptionPayload): Promise<GetCashSaleLoyaltyResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.cashSaleLoyalty.checkout.url,
            method: apiUrls.loyalty.cashSaleLoyalty.checkout.method,
            data,
        })
    ).data;
}

export const useGetCashSaleLoyalty = () => {
    return useMutation({
        mutationFn: getCashSaleLoyalty,
    });
};

/**
 * Issue 368: a sale that uses a loyalty card is submitted with a stable sale `id`, created
 * once before the first submit and reused for double-clicks, timeouts, lost responses and
 * approval retries, so the backend can never debit points or earn twice. The id is dropped
 * only after a definitive answer (success, or a clear rejection of the request).
 */
export const isUncertainSaleFailure = (error: unknown): boolean => {
    const status = (error as { response?: { status?: number } })?.response?.status;
    return status === undefined || status >= 500 || status === 428;
};

/** Discount value of a preview, tolerating the legacy redeemableValue field. */
export function getLoyaltyDiscount(data?: LoyaltyPointRedemptionDetails | null): number {
    return Number(data?.loyaltyDiscountAmount ?? data?.redeemableValue ?? 0) || 0;
}

/**
 * Offline/LOCAL sales may earn points and be linked to a return, but redemption needs the
 * central server. Pending payloads therefore keep the card number and drop any redemption
 * value so a queued sale can never spend a cached balance.
 */
export function withoutLoyaltyRedemption<T extends Record<string, any>>(data: T): T {
    const copy = { ...data };
    delete copy.redeemPoints;
    delete copy.loyaltyDiscountAmount;
    return copy;
}
