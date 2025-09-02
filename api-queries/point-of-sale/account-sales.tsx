import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';

const validTimezones = moment.tz.names();

export interface CartItemReponse {
    companyStockDetailId: string;
    companyStockPricingId: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
}

export interface AccountSalesDetails {
    id: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    accountNo: string;
    nameAndAddressDetails: string;
    tel: string;
    email: string;
    tax: string;
    invoiceDisc: number;
    invoiceDate: string;
    deliveryMethod: string;
    invoiceNumber: string;
    orderNumber: string;
    repNumber: string;
    invoiceMemo: string;
    deliveryNoteNo: string;
    storeDepartment: string;
    sourceDocument: string;
    invoiceInclusive: 'Yes' | 'No';
    warehouse: string;
    internalOrderNo: string;
    documentGP: number;
    goodsTotal: number;
    discountAmnt: number;
    taxAmount: number;
    totalQuantity: number;
    items: CartItemReponse[];
}

export const cartItemSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Product is required'),
    companyStockPricingId: z.string().min(1, 'Pricing type is required'),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    unitPrice: z.number().nonnegative(),
    lineTotal: z.number().nonnegative(),
});

export const AccountSalesBaseSchema = z.object({
    // Document Details
    companyDebtorId: z.string().min(1, 'Account selection is required'),
    name: z.string().min(1, 'Name is required'),
    address: z.string().min(1, 'Address details is required'),
    telephone: z.string().optional(),
    email: z.email('Invalid email format').optional().or(z.literal('')),
    taxNumber: z.number().optional(),

    // Invoice Details
    invoiceDiscountPercentage: z.number().min(0, 'Invoice discount cannot be negative'),
    invoiceDate: z.string().min(1, 'Invoice date is required'),
    deliveryMethod: z.string().optional(),
    invoiceNumber: z.string().min(1, 'Invoice number is required'),
    orderNumber: z.string().optional(),
    internalOrderNo: z.string().optional(),
    repId: z.string().optional(),
    invoiceMemo: z.string().optional(),
    deliveryNoteNumber: z.string().optional(),
    invoiceInclusive: z.enum(['Yes', 'No']),

    // Additional Details
    storeDepartmentId: z.string().optional(),
    sourceDocument: z.string().optional(),
    warehouseId: z.string().optional(),
    documentGpPercentage: z.number().min(0, 'Document GP cannot be negative'),

    // Cart Details
    goodsTotal: z.number().min(0, 'Goods total cannot be negative'),
    discountAmount: z.number().min(0, 'Discount amount cannot be negative'),
    taxAmount: z.number().min(0, 'Tax amount cannot be negative'),
    totalQuantity: z.number().min(0, 'Total quantity cannot be negative'),
    items: z.array(cartItemSchema).min(1, 'At least one product must be selected'),
});

export const accountSalesCreateSchema = AccountSalesBaseSchema.extend({
    timezone: z.string(),
}).refine((data) => validTimezones.includes(data.timezone), {
    path: ['timezone'],
    message: 'Invalid timezone',
});

export type AccountSalesCreateSchema = z.infer<typeof accountSalesCreateSchema>;

export type MutateAccountSalesResponse = {
    success: boolean;
};

export async function createAccountSales(data: AccountSalesCreateSchema): Promise<MutateAccountSalesResponse> {
    return (
        await axiosInstance({
            url: apiUrls.accountSales.create.url,
            method: apiUrls.accountSales.create.method,
            data,
        })
    ).data;
}

export const useCreateAccountSales = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createAccountSales,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.accountSales)] });
        },
    });
};
