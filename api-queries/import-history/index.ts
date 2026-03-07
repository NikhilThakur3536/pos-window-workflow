import { useQuery } from '@tanstack/react-query';
import { apiUrls, axiosDownloadCSV, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

export const IMPORT_HISTORY_TYPES = {
    SUPPLIER_MARKUP: 'SUPPLIER_MARKUP',
    PRODUCT_WISE_QTY_DISCOUNT: 'PRODUCT_WISE_QTY_DISCOUNT',
    PRODUCT_WISE_QTY_DISCOUNT_DEBTOR: 'PRODUCT_WISE_QTY_DISCOUNT_DEBTOR',
    PROMOTIONAL_PRICE_WHOLESALE: 'PROMOTIONAL_PRICE_WHOLESALE',
    PROMOTIONAL_PRICE_RETAIL: 'PROMOTIONAL_PRICE_RETAIL',
    SUPPLIERS: 'SUPPLIERS',
    ALL_SHOPS: 'ALL_SHOPS',
} as const;

export type ImportHistoryTypesType = (typeof IMPORT_HISTORY_TYPES)[keyof typeof IMPORT_HISTORY_TYPES];

export type FilterProps = {
    limit?: number;
    offset?: number;
    importType: ImportHistoryTypesType;
    isCsv?: boolean;
    csvLabel?: string;
};

export type ImportUserType = {
    id: string;
    name: string;
};

export interface ImportHistoryDetails {
    id: string;
    importType?: ImportHistoryTypesType;
    status?: string;
    totalRows: number;
    validRows: number;
    invalidRows: number;
    flushedRows?: number;
    fileName: string;
    s3FileUrl: string;
    createdAt: string;
    createdBy: ImportUserType;
    approvedAt?: string | null;
    approvedBy?: string | null;
}

export interface GetImportHistoryResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: ImportHistoryDetails[];
    };
}

export async function getImportHistory(props: FilterProps): Promise<GetImportHistoryResponse | void> {
    if (props?.isCsv) {
        axiosDownloadCSV({
            filters: props,
            key: 'importHistory',
            label: props?.csvLabel,
        });
    } else {
        return (
            await axiosInstance({
                url: apiUrls.importHistory.list.url,
                method: apiUrls.importHistory.list.method,
                data: props,
            })
        ).data;
    }
}

export const useGetImportHistory = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.importHistory), props],
        queryFn: async () => await getImportHistory(props),
    });
};
