import { getApiKey } from '@/utils/helpers';
import { apiUrls, axiosInstance } from '..';
import { useQuery } from '@tanstack/react-query';

export interface LoyaltyReportsType {}

export interface TransactionSummaryType extends LoyaltyReportsType {}

export interface PointsComparisonType extends LoyaltyReportsType {}

export interface ExpiringDebtorCardsType extends LoyaltyReportsType {}

export interface ExpiringCustomerCardsType extends LoyaltyReportsType {}

export type SalesReportColumnsType =
    | PointsComparisonType
    | TransactionSummaryType
    | ExpiringDebtorCardsType
    | ExpiringCustomerCardsType;

// <------- Reports Listing and Downloading ------> /

export type FilterProps = {
    limit?: number;
    offset?: number;
    isCsv?: boolean;
    search?: string;
    fromDate?: string;
    toDate?: string;
    sortBy?: 'asc' | 'desc';
};

export interface GetReportsResponse {
    success: boolean;
    count: number;
    data: SalesReportColumnsType[];
}

export type ReportsType = 'transactionSummary' | 'pointsComparison' | 'expiringDebtorCards' | 'expiringCustomerCards';

export interface GetReportsPayload {
    reportUrl: ReportsType;
    label: 'TRANSACTION_SUMMARY' | 'POINTS_COMPARISON' | 'EXPIRING_DEBTOR_CARDS' | 'EXPIRING_CUSTOMER_CARDS';
    payload: FilterProps;
}

export async function getReports({ reportUrl, label, payload }: GetReportsPayload): Promise<GetReportsResponse | void> {
    if (payload?.isCsv) {
        const response = await axiosInstance({
            url: apiUrls?.loyalty?.reports?.[reportUrl],
            method: 'get',
            params: payload,
            responseType: 'blob',
            headers: {
                Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            },
        });

        const blob = new Blob([response?.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = `${label}_REPORT`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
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

export const useGetReports = ({ reportUrl, label, payload }: GetReportsPayload) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.reports[reportUrl]), { reportUrl, label, ...payload }],
        queryFn: async () => await getReports({ reportUrl, label, payload }),
    });
};
