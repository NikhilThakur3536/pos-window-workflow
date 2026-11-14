import { getApiKey } from '@/utils/helpers';
import { apiUrls, axiosInstance } from '..';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import moment from 'moment';
import { LoyaltyTransactionDetails } from './transactions';
import { DebtorLoyaltyCardDetails } from './debtor-cards';
import { CustomerLoyaltyCardDetails } from './customer-cards';

export type LoyaltyReportsType = Record<string, unknown>;

export type TransactionSummaryType = LoyaltyReportsType & LoyaltyTransactionDetails;

export type PointsComparisonType = LoyaltyReportsType & {
    type: 'EARN' | 'REDEEM';
    totalPoints: number;
};

export type ExpiringDebtorCardsType = LoyaltyReportsType &
    DebtorLoyaltyCardDetails & {
        isExpired: boolean;
    };

export type ExpiringCustomerCardsType = LoyaltyReportsType &
    CustomerLoyaltyCardDetails & {
        isExpired: boolean;
    };

export type LoyaltyReportColumnsType = PointsComparisonType &
    TransactionSummaryType &
    ExpiringDebtorCardsType &
    ExpiringCustomerCardsType;

// <------- Reports Listing and Downloading ------> /

export type FilterProps = {
    limit?: number;
    offset?: number;
    isCsv?: boolean;
    search?: string;
    /** Legacy date params (ISO, used by the expiring-card reports). */
    fromDate?: string;
    toDate?: string;
    /** Date params the loyalty activity reports expect (plain `YYYY-MM-DD`). */
    dateFrom?: string;
    dateTo?: string;
};

/**
 * Flat aggregate returned by the points-comparison report. The endpoint reports the
 * period totals directly (it is NOT a row list), so the summary cards and the movement
 * breakdown must read these fields rather than `data.rows`.
 */
export interface PointsComparisonData {
    earnedPoints?: number | string;
    redeemedPoints?: number | string;
    adjustments?: number | string;
    adjustmentPoints?: number | string;
    adjustmentsPoints?: number | string;
    returnReversals?: number | string;
    returnReversalPoints?: number | string;
    reversals?: number | string;
    adjustmentsAndReversals?: number | string;
    netMovement?: number | string;
}

export interface GetReportsResponse {
    success: boolean;
    message: string;
    data: {
        count?: number;
        rows?: LoyaltyReportColumnsType[];
    } & PointsComparisonData;
}

export type ReportsType = 'transactionSummary' | 'pointsComparison' | 'expiringDebtorCards' | 'expiringCustomerCards';

/**
 * Converts date-picker values (`YYYY-MM-DD`) into timezone-aware boundaries for the
 * intended business timezone, so a report's first/last day is not shifted by UTC.
 */
export function buildReportDateParams(fromDate?: string, toDate?: string) {
    const zone = moment.tz.guess();
    return {
        ...(fromDate ? { fromDate: moment.tz(fromDate, 'YYYY-MM-DD', zone).startOf('day').toISOString() } : {}),
        ...(toDate ? { toDate: moment.tz(toDate, 'YYYY-MM-DD', zone).endOf('day').toISOString() } : {}),
    };
}

/**
 * Date params for the loyalty activity reports (points-comparison and
 * transaction-summary). They take plain `YYYY-MM-DD` values and share the exact same
 * filter object so both calls describe one period. When a bound is empty it is omitted,
 * which the backend reads as "all time".
 */
export function buildLoyaltyReportDateParams(fromDate?: string, toDate?: string) {
    return {
        ...(fromDate ? { dateFrom: fromDate } : {}),
        ...(toDate ? { dateTo: toDate } : {}),
    };
}

export interface PointsComparisonTotals {
    earned: number;
    redeemed: number;
    adjustments: number;
    returnReversals: number;
    adjustmentsAndReversals: number;
    netMovement: number;
    /** True when at least one movement bucket is non-zero. */
    hasMovement: boolean;
}

export const EMPTY_POINTS_COMPARISON_TOTALS: PointsComparisonTotals = {
    earned: 0,
    redeemed: 0,
    adjustments: 0,
    returnReversals: 0,
    adjustmentsAndReversals: 0,
    netMovement: 0,
    hasMovement: false,
};

/** Every field name the aggregate may use, so an envelope/alias change cannot hide data. */
const POINTS_COMPARISON_FIELDS = [
    'earnedPoints',
    'redeemedPoints',
    'adjustments',
    'adjustmentPoints',
    'adjustmentsPoints',
    'returnReversals',
    'returnReversalPoints',
    'reversals',
    'adjustmentsAndReversals',
    'netMovement',
] as const;

function toPoints(value: unknown): number {
    if (value === null || value === undefined || value === '') return 0;
    const num = Number(value);
    return Number.isFinite(num) ? num : 0;
}

/** True when the object actually carries a points-comparison field (even if all zero). */
export function hasPointsComparisonFields(data?: PointsComparisonData | null): boolean {
    if (!data || typeof data !== 'object') return false;
    return POINTS_COMPARISON_FIELDS.some((key) => key in (data as Record<string, unknown>));
}

/**
 * Unwraps the points-comparison response body. Accepts the standard envelope
 * `{ success, message, data: { earnedPoints, ... } }`, a flat `{ earnedPoints, ... }`
 * body, and a `summary`-nested variant, so a backend envelope change cannot silently
 * render zeroes. Returns the first candidate that actually carries a recognised field.
 */
export function resolvePointsComparisonData(response?: unknown): PointsComparisonData | null {
    if (!response || typeof response !== 'object') return null;

    const body = response as Record<string, unknown>;
    const inner = body.data && typeof body.data === 'object' ? (body.data as Record<string, unknown>) : body;
    const summary =
        inner.summary && typeof inner.summary === 'object' ? (inner.summary as Record<string, unknown>) : null;

    const candidates: (Record<string, unknown> | null)[] = [inner, summary, body];
    for (const candidate of candidates) {
        if (candidate && hasPointsComparisonFields(candidate as PointsComparisonData)) {
            return candidate as PointsComparisonData;
        }
    }

    return inner as PointsComparisonData;
}

/**
 * Reads the points-comparison aggregate. The summary cards and the breakdown must come
 * from these fields, never from `transaction-summary.rows`, because that list is paginated
 * (often only the first 10 records) and would under-report the period.
 */
export function getPointsComparisonTotals(data?: PointsComparisonData | null): PointsComparisonTotals {
    const earned = toPoints(data?.earnedPoints);
    const redeemed = toPoints(data?.redeemedPoints);
    const adjustments = toPoints(data?.adjustments ?? data?.adjustmentPoints ?? data?.adjustmentsPoints);
    const returnReversals = toPoints(data?.returnReversals ?? data?.returnReversalPoints ?? data?.reversals);
    const adjustmentsAndReversals =
        data?.adjustmentsAndReversals !== undefined
            ? toPoints(data.adjustmentsAndReversals)
            : adjustments + returnReversals;
    const netMovement = earned - redeemed + adjustmentsAndReversals;

    return {
        earned,
        redeemed,
        adjustments,
        returnReversals,
        adjustmentsAndReversals,
        netMovement,
        hasMovement: earned !== 0 || redeemed !== 0 || adjustmentsAndReversals !== 0,
    };
}

export interface GetReportsPayload {
    reportUrl: ReportsType;
    label: 'TRANSACTION_SUMMARY' | 'POINTS_COMPARISON' | 'EXPIRING_DEBTOR_CARDS' | 'EXPIRING_CUSTOMER_CARDS';
    payload: FilterProps;
}

export async function getReports({ reportUrl, label, payload }: GetReportsPayload): Promise<GetReportsResponse | void> {
    if (payload?.isCsv) {
        let response;
        try {
            response = await axiosInstance({
                url: apiUrls?.loyalty?.reports?.[reportUrl],
                method: 'get',
                params: payload,
                responseType: 'blob',
                headers: {
                    Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                },
            });
        } catch (error: any) {
            // An error response is also a blob when responseType is blob. Read it so the UI
            // can show the backend message (for example the 10,000 transaction limit).
            const blob = error?.response?.data;
            if (blob instanceof Blob) {
                const text = await blob.text();
                let message = text;
                try {
                    message = JSON.parse(text)?.message || text;
                } catch {
                    // keep raw text
                }
                throw new Error(message);
            }
            throw error;
        }

        // isCsv=true currently returns an XLSX workbook, not CSV.
        const blob = new Blob([response?.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `${label}_REPORT_${moment().format('YYYYMMDD_HHmmss')}.xlsx`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        return;
    } else {
        return (
            await axiosInstance({
                url: apiUrls?.loyalty?.reports?.[reportUrl],
                method: 'get',
                // The report endpoints are ETag-cached and can answer a conditional
                // request with 304 and no body, which would blank the report. A unique
                // param makes the URL uncacheable so every Apply / Clear / page change
                // gets a full 200. It is added here (not in the query key) so react-query
                // still dedupes by the real filters.
                params: { ...payload, _ts: Date.now() },
            })
        ).data;
    }
}

export const useGetReports = ({ reportUrl, label, payload }: GetReportsPayload, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.reports[reportUrl]), { reportUrl, label, ...payload }],
        queryFn: async () => await getReports({ reportUrl, label, payload }),
        enabled: options?.enabled ?? true,
        // Keep the last successful report on screen while the next one loads so a slow or
        // empty response never flashes zeros over real data.
        placeholderData: keepPreviousData,
    });
};
