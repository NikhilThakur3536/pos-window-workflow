import { getApiKey } from '@/utils/helpers';
import { apiUrls, axiosInstance } from '..';
import { useQuery } from '@tanstack/react-query';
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

export type ExpiringDebtorCardsType = LoyaltyReportsType & DebtorLoyaltyCardDetails & {
    isExpired: boolean;
};

export type ExpiringCustomerCardsType = LoyaltyReportsType & CustomerLoyaltyCardDetails & {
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
    fromDate?: string;
    toDate?: string;
};

export interface GetReportsResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: LoyaltyReportColumnsType[];
    };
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
                params: payload,
            })
        ).data;
    }
}

export const useGetReports = ({ reportUrl, label, payload }: GetReportsPayload, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.reports[reportUrl]), { reportUrl, label, ...payload }],
        queryFn: async () => await getReports({ reportUrl, label, payload }),
        enabled: options?.enabled ?? true,
    });
};
