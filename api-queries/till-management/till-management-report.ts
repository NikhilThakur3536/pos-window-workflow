import { useQuery } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- TILL MANAGEMENT REPORT ---------------------------------------

export type TillManagementReportFilterProps = {
    isCsv?: boolean;
    search?: string;
    fromDate?: string;
    toDate?: string;
    tillId?: string;
    companyDebtorId?: string;
};

export interface TillManagementReportSummary {
    openingFloat: number;
    cashSales: number;
    cashRefunds: number;
    safeDrops: number;
    expectedTillBalance: number;
    actualCountedCash: number;
    variance: number;
    varianceStatus: string;
}

export interface CashUpReportDenomination {
    id: string;
    cashUpId: string;
    denominationId: string;
    count: number;
    value: string;
}

export interface CashUpReportRecord {
    id: string;
    tillId: string;
    shiftId?: string | null;
    companyId?: string;
    domainId?: string;
    companyDebtorId?: string;
    companyWarehouseId?: string | null;
    cashUpDate: string;
    discountAmount?: string;
    couponAmount?: string;
    cashFloat?: string;
    cheques?: string | null;
    epos?: string | null;
    vouchersCashedIn?: string | null;
    other?: string | null;
    bankTransfers?: string | null;
    safeDrop?: string | null;
    createdAt: string;
    updatedAt: string;
    denominations?: CashUpReportDenomination[];
}

export interface TillToSafeTransferRecord {
    id?: string;
    tillId?: string;
    safeId?: string;
    amount?: number;
    referenceNumber?: string;
    reason?: string;
    status?: string;
    createdAt?: string;
    [key: string]: unknown;
}

export interface TillManagementReportResponse {
    success: boolean;
    message?: string;
    summary: TillManagementReportSummary;
    transfers: TillToSafeTransferRecord[];
    cashUpRecords: CashUpReportRecord[];
}

export async function getTillManagementReport(
    props: TillManagementReportFilterProps,
): Promise<TillManagementReportResponse | void> {
    if (props?.isCsv) {
        const response = await axiosInstance({
            url: apiUrls.tillManagementReport.report.url,
            method: apiUrls.tillManagementReport.report.method,
            data: props,
        });

        const blob = new Blob([response?.data], {
            type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;
        a.download = 'TILL_MANAGEMENT_REPORT';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
    } else {
        return (
            await axiosInstance({
                url: apiUrls.tillManagementReport.report.url,
                method: apiUrls.tillManagementReport.report.method,
                data: props,
            })
        ).data;
    }
}

export const useGetTillManagementReport = (props: TillManagementReportFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.tillManagementReport.report.url), props],
        queryFn: async () => await getTillManagementReport(props),
        enabled: !!(props.fromDate && props.toDate),
    });
};
