import { axiosInstance, queryKeys } from '@/api-queries';
import { CreateCompanyPricingTypeSchema } from '@/schema/company/pricing-type';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface CompanyStockPricingType {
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

export interface CreateCompanyPricingResponse {
    success: boolean;
    message: string;
    data: CompanyStockPricingType;
}

export async function createCompanyStockPricingType(
    payload: CreateCompanyPricingTypeSchema,
): Promise<CreateCompanyPricingResponse> {
    return (await axiosInstance.post('/api/company/companyStockPricingTypes/create', payload)).data;
}

export const useCreateCompanyStockPricingType = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCompanyStockPricingType,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.COMPANY.STOCK_PRICING_TYPE] });
        },
    });
};
