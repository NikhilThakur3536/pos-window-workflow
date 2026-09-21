import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';
import { StockDetails } from '@/api-queries/company/stock-details';

// --------------------------------------- PRICING POLICIES (pricingMatrix) ---------------------------------------

export type PricingPolicyFilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface PricingPolicyDetails {
    id: string;
    name: string;
    companyId: string;
    domainId: string;
    transactionType: string;
    companyDebtorId?: string | null;
    companyWarehouseId?: string | null;
    companyStockDetailId?: string | null;
    companyStockCategoryId?: string | null;
    groupId?: string | null;
    userId?: string | null;
    maxDiscountPercent: number;
    maxDiscountAmount: number;
    allowPriceOverride: boolean;
    requireApprovalAboveLimit: boolean;
    priority: number;
    status: 'ACTIVE' | 'INACTIVE';
    timezone: string;
    createdAt: string;
    updatedAt: string;
    CompanyStockDetail?: StockDetails;
}

export interface GetPricingPolicyResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: PricingPolicyDetails[];
    };
}

export async function getPricingPolicies(props: PricingPolicyFilterProps): Promise<GetPricingPolicyResponse> {
    return (
        await axiosInstance({
            url: apiUrls.pricingMatrix.all.url,
            method: apiUrls.pricingMatrix.all.method,
            data: props,
        })
    ).data;
}

export const useGetPricingPolicies = (props: PricingPolicyFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.pricingMatrix), props],
        queryFn: async () => await getPricingPolicies(props),
    });
};

// Save / Create / Update
export const pricingPolicySchema = z.object({
    name: z.string().min(1, 'Name is required'),
    transactionType: z.string().min(1, 'Transaction type is required'),
    companyStockCategoryId: z.string().optional(),
    maxDiscountPercent: z.number().min(0, 'Max discount percent must be at least 0'),
    maxDiscountAmount: z.number().min(0, 'Max discount amount must be at least 0'),
    allowPriceOverride: z.boolean(),
    requireApprovalAboveLimit: z.boolean(),
    priority: z.number().min(0, 'Priority must be at least 0'),
    status: z.enum(['ACTIVE', 'INACTIVE']),
});

export type PricingPolicySchema = z.infer<typeof pricingPolicySchema>;

export type PricingPolicySavePayload = PricingPolicySchema & {
    pricingMatrixId?: string;
    id?: string;
    companyStockDetailId?: string | null;
    groupId?: string | null;
    userId?: string | null;
};

export type MutatePricingPolicyResponse = {
    success: boolean;
    message?: string;
};

export async function savePricingPolicy(data: PricingPolicySavePayload): Promise<MutatePricingPolicyResponse> {
    return (
        await axiosInstance({
            url: apiUrls.pricingMatrix.save.url,
            method: apiUrls.pricingMatrix.save.method,
            data,
        })
    ).data;
}

export const useSavePricingPolicy = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: savePricingPolicy,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.pricingMatrix)] });
        },
    });
};

// Delete
export async function deletePricingPolicy(id: string): Promise<MutatePricingPolicyResponse> {
    return (
        await axiosInstance({
            url: apiUrls.pricingMatrix.delete.url,
            method: apiUrls.pricingMatrix.delete.method,
            data: { id },
        })
    ).data;
}

export const useDeletePricingPolicy = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deletePricingPolicy,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.pricingMatrix)] });
        },
    });
};

// Resolve
export interface PricingMatrixResolveItem {
    companyStockDetailId: string;
    companyStockPricingId?: string;
    companyStockPricingTypeId?: string;
    quantity: number;
    unitPrice?: number;
    discount?: number;
    discountPercentage?: number;
    isDiscountOverride?: boolean;
    isPriceOverride?: boolean;
    originalUnitPrice?: number;
}

export interface PricingMatrixResolvePayload {
    transactionType: string;
    companyDebtorId?: string;
    companyWarehouseId?: string | null;
    discountAmount?: number;
    items: PricingMatrixResolveItem[];
}

export interface PricingMatrixResolveResponse {
    success?: boolean;
    message?: string;
    requiredActions?: string[];
}

export async function resolvePricingMatrix(
    data: PricingMatrixResolvePayload,
): Promise<PricingMatrixResolveResponse> {
    return (
        await axiosInstance({
            url: apiUrls.pricingMatrix.resolve.url,
            method: apiUrls.pricingMatrix.resolve.method,
            data,
        })
    ).data;
}

export const useResolvePricingMatrix = () => {
    return useMutation({
        mutationFn: resolvePricingMatrix,
    });
};
