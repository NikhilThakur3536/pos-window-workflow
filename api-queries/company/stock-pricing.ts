import { axiosInstance, queryKeys } from '@/api-queries';
import { StockDetails } from '@/api-queries/company/stock-details';
import { CreateStockPricingSchema, UpdateStockPricingSchema } from '@/schema/company/stock-details';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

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
    type: CompanyStockPricingType;
}

export interface CompanyStockPricingDetails {
    pricingTypes: CompanyStockPricing[];
}

export type CompanyStockPricingTypeDetails = CompanyStockPricingDetails['pricingTypes'][number];

export type CompanyStockPricingListResponse = {
    count: number;
    rows: CompanyStockPricingDetails[];
};

export async function companyStockPricingList(companyStockDetailId: string): Promise<CompanyStockPricingListResponse> {
    return (await axiosInstance.post('/api/company/companyStockPricing/price', { companyStockDetailId })).data;
}

export const useCompanyStockPricingList = (companyStockDetailId: string) => {
    return useQuery({
        queryKey: [queryKeys.COMPANY.STOCK_PRICING, companyStockDetailId],
        queryFn: async () => await companyStockPricingList(companyStockDetailId),
        enabled: !!companyStockDetailId,
    });
};

export async function createCompanyStockPricing(data: CreateStockPricingSchema) {
    return (await axiosInstance.post('/api/company/companyStockPricing/create', data)).data;
}

export const useCreateCompanyStockPricing = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCompanyStockPricing,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.COMPANY.STOCK_PRICING] });
        },
    });
};

export async function updateCompanyStockPricing(data: UpdateStockPricingSchema) {
    return (await axiosInstance.post('/api/company/companyStockPricing/update', data)).data;
}

export const useUpdateCompanyStockPricing = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateCompanyStockPricing,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.COMPANY.STOCK_PRICING] });
        },
    });
};
