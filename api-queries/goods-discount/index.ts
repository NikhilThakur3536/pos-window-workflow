import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '../';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { StockDetails } from '../company/stock-details';
import { CompanyCreditor } from '@/types';

const validTimezones = moment.tz.names();

// --------------------------------------- GOODS DISCOUNT ---------------------------------------

// Goods Discounts Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    isCsv?: boolean;
    csvLabel?: string;
};

export interface GoodsDiscount {
    quantity: number;
    discountPercent: number;
}

export interface GoodsDiscountDetails {
    id: string;
    CompanyStockDetail: StockDetails;
    CompanyCreditor: CompanyCreditor;
    discounts: GoodsDiscount[];
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
}

export interface GetGoodsDiscountResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: GoodsDiscountDetails[];
    };
}

export async function getGoodsDiscounts(props: FilterProps): Promise<GetGoodsDiscountResponse | void> {
    return (
        await axiosInstance({
            url: apiUrls.goodsDiscounts.list.url,
            method: apiUrls.goodsDiscounts.list.method,
            data: props,
        })
    ).data;
}

export const useGetGoodsDiscounts = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.goodsDiscounts), props],
        queryFn: async () => await getGoodsDiscounts(props),
    });
};

// Goods Discount Get By Id
export interface GetGoodsDiscountByIdResponse {
    success: boolean;
    data: GoodsDiscountDetails;
}

export async function getGoodsDiscountById(id: string): Promise<GetGoodsDiscountByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsDiscounts.get.url,
            method: apiUrls.goodsDiscounts.get.method,
            data: { id },
        })
    ).data;
}

export const useGetGoodsDiscountById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.goodsDiscounts), id],
        queryFn: async () => await getGoodsDiscountById(id),
    });
};

// Goods Discount Create

export const goodsDiscountBaseSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Stock item is required'),
    companyCreditorId: z.string().min(1, 'Creditor is required'),
    discounts: z
        .array(
            z.object({
                quantity: z.number().min(1, 'Quantity must be at least 1'),
                discountPercent: z.number().min(0, 'Discount percent must be at least 0'),
            }),
        )
        .min(1, 'At least one quantity discount is required'),
});

export const goodsDiscountCreateSchema = goodsDiscountBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type GoodsDiscountCreateSchema = z.infer<typeof goodsDiscountCreateSchema>;

export type MutateGoodsDiscountResponse = {
    success: boolean;
};

export async function createGoodsDiscount(data: GoodsDiscountCreateSchema): Promise<MutateGoodsDiscountResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsDiscounts.create.url,
            method: apiUrls.goodsDiscounts.create.method,
            data,
        })
    ).data;
}

export const useCreateGoodsDiscount = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createGoodsDiscount,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.goodsDiscounts)] });
        },
    });
};

// Goods Discount Update

export const goodsDiscountUpdateSchema = goodsDiscountBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type GoodsDiscountUpdateSchema = z.infer<typeof goodsDiscountUpdateSchema>;

export async function updateGoodsDiscount(data: GoodsDiscountUpdateSchema): Promise<MutateGoodsDiscountResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsDiscounts.update.url,
            method: apiUrls.goodsDiscounts.update.method,
            data,
        })
    ).data;
}

export const useUpdateGoodsDiscount = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateGoodsDiscount,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.goodsDiscounts)] });
        },
    });
};

// Goods Discount Delete

export async function removeGoodsDiscount(companyStockQtyDiscountId: string): Promise<MutateGoodsDiscountResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsDiscounts.delete.url,
            method: apiUrls.goodsDiscounts.delete.method,
            data: { companyStockQtyDiscountId },
        })
    ).data;
}

export const useRemoveGoodsDiscount = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeGoodsDiscount,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.goodsDiscounts)] });
        },
    });
};

// Applicable GRV Discount Percentage

interface GetPromotionResponse {
    success: boolean;
    message: string;
    data: {
        discountPercent: number;
    };
}

export type ApplicableDiscountFilterProps = {
    companyCreditorId: string;
    companyStockDetailId: string;
    quantity: number;
};

export async function getApplicableDiscount(props: ApplicableDiscountFilterProps): Promise<GetPromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsDiscounts.applicable.url,
            method: apiUrls.goodsDiscounts.applicable.method,
            data: props,
        })
    ).data;
}

export const useGetApplicableDiscount = (props: ApplicableDiscountFilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.goodsDiscounts), props],
        queryFn: async () => await getApplicableDiscount(props),
        enabled: options?.enabled ?? true,
    });
};
