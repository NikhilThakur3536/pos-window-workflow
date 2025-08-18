import { axiosInstance, queryKeys } from '@/api';
import { useQuery } from '@tanstack/react-query';

interface CompanyStockPricingType {
    id: string;
    name: string;
    status: string;
    createdAt?: string;
    updatedAt?: string;
    companyId: string;
    domainId: string;
    timezone: string;
}

export interface CompanyStockPricingTypeListResponse {
    success: boolean;
    data: CompanyStockPricingType[];
}

export async function companyStockPricingTypeList(): Promise<CompanyStockPricingTypeListResponse> {
    return (await axiosInstance.get('/api/company/companyStockPricingTypes/all')).data;
}

export function useCompanyStockPricingTypeList() {
    return useQuery({
        queryKey: [queryKeys.COMPANY.STOCK_PRICING_TYPE],
        queryFn: companyStockPricingTypeList,
    });
}
