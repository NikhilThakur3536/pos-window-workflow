import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { StockDetails } from '../company/stock-details';
import { TenderDetails } from './tenders';
import { CompanyCreditor } from '@/types';

const validTimezones = moment.tz.names();

// --------------------------------------- VOID SALES ---------------------------------------

// Void Sales Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface DiscountType {
    Voucher: TenderDetails;
    Coupon: TenderDetails;
}

export interface VoidSalesDetails extends VoidSaleCreateSchema, DiscountType {
    id: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    PosVoidSaleItems: VoidSaleInvoiceCartItem;
    PosDebtor: CompanyCreditor;
    PosTenderType: TenderDetails;
}

// Invoice

export interface VoidSaleCartItemBase {
    id: string;
    companyStockPricingTypeId?: string;
    quantity: number;
    selectedSerialNumber?: string;
    unitPrice: number;
    discount: number;
    reason: string;
    lineTotal: number;
    comment?: string;
    lineComment?: string;
}

export type VoidSaleCartItem = VoidSaleCartItemBase & StockDetails;

export type VoidSaleInvoiceCartItem = (VoidSaleCartItemBase & { CompanyStockDetail: StockDetails })[];

export interface VoidSaleInvoiceType {
    voidSales: VoidSaleCreateSchema & DiscountType;
    cartItems: VoidSaleInvoiceCartItem;
    debtor: CompanyCreditor | null;
    invoiceDate: string;
}

export interface GetVoidSaleResponse {
    success: boolean;
    message: string;
    data: { count: number; rows: VoidSalesDetails[] };
}

export async function getVoidSales(props: FilterProps): Promise<GetVoidSaleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.voidSales.list.url,
            method: apiUrls.voidSales.list.method,
            data: props,
        })
    ).data;
}

export const useGetVoidSales = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.voidSales), props],
        queryFn: async () => await getVoidSales(props),
    });
};

// Account Sale Get By Id
export interface GetVoidSaleByIdResponse {
    success: boolean;
    data: VoidSalesDetails;
}

export async function getVoidSaleById(id: string): Promise<GetVoidSaleByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.voidSales.get.url,
            method: apiUrls.voidSales.get.method,
            data: { id },
        })
    ).data;
}

export const useGetVoidSaleById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.voidSales), id],
        queryFn: async () => await getVoidSaleById(id),
    });
};

// Void Sale Create

export const voidSaleCustomerSchema = z.object({
    orderNumber: z.string().min(1, 'Order number is required'),
    name: z.string().min(1, 'Name is required'),
    address1: z.string().min(1, 'Address 1 is required'),
    address2: z.string().optional(),
    address3: z.string().optional(),
    telNumber: z.string().min(1, 'Telephone number is required'),
    vatNumber: z.string().optional(),
    email: z.email('Invalid email').optional(),
});

export type VoidSaleCustomerSchema = z.infer<typeof voidSaleCustomerSchema>;

export const cartItemSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Product is required'),
    description: z.string().optional(),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    unitPrice: z.number().nonnegative(),
    discount: z.number().nonnegative(),
    lineTotal: z.number().nonnegative(),
});

export const VoidSalesBaseSchema = z.object({
    companyDebtorId: z.string().optional(),
    items: z.array(cartItemSchema),
    reason: z.string().optional(),
    customer: voidSaleCustomerSchema.optional(),
});

export const voidSalesCreateSchema = VoidSalesBaseSchema.extend({
    timezone: z.string(),
}).refine((data) => validTimezones.includes(data.timezone), {
    path: ['timezone'],
    message: 'Invalid timezone',
});

export type VoidSaleCreateSchema = z.infer<typeof voidSalesCreateSchema>;

export type MutateVoidSaleResponse = {
    success: boolean;
    message: string;
    data: VoidSalesDetails;
};

export async function createVoidSales(data: VoidSaleCreateSchema): Promise<MutateVoidSaleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.voidSales.create.url,
            method: apiUrls.voidSales.create.method,
            data,
        })
    ).data;
}

export const useCreateVoidSales = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createVoidSales,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.voidSales)] });
        },
    });
};
