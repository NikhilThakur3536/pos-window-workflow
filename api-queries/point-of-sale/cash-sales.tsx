import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { StockDetails } from '../company/stock-details';
import { TenderDetails } from './tenders';
import { CompanyCreditor } from '@/types';
import { SalesRepresentativeDetails } from '../sales-representatives';

const validTimezones = moment.tz.names();

// --------------------------------------- CASH SALES ---------------------------------------

// Cash Sales Listing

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

export interface CashSalesDetails extends CashSaleCreateSchema, DiscountType {
    id: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    PosCashSaleOrderItems: CashSaleInvoiceCartItem;
    PosDebtor: CompanyCreditor;
    PosTenderType: TenderDetails;
    representativeId: string;
    representative: SalesRepresentativeDetails;
}

// Invoice

export interface CashSaleCartItemBase {
    id: string;
    companyStockPricingTypeId?: string;
    quantity: number;
    selectedSerialNumber?: string;
    unitPrice: number;
    discount: number;
    lineTotal: number;
    comment?: string;
    lineComment?: string;
}

export type CashSaleCartItem = CashSaleCartItemBase & StockDetails;

export type CashSaleInvoiceCartItem = (CashSaleCartItemBase & { CompanyStockDetail: StockDetails })[];

export interface AppliedDiscountType {
    id: string;
    type: string;
    value: number;
    description: string;
}

export interface CashSaleInvoiceType {
    cashSales: CashSaleCreateSchema & DiscountType;
    cartItems: CashSaleInvoiceCartItem;
    paymentMethod: TenderDetails;
    appliedDiscount: AppliedDiscountType;
    debtor: CompanyCreditor | null;
    invoiceDate: string;
}

export interface GetCashSaleResponse {
    success: boolean;
    message: string;
    data: { count: number; rows: CashSalesDetails[] };
}

export async function getCashSales(props: FilterProps): Promise<GetCashSaleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashSales.list.url,
            method: apiUrls.cashSales.list.method,
            data: props,
        })
    ).data;
}

export const useGetCashSales = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.cashSales), props],
        queryFn: async () => await getCashSales(props),
    });
};

// Account Sale Get By Id
export interface GetCashSaleByIdResponse {
    success: boolean;
    data: CashSalesDetails;
}

export async function getCashSaleById(id: string): Promise<GetCashSaleByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashSales.get.url,
            method: apiUrls.cashSales.get.method,
            data: { id },
        })
    ).data;
}

export const useGetCashSaleById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.cashSales), id],
        queryFn: async () => await getCashSaleById(id),
    });
};

// Cash Sale Create

export const cashSaleCustomerSchema = z.object({
    orderNumber: z.string().min(1, 'Order number is required'),
    name: z.string().min(1, 'Name is required'),
    address1: z.string().min(1, 'Address 1 is required'),
    address2: z.string().optional(),
    address3: z.string().optional(),
    telNumber: z.string().min(1, 'Telephone number is required'),
    vatNumber: z.string().optional(),
    email: z.email('Invalid email').optional(),
    representativeId: z.string().optional(),
});

export type CashSaleCustomerSchema = z.infer<typeof cashSaleCustomerSchema>;

export const cartItemSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Product is required'),
    description: z.string().optional(),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    unitPrice: z.number().nonnegative(),
    discount: z.number().nonnegative(),
    lineTotal: z.number().nonnegative(),
});

export const cashSalesBaseSchema = z.object({
    // Totals
    companyDebtorId: z.string().optional(),
    representativeId: z.string().optional(),
    suspendedSaleId: z.string().optional(),
    totalPrice: z.number(),
    manualDiscount: z.number().optional(),

    // Payment Methods
    tenderTypeId: z.string(),
    tenderType: z.string(),
    tenderValue: z.number(),
    // For Cash
    changeDue: z.number().optional(),
    // For Card
    cardNumber: z.string().length(16, 'Card number must be exactly 16 digits').optional(),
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

    // Customer
    customer: cashSaleCustomerSchema.optional(),
});

export const cashSalesCreateSchema = cashSalesBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type CashSaleCreateSchema = z.infer<typeof cashSalesCreateSchema>;

export type MutateCashSaleResponse = {
    success: boolean;
    message: string;
    data: CashSalesDetails;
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
