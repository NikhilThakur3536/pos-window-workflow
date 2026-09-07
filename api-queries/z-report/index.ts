import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls, axiosDownloadCSV, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- Z-REPORT & TRADING DAY CLOSE ---------------------------------------
//
// The Z-Report summarises a trading day for a till. Closing a trading day (Z-Report)
// may require a supervisor approval; if the security flow returns 428 the caller is
// handed an approvalRequestId. After completing supervisor/fingerprint approval,
// resend the close/reopen with the received approval token.

// --------------------------------------- Types ---------------------------------------

export interface TradingDayRecord {
    id: string;
    tillId: string;
    companyId?: string;
    domainId?: string;
    companyDebtorId?: string;
    shiftId?: string | null;
    openedAt?: string;
    closedAt?: string | null;
    status: 'OPEN' | 'CLOSED' | 'REOPENED';
    openingFloat?: number | string;
    closingFloat?: number | string;
    grossSales?: number | string;
    netSales?: number | string;
    discounts?: number | string;
    refunds?: number | string;
    voidAmount?: number | string;
    transactionCount?: number;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export interface ZReportTenderTotals {
    tenderType?: string;
    tenderName?: string;
    count?: number;
    amount?: number;
    [key: string]: unknown;
}

export interface ZReportTaxTotals {
    taxCode?: string;
    taxName?: string;
    taxableValue?: number;
    taxAmount?: number;
    [key: string]: unknown;
}

export interface ZReportPreviewData {
    tradingDayId?: string;
    tillId?: string;
    tillName?: string;
    shiftId?: string | null;
    generatedAt?: string;
    openingFloat?: number;
    grossSales?: number;
    netSales?: number;
    discounts?: number;
    refunds?: number;
    voidAmount?: number;
    transactionCount?: number;
    tenders?: ZReportTenderTotals[];
    tax?: ZReportTaxTotals[];
    [key: string]: unknown;
}

export interface ZReportPreviewResponse {
    success: boolean;
    message?: string;
    data?: ZReportPreviewData;
}

export interface TradingDayListFilterProps {
    tillId?: string;
    status?: TradingDayRecord['status'];
    fromDate?: string;
    toDate?: string;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface TradingDayListResponse {
    success: boolean;
    message?: string;
    data: {
        count: number;
        rows: TradingDayRecord[];
    };
}

export type TradingDayListProps = TradingDayListFilterProps & {
    isCsv?: boolean;
    csvLabel?: string;
};

export interface CloseTradingDayInput {
    tradingDayId: string;
    reason?: string;
    approvalToken?: string;
}

export interface ReopenTradingDayInput {
    tradingDayId: string;
    reason?: string;
    approvalToken?: string;
}

// --------------------------------------- Preview ---------------------------------------

export async function getZReportPreview(
    props: ZReportPreviewInput,
): Promise<ZReportPreviewResponse> {
    return (
        await axiosInstance({
            url: apiUrls.zReport.preview.url,
            method: apiUrls.zReport.preview.method,
            data: props,
        })
    ).data;
}

export interface ZReportPreviewInput {
    tillId?: string;
    tradingDayId?: string;
    fromDate?: string;
    toDate?: string;
}

export const useGetZReportPreview = (props: ZReportPreviewInput | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.zReport.preview.url), props],
        enabled: !!props && !!(props.tradingDayId || props.tillId),
        queryFn: async () => await getZReportPreview(props as ZReportPreviewInput),
    });
};

// --------------------------------------- Close ---------------------------------------

export async function closeTradingDay(data: CloseTradingDayInput): Promise<{ success: boolean; message?: string; data?: TradingDayRecord }> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.zReport.close.url,
            method: apiUrls.zReport.close.method,
            data: payload,
            ...(approvalToken ? { headers: { 'X-Approval-Token': approvalToken } } : {}),
        })
    ).data;
}

export const useCloseTradingDay = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: closeTradingDay,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.zReport)] });
        },
    });
};

// --------------------------------------- Get ---------------------------------------

export async function getTradingDay(tradingDayId: string): Promise<{ success: boolean; message?: string; data?: TradingDayRecord }> {
    return (
        await axiosInstance({
            url: apiUrls.zReport.get.url,
            method: apiUrls.zReport.get.method,
            data: { tradingDayId },
        })
    ).data;
}

export const useGetTradingDay = (tradingDayId: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.zReport.get.url), tradingDayId],
        enabled: !!tradingDayId,
        queryFn: async () => await getTradingDay(tradingDayId as string),
    });
};

// --------------------------------------- List ---------------------------------------

export async function getTradingDayList(props: TradingDayListProps): Promise<TradingDayListResponse | void> {
    if (props?.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'zReport', label: props?.csvLabel });
        return;
    }
    return (
        await axiosInstance({
            url: apiUrls.zReport.list.url,
            method: apiUrls.zReport.list.method,
            data: props,
        })
    ).data;
}

export const useGetTradingDayList = (props: TradingDayListProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.zReport.list.url), props],
        queryFn: async () => await getTradingDayList(props),
    });
};

// --------------------------------------- Reopen ---------------------------------------

export async function reopenTradingDay(data: ReopenTradingDayInput): Promise<{ success: boolean; message?: string; data?: TradingDayRecord }> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.zReport.reopen.url,
            method: apiUrls.zReport.reopen.method,
            data: payload,
            ...(approvalToken ? { headers: { 'X-Approval-Token': approvalToken } } : {}),
        })
    ).data;
}

export const useReopenTradingDay = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: reopenTradingDay,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.zReport)] });
        },
    });
};