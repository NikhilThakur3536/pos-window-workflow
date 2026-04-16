import { apiUrls, axiosDownloadCSV, axiosInstance } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import moment from 'moment-timezone';
import { z } from 'zod';
import { StockDetails } from '../company/stock-details';
import { useAuthUser } from '@/stores/auth-user.store';

const validTimezones = moment.tz.names();

// --------------------------------------- Goods Receiving ---------------------------------------

export const goodsReceivingBaseSchema = z.object({
    companyCreditorId: z.string(),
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
            z
                .object({
                    companyStockDetailId: z.string(),
                    description: z.string().min(1, 'Description is required'),
                    originalUnitPrice: z.number().min(0),
                    unitPrice: z.number().min(0),
                    quantity: z
                        .number()
                        .int('Quantity cannot have decimal values')
                        .min(1, 'Quantity must be at least 1'),
                    freeStock: z
                        .number()
                        .int('Free stock cannot have decimal values')
                        .min(0, 'Free stock can not be less than 0'),
                    discountPercentage: z.number().min(0).max(100),
                    discount: z.number().min(0),
                    lineTotal: z.number().min(0),
                    isPriceLocked: z.boolean(),
                    companyStockPricingTypeId: z.string().optional(),
                    sellingPrice: z.number().optional(),
                    markup: z.number().optional(),
                    gp: z.number().optional(),
                })
                .refine(
                    (item) => {
                        if (item.companyStockPricingTypeId && !item.sellingPrice) {
                            return false;
                        }
                        return true;
                    },
                    {
                        message: 'Selling price is required since set selling price is checked.',
                        path: ['sellingPrice'],
                    },
                ),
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
    search?: string;
    status?: string;
    isCsv?: boolean;
    csvLabel?: string;
    isReturned?: boolean;
    companyCreditorId?: string;
}

export interface GoodsReceivingCartItem {
    companyStockDetailId: string;
    companyStockPricingId?: string;
    description: string;
    unitPrice: number;
    originalUnitPrice: number;
    quantity: number;
    freeStock: number;
    discount: number;
    discountPercentage: number;
    lineTotal: number;
    code?: string;
    additionalCost?: number;
    isPriceLocked: boolean;

    // Pricing Type
    companyStockPricingTypeId?: string;
    sellingPrice?: number;
    gp?: number;
    markup?: number;
}

export interface GoodsReceivingItem extends GoodsReceivingCartItem {
    CompanyStockDetail: StockDetails;
}

export interface GoodsReceivingDetails {
    id: string;
    createdAt: string;
    updatedAt: string;
    companyId: string;
    domainId: string;
    timezone: string;
    companyCreditorId: string;
    name: string;
    transactionType: string;
    address: string;
    telephone: string;
    email: string;
    taxNumber: string;
    invoiceDiscountPercentage: number;
    grvDate: string;
    supplierInvoiceNumber: string;
    deliveryMethod: string;
    orderNumber: string;
    grvMemo: string;
    deliveryNoteNumber: string;
    sourceDocument: string;
    invoiceInclusive: boolean;
    warehouseId: string;
    internalOrderNo: string;
    documentGpPercentage: number;
    goodsTotal: number;
    discountAmount: number;
    taxAmount: number;
    totalQuantity: number;
    CreditorGoodsReceivingOrderItems: GoodsReceivingItem[];
    DebtorGoodsReceivingOrderItems: GoodsReceivingItem[];
    isReturned: boolean;
}

export interface GetGoodsReceivingListResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: GoodsReceivingDetails[];
    };
}

export interface GetGoodsReceivingByIdResponse {
    success: boolean;
    data: GoodsReceivingDetails;
}

export interface MutateGoodsReceivingResponse {
    success: boolean;
    message: string;
    data: GoodsReceivingDetails;
}

export async function getGoodsReceivingList(
    props: GoodsReceivingFilter,
): Promise<GetGoodsReceivingListResponse | void> {
    if (props?.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'goodsReceiving', label: props?.csvLabel });
    } else {
        return (
            await axiosInstance({
                url: apiUrls.goodsReceiving.list.url,
                method: apiUrls.goodsReceiving.list.method,
                data: props,
            })
        ).data;
    }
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
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stocks)] });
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
