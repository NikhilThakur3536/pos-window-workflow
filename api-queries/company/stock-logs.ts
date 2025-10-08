import { useQuery } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { CompanyCreditor } from '@/types';
import { WarehouseDetails } from '../warehouse';
import { StockDetails } from './stock-details';
import { UserDetails } from '../user';

// --------------------------------------- STOCK INVENTORY LOGS ---------------------------------------

// Stock Inventory Logs Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    companyStockDetailId?: string;
};

export interface StockInventoryLogDetails {
    id: string;
    companyId: string;
    domainId: string;
    companyStockDetailId: string;
    CompanyStockDetail: StockDetails;
    createdByUser: UserDetails;
    transactionType: string;
    sourceType: string;
    remarks: string;
    newStock: number;
    previousStock: number;
    quantity: number;
    unitCost: number;
    totalValue: number;
    status: 'ACTIVE' | 'INACTIVE';
    createdAt: string;
    updatedAt: string;
}

export interface GetStockInventoryLogResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: StockInventoryLogDetails[];
    };
}

export async function getStockInventoryLogs(props: FilterProps): Promise<GetStockInventoryLogResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockInventoryLogs.list.url,
            method: apiUrls.stockInventoryLogs.list.method,
            params: props,
        })
    ).data;
}

export const useGetStockInventoryLogs = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockInventoryLogs), props],
        queryFn: async () => await getStockInventoryLogs(props),
    });
};
