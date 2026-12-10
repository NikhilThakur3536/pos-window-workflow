import { useQuery } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- OFFLINE LOYALTY REDEMPTION (368) ---------------------------------------
//
// One loyalty card can be reserved for redemption on only one terminal at a time. While
// connected, a terminal *prepares* an allowance (points it may spend offline); preparing
// does not deduct points, the sale posting does. The allowance is never refilled by
// earning or refunds, and ownership stays with the terminal until every grant is released.
//
// Prepare, Status and Release run on the local POS backend (the EXE's backend, used when
// systemMode is 'offline') with the normal desktop session and Company-Id headers.
//
// Prepare and Release are idempotent by `requestId`. The id is created once, saved before
// the first send and reused for every retry (timeout, lost response, app restart) until a
// definitive answer arrives. A new id is never generated to get around an uncertain result.

export type LoyaltyOwnerType = 'CUSTOMER' | 'DEBTOR';

export interface OfflineRedemptionCardRef {
    ownerType: LoyaltyOwnerType;
    loyaltyCardNumber: string;
}

export interface OfflineRedemptionStatus {
    ownerType?: LoyaltyOwnerType;
    accountId?: string;
    /** Wallet total returned by the backend. */
    availablePoints?: number;
    /** Remaining prepared capacity on this terminal. */
    offlineAllowanceRemaining?: number;
    spendablePoints?: number;
    redemptionAvailable?: boolean;
    redemptionReasonCode?: string | null;
    preparationRequired?: boolean;
    grantIds?: string[];
    /** CACHE = local state, REFRESHED = cloud recovery done, OFFLINE_CACHE = cloud unreachable. */
    refreshStatus?: 'CACHE' | 'REFRESHED' | 'OFFLINE_CACHE' | string;
}

export interface OfflineRedemptionGrant {
    id: string;
    requestId?: string;
    /** The originally prepared amount, not the remaining amount. */
    capacityPoints?: number;
    status?: string;
}

/** True when this app is talking to the local POS backend (EXE / offline system mode). */
export const isLocalPosBackend = (): boolean =>
    typeof window !== 'undefined' && window.localStorage.getItem('systemMode') === 'offline';

// ------------------------------- Status -------------------------------

export async function getOfflineRedemptionStatus(
    body: OfflineRedemptionCardRef,
    refresh = false,
): Promise<{ success: boolean; message?: string; data?: OfflineRedemptionStatus }> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.offlineRedemption.status.url,
            method: apiUrls.loyalty.loyaltyCards.offlineRedemption.status.method,
            ...(refresh ? { params: { refresh: true } } : {}),
            data: body,
        })
    ).data;
}

export const offlineRedemptionStatusKey = (companyId: string | undefined, card: OfflineRedemptionCardRef | null) => [
    getApiKey(apiUrls.loyalty),
    'offline-redemption-status',
    companyId,
    card?.ownerType,
    card?.loyaltyCardNumber,
];

/** Plain (cache) status for the selected card. Refetched whenever card, holder or company changes. */
export const useOfflineRedemptionStatus = (
    companyId: string | undefined,
    card: OfflineRedemptionCardRef | null,
    enabled: boolean,
) =>
    useQuery({
        queryKey: offlineRedemptionStatusKey(companyId, card),
        queryFn: () => getOfflineRedemptionStatus(card as OfflineRedemptionCardRef),
        enabled: enabled && !!card?.loyaltyCardNumber,
        // Never authorise from a cached wallet balance: always read the backend again.
        staleTime: 0,
        gcTime: 0,
        retry: false,
    });

// ------------------------------- Persisted pending requests -------------------------------

const PENDING_PREPARE_KEY = 'loyalty-offline-pending-prepare';
const PENDING_RELEASE_KEY = 'loyalty-offline-pending-release';

export interface PendingPrepareRequest extends OfflineRedemptionCardRef {
    points: number;
    requestId: string;
    companyId: string;
    createdAt: string;
}

export interface PendingReleaseRequest {
    grantId: string;
    requestId: string;
    companyId: string;
    createdAt: string;
}

const readStore = <T>(key: string): Record<string, T> => {
    if (typeof window === 'undefined') return {};
    try {
        const raw = window.localStorage.getItem(key);
        return raw ? (JSON.parse(raw) as Record<string, T>) : {};
    } catch {
        return {};
    }
};

const writeStore = <T>(key: string, value: Record<string, T>) => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(key, JSON.stringify(value));
};

const prepareKey = (companyId: string, card: OfflineRedemptionCardRef) =>
    `${companyId}:${card.ownerType}:${card.loyaltyCardNumber}`;
const releaseKey = (companyId: string, grantId: string) => `${companyId}:${grantId}`;

export const getPendingPrepare = (companyId: string, card: OfflineRedemptionCardRef): PendingPrepareRequest | null =>
    readStore<PendingPrepareRequest>(PENDING_PREPARE_KEY)[prepareKey(companyId, card)] ?? null;

const savePendingPrepare = (request: PendingPrepareRequest) => {
    const store = readStore<PendingPrepareRequest>(PENDING_PREPARE_KEY);
    store[prepareKey(request.companyId, request)] = request;
    writeStore(PENDING_PREPARE_KEY, store);
};

export const clearPendingPrepare = (companyId: string, card: OfflineRedemptionCardRef) => {
    const store = readStore<PendingPrepareRequest>(PENDING_PREPARE_KEY);
    delete store[prepareKey(companyId, card)];
    writeStore(PENDING_PREPARE_KEY, store);
};

export const getPendingRelease = (companyId: string, grantId: string): PendingReleaseRequest | null =>
    readStore<PendingReleaseRequest>(PENDING_RELEASE_KEY)[releaseKey(companyId, grantId)] ?? null;

const savePendingRelease = (request: PendingReleaseRequest) => {
    const store = readStore<PendingReleaseRequest>(PENDING_RELEASE_KEY);
    store[releaseKey(request.companyId, request.grantId)] = request;
    writeStore(PENDING_RELEASE_KEY, store);
};

const clearPendingRelease = (companyId: string, grantId: string) => {
    const store = readStore<PendingReleaseRequest>(PENDING_RELEASE_KEY);
    delete store[releaseKey(companyId, grantId)];
    writeStore(PENDING_RELEASE_KEY, store);
};

// ------------------------------- Error handling -------------------------------

export const OFFLINE_REDEMPTION_MESSAGES: Record<string, string> = {
    CARD_IN_USE_ON_ANOTHER_TERMINAL: 'This card is reserved on another terminal. Sync and release it there first.',
    OFFLINE_CARD_RESERVED:
        'This card is reserved for offline redemption on a terminal. Central redemption is blocked until that terminal releases it.',
    OFFLINE_ALLOWANCE_PREPARATION_REQUIRED:
        'Connect and prepare points on this terminal to redeem offline. Earning is still available.',
    OFFLINE_ALLOWANCE_EXHAUSTED:
        'No prepared points remain on this terminal. Wallet points are not used automatically.',
    OFFLINE_ALLOWANCE_SETTLEMENT_PENDING: 'Sync sales, then retry release.',
    OFFLINE_ALLOWANCE_CLOUD_UNAVAILABLE:
        'The cloud server is unreachable. Only points already prepared on this terminal can be used. Retry later.',
    OFFLINE_ALLOWANCE_REQUEST_CONFLICT:
        'This request conflicts with an earlier one. The original request details were restored; retry it unchanged.',
    OFFLINE_DESKTOP_SESSION_REQUIRED: 'Sign in through the registered EXE to use offline loyalty redemption.',
    OFFLINE_TERMINAL_BINDING_MISMATCH: 'Ask an admin to check Terminal Setup for this terminal.',
    OFFLINE_TERMINAL_ACTOR_INELIGIBLE: 'Ask an admin to check the till assignment / roster for this cashier.',
    OFFLINE_ALLOWANCE_HISTORY_CHANGED: 'Refresh and retry after the sales sync settles.',
    OFFLINE_ALLOWANCE_USE_CASH_REFUND: 'This sale used prepared loyalty points. Use Cash Refund to return it.',
};

/** The backend code from a response body or an axios error, never the axios network code. */
export const getOfflineRedemptionCode = (errorOrBody: unknown): string | undefined => {
    const value = errorOrBody as { code?: unknown; response?: { data?: { code?: unknown } } } | undefined;
    const code = value?.response?.data?.code ?? (value?.response ? undefined : value?.code);
    return typeof code === 'string' && /^[A-Z_]+$/.test(code) ? code : undefined;
};

export const getOfflineRedemptionMessage = (errorOrBody: unknown, fallback: string): string => {
    const code = getOfflineRedemptionCode(errorOrBody);
    if (code && OFFLINE_REDEMPTION_MESSAGES[code]) return OFFLINE_REDEMPTION_MESSAGES[code];
    const value = errorOrBody as { message?: unknown; response?: { data?: { message?: unknown } } } | undefined;
    const message = value?.response?.data?.message ?? (value?.response ? undefined : value?.message);
    return typeof message === 'string' && message.trim() ? message.trim() : fallback;
};

/**
 * Whether the outcome is uncertain (timeout, lost response, server error), so the pending
 * request must be kept and retried with the same requestId and payload.
 */
const isUncertainFailure = (error: unknown): boolean => {
    const response = (error as { response?: { status?: number } })?.response;
    return !response || (response.status ?? 0) >= 500;
};

// Codes for which the original request must be kept and retried unchanged.
const RETRY_SAME_REQUEST_CODES = new Set([
    'OFFLINE_ALLOWANCE_CLOUD_UNAVAILABLE',
    'OFFLINE_ALLOWANCE_REQUEST_CONFLICT',
    'OFFLINE_ALLOWANCE_SETTLEMENT_PENDING',
    'OFFLINE_ALLOWANCE_HISTORY_CHANGED',
]);

// ------------------------------- Prepare -------------------------------

export interface PrepareResult {
    success: boolean;
    message?: string;
    code?: string;
    data?: { grant?: OfflineRedemptionGrant; recovered?: boolean; requestId?: string };
}

/**
 * Prepares `points` for offline use. If a prepare for this card is still pending (an earlier
 * attempt had no definitive answer), that exact request is resent instead and `points` is
 * ignored, so a second preparation is never created.
 */
export async function prepareOfflineRedemption(
    companyId: string,
    card: OfflineRedemptionCardRef,
    points: number,
): Promise<PrepareResult & { replayedPending: boolean; pending: PendingPrepareRequest }> {
    const existing = getPendingPrepare(companyId, card);
    const pending: PendingPrepareRequest = existing ?? {
        ...card,
        points,
        requestId: crypto.randomUUID(),
        companyId,
        createdAt: new Date().toISOString(),
    };
    // Saved before the first send so a restart cannot create a second preparation.
    if (!existing) savePendingPrepare(pending);

    try {
        const result: PrepareResult = (
            await axiosInstance({
                url: apiUrls.loyalty.loyaltyCards.offlineRedemption.prepare.url,
                method: apiUrls.loyalty.loyaltyCards.offlineRedemption.prepare.method,
                data: {
                    ownerType: pending.ownerType,
                    loyaltyCardNumber: pending.loyaltyCardNumber,
                    points: pending.points,
                    requestId: pending.requestId,
                },
            })
        ).data;
        if (result?.success || !RETRY_SAME_REQUEST_CODES.has(result?.code || '')) {
            clearPendingPrepare(companyId, card);
        }
        return { ...result, replayedPending: !!existing, pending };
    } catch (error) {
        const code = getOfflineRedemptionCode(error);
        if (!isUncertainFailure(error) && !RETRY_SAME_REQUEST_CODES.has(code || '')) {
            // A definitive rejection: nothing was prepared, so the request is finished.
            clearPendingPrepare(companyId, card);
        }
        throw error;
    }
}

// ------------------------------- Release -------------------------------

export interface ReleaseResult {
    success: boolean;
    message?: string;
    code?: string;
    fenced?: boolean;
    grantId?: string;
    requestId?: string;
    data?: { grant?: OfflineRedemptionGrant; fenced?: boolean; requestId?: string };
}

/**
 * Releases one grant. Each release operation has its own saved requestId, reused on every
 * retry (including OFFLINE_ALLOWANCE_SETTLEMENT_PENDING) until the grant is CLOSED. Spending
 * from the grant stays fenced on the backend even when the release fails.
 */
export async function releaseOfflineGrant(companyId: string, grantId: string): Promise<ReleaseResult> {
    const pending: PendingReleaseRequest = getPendingRelease(companyId, grantId) ?? {
        grantId,
        requestId: crypto.randomUUID(),
        companyId,
        createdAt: new Date().toISOString(),
    };
    savePendingRelease(pending);

    const finish = (result: ReleaseResult) => {
        const closed = result?.success && (result.data?.grant?.status ?? 'CLOSED') === 'CLOSED';
        if (closed) clearPendingRelease(companyId, grantId);
        return result;
    };

    try {
        const result: ReleaseResult = (
            await axiosInstance({
                url: apiUrls.loyalty.loyaltyCards.offlineRedemption.release.url,
                method: apiUrls.loyalty.loyaltyCards.offlineRedemption.release.method,
                data: { grantId: pending.grantId, requestId: pending.requestId },
            })
        ).data;
        return finish(result);
    } catch (error) {
        // A failed release keeps its requestId so the retry is the same operation.
        const body = (error as { response?: { data?: ReleaseResult } })?.response?.data;
        if (body && typeof body === 'object' && 'success' in body) return finish(body);
        throw error;
    }
}
