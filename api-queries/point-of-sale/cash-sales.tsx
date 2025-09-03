import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';

const validTimezones = moment.tz.names();

export interface CashSalesCartItemType {
    companyStockDetailId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    discount: number;
    comment: string;
    lineComment?: string;
    lineDiscount?: number;
    selectedSerialNumber?: string;
}

export interface CashSalesDetails {
    id: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    companyDebtorId?: string;
    changeDue?: number;
    manualDiscount?: number;
    totalPrice: number;
    tenderTypeId: string;
    tenderType: string;
    tenderValue: number;
    couponId?: string;
    couponAmount?: number;
    voucherId?: string;
    voucherAmount?: number;
    items: CashSalesCartItemType[];
}

export const cartItemSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Product is required'),
    description: z.string().optional(),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    unitPrice: z.number().nonnegative(),
    discount: z.number().nonnegative(),
    lineTotal: z.number().nonnegative(),
});

export const CashSalesBaseSchema = z.object({
    // Totals
    companyDebtorId: z.string().optional(),
    totalPrice: z.number(),
    manualDiscount: z.number().optional(),

    // Payment Methods
    tenderTypeId: z.string(),
    tenderType: z.string(),
    tenderValue: z.number(),
    // For Cash
    changeDue: z.number().optional(),
    // For Card
    cardNumber: z.string().optional(),
    cardExpiryDate: z.string().optional(),
    // For Cheque
    reference: z.string().optional(),
    bankAccountNumber: z.string().optional(),

    // Discounts
    couponId: z.string().optional(),
    couponAmount: z.number().optional(),
    voucherId: z.string().optional(),
    voucherAmount: z.number().optional(),
    items: z.array(cartItemSchema),
});

export const cashSalesCreateSchema = CashSalesBaseSchema.extend({
    timezone: z.string(),
}).refine((data) => validTimezones.includes(data.timezone), {
    path: ['timezone'],
    message: 'Invalid timezone',
});

export type CashSaleCreateSchema = z.infer<typeof cashSalesCreateSchema>;

export type MutateCashSaleResponse = {
    success: boolean;
};

export async function createCashSales(data: CashSaleCreateSchema): Promise<MutateCashSaleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashSales.create.url,
            method: apiUrls.cashSales.create.method,
            data,
        })
    ).data;
}

export const useCreateCashSales = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCashSales,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashSales)] });
        },
    });
};
