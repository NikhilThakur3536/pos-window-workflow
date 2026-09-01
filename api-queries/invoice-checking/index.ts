import { apiUrls, axiosDownloadCSV, axiosInstance } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';

// --------------------------------------- INVOICE CHECKING ---------------------------------------

export interface InvoiceCheckingFilter {
    limit?: number;
    offset?: number;
    search?: string;
    fromDate?: string;
    toDate?: string;
    status?: string;
    companyCreditorId?: string;
    companyDebtorId?: string;
    isCsv?: boolean;
    csvLabel?: string;
}

export interface InvoiceCheckingReportRow {
    id: string;
    [key: string]: unknown;
}

export interface GetInvoiceCheckingReportResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: InvoiceCheckingReportRow[];
    };
}

async function fetchInvoiceCheckingReport(
    api: { url: string; method: string },
    props: InvoiceCheckingFilter,
    csvKey: 'shortageReport' | 'goodsReturnReport' | 'barcodeMismatchReport',
    csvLabel: string,
): Promise<GetInvoiceCheckingReportResponse | void> {
    if (props.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'invoiceChecking', listType: csvKey, label: props.csvLabel || csvLabel });
    } else {
        return (
            await axiosInstance({
                url: api.url,
                method: api.method,
                data: props,
            })
        ).data;
    }
}

// --------------------------------------- Shortage Report ---------------------------------------

export async function getShortageReport(props: InvoiceCheckingFilter) {
    return fetchInvoiceCheckingReport(apiUrls.invoiceChecking.shortageReport, props, 'shortageReport', 'Shortage_Report');
}

export const useGetShortageReport = (props: InvoiceCheckingFilter) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.invoiceChecking), 'shortageReport', props],
        queryFn: async () => await getShortageReport(props),
    });
};

// --------------------------------------- Goods Return Report ---------------------------------------

export async function getGoodsReturnReport(props: InvoiceCheckingFilter) {
    return fetchInvoiceCheckingReport(
        apiUrls.invoiceChecking.goodsReturnReport,
        props,
        'goodsReturnReport',
        'Goods_Return_Report',
    );
}

export const useGetGoodsReturnReport = (props: InvoiceCheckingFilter) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.invoiceChecking), 'goodsReturnReport', props],
        queryFn: async () => await getGoodsReturnReport(props),
    });
};

// --------------------------------------- Barcode Mismatch Report ---------------------------------------

export async function getBarcodeMismatchReport(props: InvoiceCheckingFilter) {
    return fetchInvoiceCheckingReport(
        apiUrls.invoiceChecking.barcodeMismatchReport,
        props,
        'barcodeMismatchReport',
        'Barcode_Mismatch_Report',
    );
}

export const useGetBarcodeMismatchReport = (props: InvoiceCheckingFilter) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.invoiceChecking), 'barcodeMismatchReport', props],
        queryFn: async () => await getBarcodeMismatchReport(props),
    });
};

// --------------------------------------- Reason Master ---------------------------------------

export interface ShortageReturnReason {
    id: string;
    name?: string;
    description?: string;
    reason?: string;
    type?: 'SHORTAGE' | 'RETURN' | string;
    isActive?: boolean;
    active?: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface GetReasonMasterResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: ShortageReturnReason[];
    };
}

export interface ReasonMasterFilter {
    limit?: number;
    offset?: number;
    search?: string;
    type?: string;
    isCsv?: boolean;
    csvLabel?: string;
}

export async function getReasonMasterList(props: ReasonMasterFilter): Promise<GetReasonMasterResponse | void> {
    if (props.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'invoiceChecking', listType: 'reasonMasterList', label: props.csvLabel || 'Shortage_Return_Reason_Master' });
    } else {
        return (
            await axiosInstance({
                url: apiUrls.invoiceChecking.reasonMasterList.url,
                method: apiUrls.invoiceChecking.reasonMasterList.method,
                data: props,
            })
        ).data;
    }
}

export const useGetReasonMasterList = (props: ReasonMasterFilter) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.invoiceChecking), 'reasonMasterList', props],
        queryFn: async () => await getReasonMasterList(props),
    });
};

export const shortageReturnReasonSchema = z.object({
    name: z.string().min(1, 'Reason is required'),
    description: z.string().optional(),
    type: z.string().min(1, 'Type is required'),
    isActive: z.boolean().default(true),
});

export type ShortageReturnReasonPayload = z.infer<typeof shortageReturnReasonSchema>;

export async function createReasonMaster(data: ShortageReturnReasonPayload) {
    return (
        await axiosInstance({
            url: apiUrls.invoiceChecking.reasonMasterCreate.url,
            method: apiUrls.invoiceChecking.reasonMasterCreate.method,
            data,
        })
    ).data;
}

export const useCreateReasonMaster = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createReasonMaster,
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.invoiceChecking), 'reasonMasterList'] }),
    });
};

export async function updateReasonMaster(data: ShortageReturnReasonPayload & { id: string }) {
    return (
        await axiosInstance({
            url: apiUrls.invoiceChecking.reasonMasterUpdate.url,
            method: apiUrls.invoiceChecking.reasonMasterUpdate.method,
            data,
        })
    ).data;
}

export const useUpdateReasonMaster = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateReasonMaster,
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.invoiceChecking), 'reasonMasterList'] }),
    });
};

export async function removeReasonMaster(id: string) {
    return (
        await axiosInstance({
            url: apiUrls.invoiceChecking.reasonMasterDelete.url,
            method: apiUrls.invoiceChecking.reasonMasterDelete.method,
            data: { id },
        })
    ).data;
}

export const useRemoveReasonMaster = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeReasonMaster,
        onSuccess: () =>
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.invoiceChecking), 'reasonMasterList'] }),
    });
};
