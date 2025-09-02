import { axiosInstance, handleError, queryKeys } from '@/api-queries';
import { CreateCompanyPricingLevelSchema } from '@/schema/company/pricing-level';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

type ListResponse<T> = {
    message: string;
    data: {
        count: number;
        rows: T[];
    };
};

type DataResponse<T> = {
    message: string;
    data: T;
    success: boolean;
};

export interface StockLevel {
    id: string;
    companyId: string;
    name: string;
    enable: number;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
    timezone: string;
    domainId: string;
}

export interface StockLevelQuery {
    limit?: number;
    offset?: number;
    status?: string;
    search?: string;
}

export const companyStockPricingLevelList = async (payload: StockLevelQuery): Promise<DataResponse<StockLevel[]>> => {
    return (
        await axiosInstance.get('/api/company/companyStockPricingCostLevelTypes/all', {
            params: {
                // limit,
                // offset,
                // ...payload,
            },
        })
    ).data;
};

export const useCompanyStockPricingLevelList = (payload: StockLevelQuery) => {
    return useQuery({
        queryKey: [queryKeys.COMPANY.STOCK_LEVEL, payload],
        queryFn: async () => await companyStockPricingLevelList(payload),
    });
};

export type CreateCompanyPricingLevelResponse = DataResponse<StockLevel>;

export const createCompanyStockPricingLevel = async (
    payload: CreateCompanyPricingLevelSchema,
): Promise<CreateCompanyPricingLevelResponse> => {
    return (await axiosInstance.post('/api/company/companyStockPricingCostLevelType/create', payload)).data;
};

export const useCreateCompanyStockPricingLevel = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCompanyStockPricingLevel,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.COMPANY.STOCK_LEVEL] });
        },
        onError: (error) => {
            handleError('Stock Pricing Level Creation Failed', error);
        },
    });
};
