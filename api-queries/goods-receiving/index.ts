import { apiUrls, axiosInstance } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import moment from 'moment-timezone';
import { z } from 'zod';

const validTimezones = moment.tz.names();

// --------------------------------------- Goods Receiving ---------------------------------------

export const goodsReceivingBaseSchema = z.object({
    companyCreditorId: z.string().uuid(),
    name: z.string().min(1, 'Supplier name is required'),
    transactionType: z.string().min(1, 'Transaction type is required'),
    address: z.string().min(1, 'Address is required'),
    telephone: z.string().optional(),
    email: z
        .string()
        .optional()
        .refine((val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
            message: 'Invalid email address',
        }),
    taxNumber: z.string().optional(),
    invoiceDiscountPercentage: z.number().min(0).max(100).optional(),
    grvDate: z.string().min(1, 'GRV date is required'),
    supplierInvoiceNumber: z.string().min(1, 'Supplier invoice number is required'),
    deliveryMethod: z.string().optional(),
    orderNumber: z.string().optional(),
    grvMemo: z.string().optional(),
    deliveryNoteNumber: z.string().optional(),
    sourceDocument: z.string().optional(),
    invoiceInclusive: z.boolean(),
    warehouseId: z.string().optional(),
    internalOrderNo: z.string().optional(),
    documentGpPercentage: z.number().min(0).max(100).optional(),
    goodsTotal: z.number().min(0),
    discountAmount: z.number().min(0),
    taxAmount: z.number().min(0),
    totalQuantity: z.number().min(0),
    items: z
        .array(
            z.object({
                companyStockDetailId: z.string().uuid(),
                description: z.string().min(1, 'Description is required'),
                priceType: z.string().min(1, 'Price type is required'),
                unitPrice: z.number().min(0),
                quantity: z.number().int('Quantity must be a whole number').min(1, 'Quantity must be at least 1'),
                discountPercentage: z.number().min(0).max(100),
                gp: z.number().min(0).max(100),
                markup: z.number().min(0).max(100),
                lineTotal: z.number().min(0),
                // companyStockPricingId: z.string().uuid(),
                // companyStockPricingTypeId: z.string().uuid(),
            }),
        )
        .min(1, 'At least one item is required'),
});

export const goodsReceivingSchema = goodsReceivingBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type GoodsReceivingSchema = z.infer<typeof goodsReceivingSchema>;

export interface GoodsReceivingFilter {
    limit?: number;
    offset?: number;
    searchKey?: string;
    status?: string;
}

export interface GetGoodsReceivingListResponse {
    success: boolean;
    message: string;
    count: number;
    data: GoodsReceivingSchema[];
}

export interface GetGoodsReceivingByIdResponse {
    success: boolean;
    data: GoodsReceivingSchema;
}

export interface MutateGoodsReceivingResponse {
    success: boolean;
}

export async function getGoodsReceivingList(props: GoodsReceivingFilter): Promise<GetGoodsReceivingListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsReceiving.list.url,
            method: apiUrls.goodsReceiving.list.method,
            data: props,
        })
    ).data;
}

export const useGetGoodsReceivingList = (props: GoodsReceivingFilter) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.goodsReceiving), props],
        queryFn: async () => await getGoodsReceivingList(props),
    });
};

export async function getGoodsReceivingById(orderId: string): Promise<GetGoodsReceivingByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsReceiving.get.url,
            method: apiUrls.goodsReceiving.get.method,
            data: { orderId },
        })
    ).data;
}

export const useGetGoodsReceivingById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.goodsReceiving), id],
        queryFn: async () => await getGoodsReceivingById(id),
        enabled: !!id,
    });
};

export async function createGoodsReceiving(data: GoodsReceivingSchema): Promise<MutateGoodsReceivingResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsReceiving.create.url,
            method: apiUrls.goodsReceiving.create.method,
            data,
        })
    ).data;
}

export const useCreateGoodsReceiving = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createGoodsReceiving,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.goodsReceiving)] });
        },
    });
};

export async function removeGoodsReceiving(orderId: string): Promise<MutateGoodsReceivingResponse> {
    return (
        await axiosInstance({
            url: apiUrls.goodsReceiving.delete.url,
            method: apiUrls.goodsReceiving.delete.method,
            data: { orderId },
        })
    ).data;
}

export const useRemoveGoodsReceiving = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeGoodsReceiving,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.goodsReceiving)] });
        },
    });
};
