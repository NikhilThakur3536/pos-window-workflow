import { axiosInstance, queryKeys } from '@/api';
import { StockDetails } from '@/api/company/stock-details';
import { CreateStockPricingSchema } from '@/schema/company/stock-details';
import { useMutation, useQuery } from '@tanstack/react-query';

interface CompanyStockPricingType {
    id: string;
    createdAt: string;
    updatedAt: string;
    timezone: string;
    status: string;
    domainId: string;
    companyId: string;
    name: string;
}

export interface CompanyStockPricing {
    id: string;
    createdAt: string;
    updatedAt: string;
    timezone: string;
    status: string;
    domainId: string;
    companyId: string;
    companyStockDetailId: string;
    companyStockPricingTypeId: string;
    priceExclusive?: number;
    priceInclusive?: number;
    markupPercent?: number;
    gpPercent?: number;
    markupPercentLatestCost?: number;
    gpPercentLatestCost?: number;
    markupPercentFutureCost?: number;
    gpPercentFutureCost?: number;
    effectiveDate: string | null;
    isFuturePrice: boolean;
    appliedDate: string | null;
    enable: boolean;
    CompanyStockPricingType: CompanyStockPricingType;
    CompanyStockDetail: StockDetails;
}

export type CompanyStockPricingListResponse = {
    count: number;
    rows: CompanyStockPricing[];
};

export async function companyStockPricingList(companyStockDetailId: string): Promise<CompanyStockPricingListResponse> {
    return (await axiosInstance.post('/api/company/companyStockPricing/price', { companyStockDetailId })).data;
}

export const useCompanyStockPricingList = (companyStockDetailId: string) => {
    return useQuery({
        queryKey: [queryKeys.COMPANY.STOCK_PRICING, companyStockDetailId],
        queryFn: async () => await companyStockPricingList(companyStockDetailId),
    });
};

export async function createCompanyStockPricing(data: CreateStockPricingSchema) {
    return (await axiosInstance.post('/api/company/companyStockPricing/create', data)).data;
}

export const useCreateCompanyStockPricing = () => {
    return useMutation({
        mutationFn: createCompanyStockPricing,
    });
};
