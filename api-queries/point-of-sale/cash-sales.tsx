import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosDownloadCSV, axiosInstance, axiosNetworkInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey, getIDBKey, getMutateIDBKey } from '@/utils/helpers';
import { getDBData, setDBData } from '@/offline/db';
import { StockDetails } from '../company/stock-details';
import type { PackageScan } from '../company-stock-barcodes';
import { TenderDetails } from './tenders';
import { CompanyCreditor } from '@/types';
import { SalesRepresentativeDetails } from '../sales-representatives';
import { addToDBArray } from '@/offline/db';
import { useAuthUser } from '@/stores/auth-user.store';
import { withoutLoyaltyRedemption, type LoyaltySaleSummary } from '@/api-queries/loyalty';
import { CartItemPricingType } from '.';
import { promotionSelectionSchema } from '@/api-queries/promotions';

const validTimezones = moment.tz.names();

// --------------------------------------- CASH SALES ---------------------------------------

// Cash Sales Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    isCsv?: boolean;
    csvLabel?: string;
    companyDebtorId?: string;
    filters?: {
        status: string | undefined;
    };
};

export interface DiscountType {
    Voucher: TenderDetails;
    Coupon: TenderDetails;
}

export type CashSalePromotionEvaluationSnapshot = {
    lines?: Array<{
        lineKey?: string;
        companyStockDetailId?: string;
        quantity?: number | null;
        freeQuantity?: number | null;
        isFree?: boolean | null;
        [key: string]: unknown;
    }> | null;
    subtotal?: number | string | null;
    totalDiscount?: number | string | null;
    appliedRules?: Array<{ type?: string; [key: string]: unknown }> | null;
    [key: string]: unknown;
};

export interface CashSalesDetails extends CashSaleCreateSchema, DiscountType {
    id: string;
    timezone: string;
    createdAt: string;
    updatedAt?: string;
    PosCashSaleOrderItems: CashSaleInvoiceCartItem;
    PosDebtor?: CompanyCreditor;
    PosTenderType: TenderDetails;
    representativeId?: string;
    SalesRepresentative?: SalesRepresentativeDetails;
    notSynced?: boolean;
    invoiceDate: string;
    status: string;
    /** Evaluation stored with the sale, used by the list for display-only values. */
    promotionEvaluationSnapshot?: CashSalePromotionEvaluationSnapshot | null;
    /** Present when the sale posted loyalty points for the selected holder. */
    loyaltySummary?: LoyaltySaleSummary;
    /**
     * Net amount the customer actually paid, after every sale-level discount
     * (promotion, coupon/voucher, loyalty redemption). Returned by the backend.
     */
    finalPayableAmount?: number;
    /**
     * Portion of the sale still eligible for refund — the net paid value minus any
     * amount already refunded. Preferred over the gross `totalPrice` when computing a
     * cash refund so a loyalty redemption is never refunded as cash. Backend-provided.
     */
    refundEligibleAmount?: number;
}

// Invoice

export interface CashSaleCartItemBase {
    companyStockPricingId: string;
    availableStock?: number;
    quantity: number;
    selectedSerialNumber?: string;
    unitPrice: number;
    discount: number;
    // Manual discount entered after any automatic/promotion discount. Exactly one of
    // manualDiscountAmount / discountPercentage is the active input; the other is 0.
    manualDiscountAmount?: number;
    discountPercentage?: number;
    manualDiscountType?: 'AMOUNT' | 'PERCENT';
    // Gross line amount before promotion/manual discount (evaluate's `lineSubtotal`).
    lineSubtotal?: number;
    // Main payable line total returned by evaluate (already net of discounts).
    lineTotal: number;
    comment?: string;
    promotionalPrice?: number;
    freeQuantity?: number;
    isFree?: boolean;
    lineComment?: string;
    selectedPricing: CartItemPricingType;
    taxName?: string;
    taxPercent?: number;
    companyTaxRateId?: string | null;
    taxRateId?: string;
    stockDispositionId?: string;
    stockDispositionVersion?: number;
    dispositionType?: string;
    originalUnitPrice?: number;
    dispositionDiscountAmount?: number;
    // Display-only details for the NST badge; never submitted with the sale.
    dispositionBatchNumber?: string;
    dispositionExpiryDate?: string;
    dispositionRemainingQuantity?: number;
    dispositionReason?: string;
    // Rule's allowPromotionStacking echoed onto the line so the promotion guard re-evaluates
    // when lines are added or removed instead of caching a sticky refusal.
    dispositionAllowPromotionStacking?: boolean;

    // Pricing matrix override flags (mirrors account sale cart items)
    isDiscountOverride?: boolean;
    discountOverride?: boolean;
    isPriceOverride?: boolean;
    priceOverride?: boolean;

    // Backlog 3013: the exact package barcode scan this line was built from. It is
    // posted unchanged so the backend can re-validate the conversion.
    packageScan?: PackageScan;

    // Client-only line identity. Different package barcodes for the same product stay
    // on separate cart lines so each scan keeps its complete metadata.
    lineKey?: string;
}

export type CashSaleCartItem = CashSaleCartItemBase & StockDetails;

export type CashSaleInvoiceCartItem = (CashSaleCartItemBase & { CompanyStockDetail: StockDetails })[];

// Total Products on the cash-sales list is the number of product lines the sale stored in
// `PosCashSaleOrderItems` — i.e. the array length, not the summed paid/free units.
export const getCashSaleTotalQuantity = (sale?: {
    PosCashSaleOrderItems?: unknown[] | null;
} | null): number => sale?.PosCashSaleOrderItems?.length ?? 0;

export interface AppliedDiscountType {
    id: string;
    type: string;
    value: number;
    description: string;
}

export interface CashSaleInvoiceType {
    // The BE returns the created sale (CashSalesDetails) for the post-sale slip, which
    // carries loyaltySummary in addition to the create fields. Offline slips pass the
    // create payload, so the summary stays optional.
    cashSales: CashSaleCreateSchema & { loyaltySummary?: LoyaltySaleSummary };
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

export async function getCashSales(props: FilterProps): Promise<GetCashSaleResponse | void> {
    if (props?.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'cashSales', label: props?.csvLabel });
    } else {
        return (
            await axiosInstance({
                url: apiUrls.cashSales.list.url,
                method: apiUrls.cashSales.list.method,
                data: props,
            })
        ).data;
    }
}

export const useGetCashSales = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.cashSales), props],
        queryFn: async () => await getCashSales(props),
    });
};

// Store Departments Offline Listing

export async function getCashSalesOffline(online: boolean): Promise<GetCashSaleResponse> {
    if (online) {
        const response = await axiosNetworkInstance({
            url: apiUrls.cashSales.list.url,
            method: apiUrls.cashSales.list.method,
        });
        await setDBData(getIDBKey(apiUrls.cashSales), response.data);
        return response.data;
    } else {
        const cached = await getDBData<GetCashSaleResponse>(getIDBKey(apiUrls.cashSales));

        if (!cached) {
            throw new Error('No cached data available');
        }
        return cached;
    }
}

export const useGetCashSalesOffline = (online: boolean) => {
    return useQuery({
        queryKey: [getIDBKey(apiUrls.cashSales), online],
        queryFn: async () => await getCashSalesOffline(online),
    });
};

// Cash Sale Get By Id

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
});

export type CashSaleCustomerSchema = z.infer<typeof cashSaleCustomerSchema>;

export const cartItemSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Product is required'),
    // The client-generated identity used in /promotions/evaluate. Echoed on checkout so the
    // backend can match each posted line to its evaluated result.
    lineKey: z.string().optional(),
    companyStockPricingId: z.string().min(1, 'Invalid or no pricing found'),
    companyTaxRateId: z.string().nullable().optional(),
    description: z.string().optional(),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    freeQuantity: z.number().optional(),
    unitPrice: z.number().nonnegative(),
    promotionalPrice: z.number().nonnegative().optional(),
    isFree: z.boolean().optional(),
    // Backend-calculated promotions are never sent by the FE. Kept optional only so offline
    // / legacy callers that still carry the value keep type-checking; new flows omit it.
    discount: z.number().nonnegative().optional(),
    // Manual discount is sent separately from promotion/automatic savings so the backend
    // can apply it after the promotion result. Always send 0 for the unused mode.
    manualDiscountAmount: z.number().nonnegative().optional(),
    discountPercentage: z.number().min(0).max(100).optional(),
    lineTotal: z.number().nonnegative(),
    stockDispositionId: z.string().optional(),
    stockDispositionVersion: z.number().optional(),
    // Scan metadata is carried through create / mt-create / update unchanged.
    packageScan: z
        .object({
            barcode: z.string().min(1, 'Barcode is required'),
            scannedPackageQuantity: z.number().positive('Scanned package quantity must be positive'),
        })
        .optional(),
});

// Confirmation object the create / update endpoint receives so the backend can verify the
// client's promotion / volume-discount result. Built by `buildClientPromotion`. Extra
// engine fields are preserved because the payload is forwarded verbatim.
export const clientPromotionSchema = z
    .object({
        appliedRuleKeys: z.array(z.string()).optional(),
        appliedRules: z.array(z.unknown()).optional(),
        subtotal: z.number().optional(),
        totalDiscount: z.number().optional(),
        total: z.number().optional(),
        totalAfterDiscounts: z.number().optional(),
        basketTotal: z.number().optional(),
    })
    .passthrough();

export const cashSalesBaseSchema = z.object({
    // Totals
    companyDebtorId: z.string().optional(),
    // POS (B2C) customer the sale is attached to. Never part of the company scope headers.
    customerId: z.string().optional(),
    representativeId: z.string().optional(),
    suspendedSaleId: z.string().optional(),
    totalPrice: z.number(),
    // Additional invoice/document discount (header-level). Item manual discounts travel on
    // each line item and must not be copied or summed into this field.
    discountAmount: z.number().min(0).optional(),
    manualDiscount: z.number().optional(),
    approvedById: z.string().optional(),

    // Pricing matrix discount / price override (mirrors account sales)
    reason: z.string().optional(),
    securityRequestReference: z.string().optional(),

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
    loyaltyCardNumber: z.string().optional(),
    loyaltyDiscountAmount: z.number().optional(),
    // Whole points the cashier chose to redeem. The backend recalculates the value.
    redeemPoints: z.number().int().nonnegative().optional(),

    promotionId: z.string().optional(),
    promotionName: z.string().optional(),
    promotionDiscountAmount: z.number().optional(),
    // Applied rule keys + confirmation totals the server just returned. Sent on create /
    // update so the backend can validate stacking and detect a stale promotion (409).
    clientPromotion: clientPromotionSchema.optional(),
    // The exact selection sent to the evaluate endpoint, echoed back so the backend can
    // confirm the client priced the basket with the same rule set.
    promotionSelection: promotionSelectionSchema.optional(),

    // Selling location. Must be the same companyWarehouseId sent to /promotions/evaluate.
    companyWarehouseId: z.string().optional().nullable(),
    // Same location again for the sale document (null = Company/DC).
    warehouseId: z.string().optional().nullable(),

    // Cart Items
    items: z.array(cartItemSchema),

    // Customer
    customer: cashSaleCustomerSchema.optional(),
});

export const cashSalesCreateSchema = cashSalesBaseSchema
    .extend({
        timezone: z.string(),
        // Set when the cashier explicitly chose to sell below available stock. The
        // backend still validates it against ALLOW_CASH_SALE_NEGATIVE_STOCK and may
        // reject with the stock-block message when the company setting is off.
        negativeStockOverride: z.boolean().optional(),
        // Mandatory only when the POS_NEGATIVE_STOCK_OVERRIDE security action is
        // configured with requireReason: true.
        reason: z.string().optional(),
        // One entry per action the security policy required. The 428 tells us which
        // action code applies, and the granted token is resent under that same key.
        //   POS_DISCOUNT_OVERRIDE    pricing matrix flagged a discount / price override
        //   POS_NEGATIVE_STOCK_OVERRIDE  the sale would drive stock negative
        approvalTokens: z.record(z.string(), z.string()).optional(),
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

export async function mtCreateCashSales(data: CashSaleCreateSchema): Promise<MutateCashSaleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashSales.mtCreate.url,
            method: apiUrls.cashSales.mtCreate.method,
            data,
        })
    ).data;
}

export async function updateCashSales(
    data: CashSaleCreateSchema & { posCashSaleOrderId: string },
): Promise<MutateCashSaleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashSales.update.url,
            method: apiUrls.cashSales.update.method,
            data,
        })
    ).data;
}

export const useCreateCashSales = (isOnline: boolean) => {
    const queryClient = useQueryClient();
    const authData = useAuthUser.getState();
    const companyId = authData?.company?.id;
    const userId = authData?.user?.id;

    return useMutation({
        mutationFn: async (data: CashSaleCreateSchema) => {
            if (isOnline) {
                return await createCashSales(data);
            } else {
                const offlineData = {
                    companyId,
                    userId,
                    // Redemption is server-only; never queue a redemption value.
                    ...withoutLoyaltyRedemption(data),
                    createdAt: new Date().toISOString(),
                };
                await addToDBArray(getMutateIDBKey(apiUrls.cashSales), offlineData);
                return {
                    success: true,
                    data: data as CashSalesDetails,
                };
            }
        },
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashSales)] });
            queryClient.invalidateQueries({ queryKey: [getIDBKey(apiUrls.cashSales)] });
            // Balances come back from the backend after a sale, so both the live and
            // offline stock lists are refreshed instead of showing a stale on-hand.
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stocks)] });
            queryClient.invalidateQueries({ queryKey: [getIDBKey(apiUrls.stocks)] });
            // Loyalty balances/history are backend-derived; refresh them after a sale.
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty)] });
            if (variables.suspendedSaleId) {
                queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.suspendedSales)] });
            }
        },
        networkMode: 'always',
    });
};

// Sync Offline Cash Sales

export type MutateCashSalesSyncResponse = {
    success: boolean;
    data: null;
};

export interface CreatedCashSalesSyncSchema {
    syncData: CashSaleCreateSchema[];
}

export async function syncCreatedCashSales(data: CreatedCashSalesSyncSchema): Promise<MutateCashSalesSyncResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashSales.syncCreated.url,
            method: apiUrls.cashSales.syncCreated.method,
            data,
        })
    ).data;
}

export const useSyncCreatedCashSales = () => {
    return useMutation({
        mutationFn: syncCreatedCashSales,
    });
};
