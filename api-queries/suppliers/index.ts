import { axiosInstance, apiUrls } from '@/api-queries';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getApiKey } from '@/utils/helpers';
import { CompanyCreditor } from '@/types';
import { z } from 'zod';

// --------------------------------------- Supplier Pricing ---------------------------------------

export const SUPPLIER_PRICING_STATUSES = ['ACTIVE', 'INACTIVE'] as const;
export type SupplierPricingStatus = (typeof SUPPLIER_PRICING_STATUSES)[number];

export interface SupplierPricingInput {
    companyCreditorId: string;
    companyStockDetailId: string;
    companyStockPricingTypeId?: string;
    unitCost: number;
    primary?: boolean;
    status?: SupplierPricingStatus;
    // Order-level management (optional)
    reorderLevel?: number | null;
    standardOrderQuantity?: number | null;
    maximumOrderQuantity?: number | null;
    safetyStockQuantity?: number | null;
    orderMultiple?: number | null;
    minimumOrderQuantity?: number | null;
    leadTimeDays?: number | null;
    deliveryCycle?: string | null;
}

export const supplierPricingSchema = z.object({
    companyCreditorId: z.string().min(1, 'Supplier is required'),
    companyStockDetailId: z.string().min(1, 'Product is required'),
    companyStockPricingTypeId: z.string().optional(),
    unitCost: z.coerce.number().min(0, 'Unit cost must be 0 or greater'),
    primary: z.boolean().optional(),
    status: z.enum(SUPPLIER_PRICING_STATUSES).optional(),
    reorderLevel: z.coerce.number().nonnegative().optional().nullable(),
    standardOrderQuantity: z.coerce.number().nonnegative().optional().nullable(),
    maximumOrderQuantity: z.coerce.number().nonnegative().optional().nullable(),
    safetyStockQuantity: z.coerce.number().nonnegative().optional().nullable(),
    orderMultiple: z.coerce.number().positive().optional().nullable(),
    minimumOrderQuantity: z.coerce.number().nonnegative().optional().nullable(),
    leadTimeDays: z.coerce.number().nonnegative().optional().nullable(),
    deliveryCycle: z.string().optional().nullable(),
});

export type SupplierPricingSchema = z.infer<typeof supplierPricingSchema>;

export interface SupplierPricingFilters {
    companyCreditorId?: string;
    companyStockDetailId?: string;
    companyDebtorId?: string;
    companyWarehouseId?: string;
    status?: SupplierPricingStatus | string;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface SupplierPricingRecord {
    id: string;
    companyId: string;
    companyCreditorId: string;
    companyStockDetailId: string;
    companyStockPricingTypeId?: string;
    unitCost: number;
    primary: boolean;
    status: SupplierPricingStatus;
    reorderLevel?: number | null;
    standardOrderQuantity?: number | null;
    maximumOrderQuantity?: number | null;
    safetyStockQuantity?: number | null;
    orderMultiple?: number | null;
    minimumOrderQuantity?: number | null;
    leadTimeDays?: number | null;
    deliveryCycle?: string | null;
    createdAt?: string;
    updatedAt?: string;
    CompanyCreditor?: Partial<CompanyCreditor>;
    CompanyStockDetail?: {
        id?: string;
        itemCode?: string;
        description?: string;
        barcode?: string;
    };
}

export interface GetSupplierPricingListResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: SupplierPricingRecord[];
    };
}

export interface GetSupplierPricingResponse {
    success: boolean;
    message: string;
    data: SupplierPricingRecord;
}

export interface MutateSupplierPricingResponse {
    success: boolean;
    message: string;
    data: SupplierPricingRecord;
}

export async function getSupplierPricingList(
    props: SupplierPricingFilters,
): Promise<GetSupplierPricingListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.list.url,
            method: apiUrls.supplierPricing.list.method,
            data: props,
        })
    ).data;
}

export const useGetSupplierPricingList = (props: SupplierPricingFilters) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.supplierPricing), 'list', props],
        queryFn: async () => await getSupplierPricingList(props),
    });
};

export async function getSupplierPricing(id: string): Promise<GetSupplierPricingResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.get.url,
            method: apiUrls.supplierPricing.get.method,
            data: { id },
        })
    ).data;
}

export async function createSupplierPricing(
    data: SupplierPricingSchema,
): Promise<MutateSupplierPricingResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.create.url,
            method: apiUrls.supplierPricing.create.method,
            data,
        })
    ).data;
}

export async function updateSupplierPricing(
    data: SupplierPricingSchema & { id: string },
): Promise<MutateSupplierPricingResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.update.url,
            method: apiUrls.supplierPricing.update.method,
            data,
        })
    ).data;
}

export async function deleteSupplierPricing(
    id: string,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.delete.url,
            method: apiUrls.supplierPricing.delete.method,
            data: { id },
        })
    ).data;
}

export async function setPrimarySupplierPricing(
    id: string,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.setPrimary.url,
            method: apiUrls.supplierPricing.setPrimary.method,
            data: { id },
        })
    ).data;
}

export const useMutateSupplierPricing = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            action,
            data,
        }: {
            action: 'create' | 'update' | 'delete' | 'setPrimary';
            data: SupplierPricingSchema | SupplierPricingSchema & { id: string } | { id: string };
        }) => {
            if (action === 'create') return createSupplierPricing(data as SupplierPricingSchema);
            if (action === 'update') return updateSupplierPricing(data as SupplierPricingSchema & { id: string });
            if (action === 'setPrimary') return setPrimarySupplierPricing((data as { id: string }).id);
            return deleteSupplierPricing((data as { id: string }).id);
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.supplierPricing)] });
        },
    });
};

// --------------------------------------- Supplier Cost Comparison ---------------------------------------

export interface SupplierCostComparisonFilters {
    companyStockDetailIds?: string[];
    companyDebtorId?: string;
    companyWarehouseId?: string;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface SupplierCostComparisonItem {
    companyStockDetailId: string;
    itemCode?: string;
    description?: string;
    lowestCost?: number;
    highestCost?: number;
    averageCost?: number;
    totalSuppliers?: number;
    savings?: number;
    suppliers?: Array<{
        companyCreditorId: string;
        supplierName?: string;
        accountNumber?: string;
        unitCost: number;
        primary: boolean;
        leadTimeDays?: number | null;
        currency?: string;
    }>;
}

export interface SupplierCostComparisonResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: SupplierCostComparisonItem[];
    };
}

export async function getSupplierCostComparison(
    props: SupplierCostComparisonFilters,
): Promise<SupplierCostComparisonResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierPricing.compare.url,
            method: apiUrls.supplierPricing.compare.method,
            data: props,
        })
    ).data;
}

export const useGetSupplierCostComparison = (props: SupplierCostComparisonFilters) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.supplierPricing), 'compare', props],
        queryFn: async () => await getSupplierCostComparison(props),
    });
};

// --------------------------------------- Replenishment Recommendations ---------------------------------------

export interface ReplenishmentRecommendFilters {
    companyStockDetailIds: string[];
    companyDebtorId?: string;
    companyWarehouseId?: string;
    categoryId?: string;
    asOfDate?: string;
    includeNonReorder?: boolean;
    limit?: number;
    offset?: number;
}

export const replenishmentRecommendSchema = z.object({
    companyStockDetailIds: z.array(z.string()).min(1, 'At least one product is required'),
    companyDebtorId: z.string().optional(),
    companyWarehouseId: z.string().optional(),
    asOfDate: z.string().optional(),
    includeNonReorder: z.boolean().optional(),
    limit: z.number().optional(),
    offset: z.number().optional(),
});

export type ReplenishmentRecommendSchema = z.infer<typeof replenishmentRecommendSchema>;

export interface ReplenishmentRecommendItem {
    companyCreditorId?: string;
    companyStockDetailId: string;
    itemCode?: string;
    description?: string;
    stockOnHand: number;
    stockOnOrder?: number;
    stockPosition?: number;
    reorderLevel?: number | null;
    reorderTriggered?: boolean;
    safetyStockQuantity?: number | null;
    rawRecommendedQuantity?: number;
    standardOrderQuantity?: number | null;
    minimumOrderQuantity?: number | null;
    orderMultiple?: number | null;
    maximumOrderQuantity?: number | null;
    recommendedQuantity?: number;
    agreedUnitCost?: number;
    supplier?: {
        companyCreditorId?: string;
        name?: string;
        accountNumber?: string;
    };
    currency?: string;
}

export interface GetReplenishmentRecommendResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: ReplenishmentRecommendItem[];
        preparedAt?: string;
        companyDebtorId?: string;
        companyWarehouseId?: string;
    };
}

export async function getReplenishmentRecommendations(
    props: ReplenishmentRecommendSchema,
): Promise<GetReplenishmentRecommendResponse> {
    return (
        await axiosInstance({
            url: apiUrls.replenishment.recommend.url,
            method: apiUrls.replenishment.recommend.method,
            data: props,
        })
    ).data;
}

export const useGetReplenishmentRecommendations = (props: ReplenishmentRecommendSchema | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.replenishment), 'recommend', props],
        enabled: !!props,
        queryFn: async () => await getReplenishmentRecommendations(props as ReplenishmentRecommendSchema),
    });
};

export interface ReplenishmentSaveInput {
    clientDocumentId: string;
    item: ReplenishmentRecommendItem[];
}

export async function saveReplenishmentRecommendations(
    data: ReplenishmentSaveInput,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.replenishment.save.url,
            method: apiUrls.replenishment.save.method,
            data,
        })
    ).data;
}

export const useSaveReplenishmentRecommendations = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: ReplenishmentSaveInput) => saveReplenishmentRecommendations(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.replenishment)] });
        },
    });
};

export interface ReplenishmentApproveInput {
    clientDocumentId: string;
    itemsToApprove: Array<{
        companyStockDetailId: string;
        companyCreditorId?: string;
        isApproved: boolean;
        approvedQuantity: number;
    }>;
}

export async function approveReplenishmentRecommendations(
    data: ReplenishmentApproveInput,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.replenishment.approve.url,
            method: apiUrls.replenishment.approve.method,
            data,
        })
    ).data;
}

export const useApproveReplenishmentRecommendations = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: ReplenishmentApproveInput) => approveReplenishmentRecommendations(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.replenishment)] });
        },
    });
};

// Conversion payload built from approved recommendations -> purchase order lines

export interface SupplierGroupedConversionItem {
    companyCreditorId: string;
    companyStockDetailId: string;
    orderedQuantity: number;
    agreedUnitCost: number;
    replenishmentRecommendationItemId?: string;
}

export interface ReplenishmentConversionPayloadInput {
    clientDocumentId: string;
}

export interface ReplenishmentConversionPayloadResponse {
    success: boolean;
    message: string;
    data?: {
        suppliers?: SupplierGroupedConversionItem[];
        purchaseOrders?: Array<{
            companyCreditorId: string;
            supplierName?: string;
            items: SupplierGroupedConversionItem[];
        }>;
    };
}

export async function getReplenishmentConversionPayload(
    data: ReplenishmentConversionPayloadInput,
): Promise<ReplenishmentConversionPayloadResponse> {
    return (
        await axiosInstance({
            url: apiUrls.replenishment.conversionPayload.url,
            method: apiUrls.replenishment.conversionPayload.method,
            data,
        })
    ).data;
}

export const useGetReplenishmentConversionPayload = () => {
    return useMutation({
        mutationFn: (data: ReplenishmentConversionPayloadInput) => getReplenishmentConversionPayload(data),
    });
};
