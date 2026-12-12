import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosDownloadCSV, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { PromotionTypesDetails } from './types';
import { StockDetails } from '../company/stock-details';
import { PromotionGroupsDetails } from './groups';

const validTimezones = moment.tz.names();

// --------------------------------------- PROMOTIONS ---------------------------------------

// Promotions Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    isCsv?: boolean;
    csvLabel?: string;
    companyDebtorId?: string;
};

export const PROGRESSIVE_LEVELS = ['NONE', 'APPLY_TO_ALL', 'APPLY_INCREMENTAL'];

export const REOCCURENCE_TYPES = ['STAGGERED', 'ONCE_OFF'];

export const discountValuesSchema = z.object({
    quantity: z.number().optional(),
    discountValue: z.number().optional(),
});

export const discountPercentsSchema = z.object({
    quantity: z.number().optional(),
    discountPercent: z.number().optional(),
});

export const discountSchema = z.union([discountValuesSchema, discountPercentsSchema]);

export const qualifyingItemsSchema = z.object({
    companyStockDetailId: z.string(),
    quantityGiven: z.number().int('Quantity must be an integer').min(0, 'Quantity must be 0 or greater').optional(),
    promotionalPrice: z.number().optional(),
    // Newer offer-type fields (BUY_X_GET_Y_FREE / BUY_X_GET_CHEAPEST_FREE etc.)
    quantity: z.number().optional(),
    selectionOrder: z.number().optional(),
    isExcluded: z.boolean().optional(),
});

export const qualifyingGroupsSchema = z.object({
    companyStockPromotionId: z.string(),
    quantityGiven: z.number().int('Quantity must be an integer').min(0, 'Quantity must be 0 or greater').optional(),
});

export const rewardItemsSchema = z.object({
    companyStockDetailId: z.string(),
    quantity: z.number().int('Quantity must be an integer').min(0, 'Quantity must be 0 or greater'),
    selectionOrder: z.number().optional(),
    isExcluded: z.boolean().optional(),
    // Buy-X-Get-Y reward units are handed over free; the engine reads this flag.
    isFree: z.boolean().optional(),
    companyTaxRateId: z.string().optional().nullable(),
});

export const OFFER_TYPES = [
    'STANDARD',
    'BUY_X_GET_Y_FREE',
    'BUY_X_GET_Y_PERCENT',
    'BUY_X_GET_Y_FIXED',
    'BUY_X_GET_CHEAPEST_FREE',
] as const;

export type OfferType = (typeof OFFER_TYPES)[number];

export const REWARD_SELECTION_RULES = ['CHEAPEST', 'MOST_EXPENSIVE', 'ANY'] as const;

export type RewardSelectionRule = (typeof REWARD_SELECTION_RULES)[number];

export interface PromotionDetails {
    id: string;
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE' | 'EXPIRED' | 'PENDING';
    isActive?: boolean;
    promotionDescription: string;
    promotionBatchCode: string;
    startDate: string;
    endDate: string;
    startTime: string;
    endTime: string;
    cashOnly: boolean;
    loyaltyOnly: boolean;
    qualifyingItemsRule: 'ANY' | 'ALL';
    promotionTypeId: string;
    CompanyStockPromotionType: PromotionTypesDetails;
    openEnded: boolean;
    isEligible: boolean;
    isAutoApplied: boolean;

    // Optional Fields
    quantityToBuy: number;
    freeQuantity: number;
    totalToPay: number;
    priceToPayPerItem: number;
    minimumSpend: number;
    discountPercent: number;
    discountValue: number;
    maximumDiscount?: number;
    progressiveScale: z.infer<typeof discountSchema>[];
    progressiveLevel: (typeof PROGRESSIVE_LEVELS)[number] | undefined;
    reoccurence: (typeof REOCCURENCE_TYPES)[number] | undefined;

    // Offer-type fields (B1G1 / buy-x-get-y family)
    offerType?: string;
    rewardSelectionRule?: string;
    allowStacking?: boolean;

    // Items
    CompanyStockPromotionItems: {
        CompanyStockDetail: StockDetails;
        companyStockDetailId: string;
        quantityGiven: number;
        promotionalPrice: number;
        itemType?: 'QUALIFYING' | 'REWARD';
        isFree?: boolean;
    }[];

    // Groups
    CompanyStockPromotionGroup: {
        group: PromotionGroupsDetails;
        quantityGiven: number;
    }[];
}

export interface GetPromotionResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: PromotionDetails[];
    };
}

export async function getPromotions(props: FilterProps): Promise<GetPromotionResponse | void> {
    if (props?.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'promotions', label: props?.csvLabel });
    } else {
        return (
            await axiosInstance({
                url: apiUrls.promotions.list.url,
                method: apiUrls.promotions.list.method,
                data: props,
            })
        ).data;
    }
}

export const useGetPromotions = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.promotions), props],
        queryFn: async () => await getPromotions(props),
    });
};

// Eligible Promotions

export type EligiblePromotionsFilterProps = {
    search?: string;
    items: {
        companyStockDetailId: string;
        quantity: number;
    }[];
    basketTotal: number;
};

export async function getEligiblePromotions(props: EligiblePromotionsFilterProps): Promise<GetPromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.eligibleList.url,
            method: apiUrls.promotions.eligibleList.method,
            data: props,
        })
    ).data;
}

export const useGetElgiblePromotions = (props: EligiblePromotionsFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.promotions), props],
        queryFn: async () => await getEligiblePromotions(props),
    });
};

// Promotion Get By Id
export interface GetPromotionByIdResponse {
    success: boolean;
    data: PromotionDetails;
}

export async function getPromotionById(id: string): Promise<GetPromotionByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.get.url,
            method: apiUrls.promotions.get.method,
            data: { id },
        })
    ).data;
}

export const useGetPromotionById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.promotions), id],
        queryFn: async () => await getPromotionById(id),
    });
};

// Promotion Create

export const promotionBaseSchema = z.object({
    status: z.enum(['ACTIVE', 'INACTIVE', 'EXPIRED', 'PENDING']),
    isActive: z.boolean().optional(),
    promotionDescription: z.string().min(1, 'Promotion description is required'),
    promotionBatchCode: z.string().min(1, 'Promotion batch code is required'),

    startDate: z.string().optional(),
    endDate: z.string().optional(),
    startTime: z.string().optional(),
    endTime: z.string().optional(),
    openEnded: z.boolean(),

    cashOnly: z.boolean(),
    loyaltyOnly: z.boolean(),

    qualifyingItemsRule: z.enum(['ANY', 'ALL']).optional(),

    promotionTypeId: z.string().min(1, 'Promotion type is required'),

    // Optional Fields
    quantityToBuy: z.number().int('Quantity must be an integer').min(0, 'Quantity must be 0 or greater').optional(),
    freeQuantity: z
        .number()
        .int('Free quantity must be an integer')
        .min(0, 'Free quantity must be 0 or greater')
        .optional(),
    totalToPay: z.number().optional(),
    priceToPayPerItem: z.number().optional(),
    minimumSpend: z.number().optional(),
    discountPercent: z.number().optional(),
    discountValue: z.number().optional(),
    // BIAGDPT: ceiling applied to the percentage discount on the qualifying set.
    maximumDiscount: z.number().optional(),
    progressiveScale: z.array(discountSchema).optional(),
    progressiveLevel: z.enum(PROGRESSIVE_LEVELS).optional(),
    reoccurence: z.enum(REOCCURENCE_TYPES).optional(),

    // Items
    qualifyingItems: z.array(qualifyingItemsSchema).optional(),
    // Items
    qualifyingGroups: z.array(qualifyingGroupsSchema).optional(),

    // Newer offer-type scheme (optional; existing promotionType flow unchanged)
    offerType: z.enum(OFFER_TYPES).optional(),
    rewardSelectionRule: z.enum(REWARD_SELECTION_RULES).optional(),
    allowStacking: z.boolean().optional(),
    companyDebtorIds: z.array(z.string()).optional(),
    companyWarehouseId: z.string().optional(),
    customerIds: z.array(z.string()).optional(),
    rewardItems: z.array(rewardItemsSchema).optional(),
});

export const promotionCreateSchema = promotionBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type PromotionCreateSchema = z.infer<typeof promotionCreateSchema>;

export type MutatePromotionResponse = {
    success: boolean;
};

export async function createPromotion(data: PromotionCreateSchema): Promise<MutatePromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.create.url,
            method: apiUrls.promotions.create.method,
            data: { ...data, isActive: data.isActive ?? data.status === 'ACTIVE' },
        })
    ).data;
}

export const useCreatePromotion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createPromotion,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.promotions)] });
        },
    });
};

// Promotion Update

export const promotionUpdateSchema = promotionBaseSchema.extend({ companyStockPromotionId: z.string() });

export type PromotionUpdateSchema = z.infer<typeof promotionUpdateSchema>;

export async function updatePromotion(data: PromotionUpdateSchema): Promise<MutatePromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.update.url,
            method: apiUrls.promotions.update.method,
            data: { ...data, isActive: data.isActive ?? data.status === 'ACTIVE' },
        })
    ).data;
}

export const useUpdatePromotion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updatePromotion,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.promotions)] });
        },
    });
};

// Promotion Delete

export async function removePromotion(companyStockPromotionId: string): Promise<MutatePromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.delete.url,
            method: apiUrls.promotions.delete.method,
            data: { companyStockPromotionId },
        })
    ).data;
}

export const useRemovePromotion = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removePromotion,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.promotions)] });
        },
    });
};

// Validate Promotion

export type PromotionValidationDetails = {
    items: {
        companyStockDetailId: string;
        quantity: number;
        promotionalPrice?: number;
    }[];
};

export interface AppliedPromotionDetails {
    promotion: PromotionDetails;
    validation?: PromotionValidationDetails;
}

export const cartItemSchema = z.object({
    companyStockDetailId: z.string().min(1, 'Product is required'),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
});

export type PromotionValidationCartItemsSchema = z.infer<typeof cartItemSchema>[];

export const promotionValidationSchema = z.object({
    promotionId: z.string().min(1, 'Promotion is required'),
    items: z.array(cartItemSchema).min(1, 'At least one product must be selected'),
});

export type PromotionValidationSchema = z.infer<typeof promotionValidationSchema>;

export type PromotionValidationResponse = {
    success: boolean;
    data: AppliedPromotionDetails;
};

export async function validatePromotion(data: PromotionValidationSchema): Promise<PromotionValidationResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.validate.url,
            method: apiUrls.promotions.validate.method,
            data,
        })
    ).data;
}

export const useValidatePromotion = () =>
    useMutation({
        mutationFn: validatePromotion,
    });

// Auto Apply Promotion

const autoApplyPromotionSchema = z.object({
    basketTotal: z.number().min(0, 'Invalid basket total'),
    items: z.array(cartItemSchema).min(1, 'At least one product must be selected'),
});

type AutoApplyPromotionSchema = z.infer<typeof autoApplyPromotionSchema>;

export type AutoApplyPromotionResponse = {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: PromotionDetails[];
    };
};

export async function autoApplyPromotion(data: AutoApplyPromotionSchema): Promise<AutoApplyPromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.autoApply.url,
            method: apiUrls.promotions.autoApply.method,
            data,
        })
    ).data;
}

export const useAutoApplyPromotion = () =>
    useMutation({
        mutationFn: autoApplyPromotion,
    });

// Promotion Change Status
//
// Separate from update: flips ACTIVE/INACTIVE (and other transitions) without
// resending the full promotion body.

export const PROMOTION_STATUSES = ['ACTIVE', 'INACTIVE', 'EXPIRED', 'PENDING'] as const;
export type PromotionStatus = (typeof PROMOTION_STATUSES)[number];

export const changePromotionStatusSchema = z.object({
    id: z.string().min(1, 'Promotion id is required'),
    status: z.enum(PROMOTION_STATUSES),
});

export type ChangePromotionStatusInput = z.infer<typeof changePromotionStatusSchema>;

export async function changePromotionStatus(data: ChangePromotionStatusInput): Promise<MutatePromotionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.promotions.changeStatus.url,
            method: apiUrls.promotions.changeStatus.method,
            data,
        })
    ).data;
}

export const useChangePromotionStatus = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: changePromotionStatus,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.promotions)] });
        },
    });
};

// Promotion Evaluate
//
// Server-side calculation of the promotions that apply to a candidate basket. The POS
// payment screen sends every cart line (identified by a client-generated lineKey) and uses
// the returned totals, discounts and free-item offers as the source of truth for what the
// customer pays.

export const PROMOTION_EVALUATE_TRANSACTION_TYPES = ['POS', 'ACCOUNT_SALE'] as const;

export const evaluatePromotionItemSchema = z.object({
    lineKey: z.string().min(1, 'Line key is required'),
    companyStockDetailId: z.string().min(1, 'Product is required'),
    quantity: z.number().min(0, 'Quantity must be 0 or greater'),
    companyStockPricingId: z.string().optional(),
    companyStockPricingTypeId: z.string().optional(),
    stockDispositionId: z.string().optional(),
    stockDispositionVersion: z.number().optional(),
    // Legacy automatic/quantity-wise discount. The manual discount is sent separately.
    discount: z.number().nonnegative().optional(),
    // Manual discount entered by the cashier. The backend applies this after promotions.
    manualDiscountAmount: z.number().nonnegative().optional(),
    discountPercentage: z.number().min(0).max(100).optional(),
    // Free / reward lines the offer already entitles the customer to. A B1G1 offer only
    // prices its free quantity when the free line is part of the evaluated basket, so the
    // client echoes it back with the quantity it was granted under `freeQuantity`.
    isFree: z.boolean().optional(),
    freeQuantity: z.number().min(0).optional(),
});

// The selection the cashier confirmed on the payment screen. The same object is sent to
// both the evaluate endpoint and the create endpoint so the backend prices and validates
// against the same rule set (mode AUTO = server picks, MANUAL = cashier picked).
export const promotionSelectionSchema = z
    .object({
        mode: z.enum(['AUTO', 'MANUAL']).optional(),
        selectedRuleKeys: z.array(z.string()).optional(),
        excludedRuleKeys: z.array(z.string()).optional(),
    })
    .passthrough();

export type PromotionSelection = z.infer<typeof promotionSelectionSchema>;

export const evaluatePromotionSchema = z.object({
    transactionType: z.enum(PROMOTION_EVALUATE_TRANSACTION_TYPES),
    companyDebtorId: z.string().optional(),
    companyWarehouseId: z.string().optional().nullable(),
    // Cash sales identify the loyalty holder by customer id. Account sales identify it by
    // companyDebtorId above. Neither flow needs to send a card number: the backend resolves
    // the holder's active card/membership and validates the redemption server-side.
    customerId: z.string().optional().nullable(),
    loyaltyCardNumber: z.string().optional().nullable(),
    // Whole points the cashier chose to redeem. The backend converts them to a discount and
    // includes the result in `checkoutTotals`, so the client must never derive a value.
    redeemPoints: z.number().int().nonnegative().optional(),
    // Payment / document-level discounts the backend should include in checkoutTotals.
    // Manual line discounts travel on the items instead.
    documentDiscountAmount: z.number().nonnegative().optional(),
    // Account-sale invoice discount. The backend computes documentDiscountAmount from it.
    invoiceDiscountPercentage: z.number().nonnegative().optional(),
    items: z.array(evaluatePromotionItemSchema).min(1, 'At least one product is required'),
    promotionSelection: promotionSelectionSchema.optional(),
});

export type EvaluatePromotionInput = z.infer<typeof evaluatePromotionSchema>;

// A priced cart line echoed back with the lineKey it was sent under, so the client can map
// the server's calculation back onto the matching cart row.
export type EvaluatePromotionLine = {
    lineKey: string;
    companyStockDetailId?: string;
    quantity: number;
    unitPrice: number;
    finalUnitPrice?: number;
    // Gross line amount before any promotion or discount is applied (unitPrice * quantity).
    lineSubtotal: number;
    discountAmount: number;
    // Engine total after promotions but BEFORE the cashier's manual discount. The create
    // payload posts this alongside the manual discount fields, so it must not be replaced by
    // the post-manual display total.
    lineTotal: number;
    // Payable line total after promotions AND the cashier's manual discount. This is the
    // authoritative value for display; prefer it over `lineTotal` when both are present.
    lineTotalAfterDiscounts?: number;
    // Newer engine naming. Promotions are reported separately from the cashier's manual
    // discount. Kept optional alongside the legacy `discountAmount` so older backends still
    // render correctly.
    promotionDiscountAmount?: number;
    manualDiscountAmount?: number;
    // Newer engine naming for the combined line discount and the final discounted price.
    totalDiscountAmount?: number;
    requestedManualDiscountAmount?: number;
    finalUnitPriceAfterDiscounts?: number;
    discountPercentage?: number;
    isFree?: boolean;
    freeQuantity?: number;
    companyStockPricingId?: string;
    companyStockPricingTypeId?: string;
    companyTaxRateId?: string | null;
    itemCode?: string;
    description?: string;
    // Pieces in one pack, for display only. Quantities are already in packs.
    packSize?: number | string | null;
    promotionId?: string | null;
    promotionName?: string | null;
    promotionTypeCode?: string | null;
    quantityDiscountId?: string | null;
    requestedPromotionId?: string | null;
    allocations?: EvaluatePromotionAllocation[];
    promotionalPrice?: number;
    // Tax fields are backend-authored. The FE displays them verbatim after promotion
    // evaluation; it never derives them from unitPrice / category tax rate.
    taxAmount?: number | string | null;
    vatAmount?: number | string | null;
    taxableAmount?: number | string | null;
    tax?: { totalTax?: number | string | null; taxAmount?: number | string | null } | null;
    taxBreakdown?: { taxAmount?: number | string | null; vatAmount?: number | string | null } | null;
};

export type EvaluatePromotionAllocation = {
    lineKey: string;
    companyStockDetailId?: string;
    promotionId?: string;
    promotionName?: string;
    promotionTypeCode?: string;
    // Set when the allocation is a volume (quantity) discount, not a promotion.
    quantityDiscountId?: string | null;
    rewardedQuantity?: number;
    qualifiedByLineKeys?: string[];
    thresholdQuantity?: number;
    evaluatedQuantity?: number;
    progressiveLevel?: string;
    discountAmount?: number;
    baseUnitPrice?: number;
    finalUnitPrice?: number;
};

// A free / reward line the offer entitles the customer to. It may reference a different
// product than the qualifying line (e.g. buy Figaro Oil, get Mahakosh Oil free).
export type EvaluatePromotionRewardItem = {
    companyStockDetailId: string;
    companyStockPricingId?: string;
    companyStockPricingTypeId?: string;
    companyTaxRateId?: string | null;
    itemCode?: string;
    description?: string;
    // Pieces in one pack, for display only. freeQuantity is already in packs.
    packSize?: number | string | null;
    quantity: number;
    freeQuantity: number;
    isFree: boolean;
    unitPrice: number;
    discountAmount: number;
    lineTotal: number;
};

export type EvaluatePromotionFreeItemOffer = {
    promotionId: string;
    ruleKey?: string;
    promotionName: string;
    promotionBatchCode?: string;
    freeQuantityAvailable: number;
    qualifiedByLineKeys: string[];
    rewardItems: EvaluatePromotionRewardItem[];
};

export type EvaluatePromotionApplication = {
    ruleKey?: string;
    ruleType?: string;
    ruleId?: string;
    promotionId?: string;
    promotionName?: string;
    promotionTypeCode?: string;
    priority?: number;
    allowStacking?: boolean;
    multiplier?: number;
    totalDiscount?: number;
    allocations?: EvaluatePromotionAllocation[];
    explanation?: string;
};

// Confirmation object echoed back to the create / update endpoint so the backend records
// exactly which rules the client confirmed and the totals it displayed. The evaluate
// response may already return it (`data.clientPromotion`); when it does not, it is built
// from the applied applications and the returned confirmation totals. `passthrough`-style
// extra fields are preserved because the engine may add fields the client does not model.
export type EvaluatePromotionClientPromotion = {
    appliedRuleKeys?: string[];
    appliedRules?: EvaluatePromotionApplication[];
    subtotal?: number;
    totalDiscount?: number;
    total?: number;
    totalAfterDiscounts?: number;
    basketTotal?: number;
    [key: string]: unknown;
};

// An offer the engine considered for the basket. Candidates back the Promotions panel so
// the cashier can see what was available and pick one explicitly (MANUAL selection).
export type EvaluatePromotionCandidate = {
    ruleKey?: string;
    ruleType?: string;
    ruleId?: string;
    promotionId?: string;
    promotionName?: string;
    promotionTypeCode?: string;
    description?: string;
    applied?: boolean;
    [key: string]: unknown;
};

// Why an offer did not apply. `reasonCode` is the stable machine value (for example
// QTY_OR_REWARD_NOT_MET) used for grouping / translation.
export type EvaluatePromotionIneligible = {
    ruleKey?: string;
    ruleId?: string;
    promotionId?: string;
    promotionName?: string;
    reasonCode?: string;
    reason?: string;
    [key: string]: unknown;
};

// Backend-authoritative checkout summary. Every amount is already calculated together by
// /promotions/evaluate (NST prices, promotions, volume discounts, manual line discounts,
// document discounts and loyalty). The client only displays these values verbatim.
export type EvaluatePromotionCheckoutTotals = {
    subtotal?: number | string | null;
    promotionDiscountAmount?: number | string | null;
    quantityDiscountAmount?: number | string | null;
    manualDiscountAmount?: number | string | null;
    documentDiscountAmount?: number | string | null;
    loyaltyDiscountAmount?: number | string | null;
    discountTotal?: number | string | null;
    taxAmount?: number | string | null;
    vatAmount?: number | string | null;
    total?: number | string | null;
    [key: string]: unknown;
};

export type EvaluatePromotionWarning = {
    code?: string;
    message?: string;
    lineKey?: string;
    lineKeys?: string[];
    unearnedFreeLineKeys?: string[];
};

export type EvaluatePromotionData = {
    lines: EvaluatePromotionLine[];
    applications?: EvaluatePromotionApplication[];
    subtotal: number;
    // Promotion discounts only. Manual line discounts are reported separately and must never
    // be added into this confirmation total.
    totalDiscount: number;
    // Newer engine naming for the promotion + manual discount total. Read through
    // `getEvaluationTotalDiscount` so both shapes render identically.
    totalDiscountAmount?: number;
    // Newer engine naming splits the same total into promotion-only and manual-only parts.
    promotionDiscountAmount?: number;
    manualDiscountAmount?: number;
    total: number;
    totalAfterDiscounts: number;
    lineTotalAfterDiscounts: number;
    candidates?: EvaluatePromotionCandidate[];
    ineligible?: EvaluatePromotionIneligible[];
    appliedRuleKeys?: string[];
    freeItemOffers: EvaluatePromotionFreeItemOffer[];
    // Single source of truth for the basket / payment screens. Prefer every field here over
    // any locally derived subtotal, discount or payable amount.
    checkoutTotals?: EvaluatePromotionCheckoutTotals | null;
    // The payable basket total returned by the engine. It already includes every line-level
    // and promotion / volume discount, so it is the payable base before payment-level
    // discounts (coupons, loyalty redemption) are applied.
    basketTotal?: number;
    // Ready-to-send confirmation object; when present it is forwarded verbatim.
    clientPromotion?: EvaluatePromotionClientPromotion;
    explanation?: string[];
    count?: number;
    rows?: PromotionDetails[];
    skippedLines?: { lineKey: string; reason: string; stockDispositionId?: string }[];
    // Free lines sent by the client that the basket no longer earns.
    warnings?: EvaluatePromotionWarning[];
    unearnedFreeLineKeys?: string[];
    // Backend-authoritative VAT for the evaluated basket. Never calculated on the client.
    taxAmount?: number | string | null;
    vatAmount?: number | string | null;
    totalTax?: number | string | null;
    tax?: { totalTax?: number | string | null; taxAmount?: number | string | null } | null;
    documentTaxHeader?: { totalTax?: number | string | null; taxAmount?: number | string | null } | null;
    invoiceTotals?: { vatAmount?: number | string | null; taxAmount?: number | string | null } | null;
    taxTotals?: { vatAmount?: number | string | null; totalTax?: number | string | null } | null;
    totals?: { vatAmount?: number | string | null; taxAmount?: number | string | null } | null;
};

export type EvaluatePromotionResponse = {
    success: boolean;
    message: string;
    data: EvaluatePromotionData;
};

// ---------------------------------------------------------------------------
// Display accessors
//
// The evaluate response has evolved its field names. These helpers are the single place
// that resolves new names against the legacy ones, so the cart, the payment screen and
// checkout all read the exact same number instead of each deriving it differently. Never
// recompute an amount from unitPrice/quantity on the client — these only pick a field.
// ---------------------------------------------------------------------------

const asNumber = (value: unknown): number | undefined =>
    typeof value === 'number' && Number.isFinite(value) ? value : undefined;

// Tax amounts may be returned as numbers or numeric strings. Only pick a value from the
// response — never calculate one from the basket on the client.
const asNumericAmount = (value: unknown): number | undefined => {
    const numeric = asNumber(value);
    if (numeric !== undefined) return numeric;
    if (typeof value === 'string' && value.trim()) {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : undefined;
    }
    return undefined;
};

const asTaxNumber = (value: unknown): number | undefined => {
    const numeric = asNumericAmount(value);
    if (numeric !== undefined) return numeric;
    if (!value || typeof value !== 'object') return undefined;
    const wrapper = value as Record<string, unknown>;
    return (
        asNumericAmount(wrapper.totalTax) ??
        asNumericAmount(wrapper.taxAmount) ??
        asNumericAmount(wrapper.vatAmount) ??
        asNumericAmount(wrapper.amount) ??
        asNumericAmount(wrapper.value) ??
        undefined
    );
};

/** Line VAT returned by /promotions/evaluate. Undefined means the API did not supply it. */
export const getLineTaxAmount = (line: EvaluatePromotionLine): number | undefined =>
    asTaxNumber(line.taxAmount) ??
    asTaxNumber(line.vatAmount) ??
    asTaxNumber(line.tax?.totalTax) ??
    asTaxNumber(line.tax?.taxAmount) ??
    asTaxNumber(line.taxBreakdown?.taxAmount) ??
    asTaxNumber(line.taxBreakdown?.vatAmount) ??
    undefined;

/** Header VAT returned by /promotions/evaluate. Undefined means the API did not supply it. */
export const getEvaluationTaxTotal = (evaluation: EvaluatePromotionData): number | undefined =>
    asTaxNumber(evaluation.taxAmount) ??
    asTaxNumber(evaluation.vatAmount) ??
    asTaxNumber(evaluation.totalTax) ??
    asTaxNumber(evaluation.tax?.totalTax) ??
    asTaxNumber(evaluation.tax?.taxAmount) ??
    asTaxNumber(evaluation.documentTaxHeader?.totalTax) ??
    asTaxNumber(evaluation.documentTaxHeader?.taxAmount) ??
    asTaxNumber(evaluation.invoiceTotals?.vatAmount) ??
    asTaxNumber(evaluation.invoiceTotals?.taxAmount) ??
    asTaxNumber(evaluation.taxTotals?.vatAmount) ??
    asTaxNumber(evaluation.taxTotals?.totalTax) ??
    asTaxNumber(evaluation.totals?.vatAmount) ??
    asTaxNumber(evaluation.totals?.taxAmount) ??
    undefined;

/**
 * The backend checkout summary, when the response carries one. Callers must display these
 * values directly: no line subtotal, discount or loyalty amount may be recomputed on top of
 * them. Returns undefined for older backends / offline baskets so callers can keep their
 * existing local fallback.
 */
export const getCheckoutTotals = (
    evaluation: EvaluatePromotionData | null | undefined,
): EvaluatePromotionCheckoutTotals | undefined => {
    const totals = evaluation?.checkoutTotals;
    return totals && typeof totals === 'object' ? totals : undefined;
};

const getCheckoutAmount = (
    evaluation: EvaluatePromotionData | null | undefined,
    field: keyof EvaluatePromotionCheckoutTotals,
): number | undefined => asNumericAmount(getCheckoutTotals(evaluation)?.[field]);

export const getCheckoutSubtotal = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'subtotal');

export const getCheckoutPromotionDiscount = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'promotionDiscountAmount');

export const getCheckoutQuantityDiscount = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'quantityDiscountAmount');

export const getCheckoutManualDiscount = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'manualDiscountAmount');

export const getCheckoutDocumentDiscount = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'documentDiscountAmount');

export const getCheckoutLoyaltyDiscount = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'loyaltyDiscountAmount');

export const getCheckoutPayableTotal = (evaluation: EvaluatePromotionData | null | undefined) =>
    getCheckoutAmount(evaluation, 'total');

// Displayed/echoed price is the line's listed `unitPrice`. `finalUnitPrice` is only a
// fallback for older response shapes that did not carry `unitPrice`.
export const getLineUnitPrice = (line: EvaluatePromotionLine) =>
    asNumber(line.unitPrice) ?? asNumber(line.finalUnitPrice) ?? 0;

export const getLineSubtotal = (line: EvaluatePromotionLine) =>
    asNumber(line.lineSubtotal) ?? getLineUnitPrice(line) * (asNumber(line.quantity) ?? 0);

// Discounted unit price after the engine has applied promotions / volume discounts.
export const getLineFinalUnitPrice = (line: EvaluatePromotionLine) =>
    asNumber(line.finalUnitPriceAfterDiscounts) ?? asNumber(line.finalUnitPrice) ?? getLineUnitPrice(line);

// Combined line discount (promotion + manual). Display uses this only for the struck-through
// gross amount; it must never be posted as an extra discount because the lineTotal already
// reflects it.
export const getLineTotalDiscount = (line: EvaluatePromotionLine) =>
    asNumber(line.totalDiscountAmount) ?? asNumber(line.discountAmount) ?? 0;

// `discountAmount` is the COMBINED line discount on responses that do not carry the newer
// split fields. Never treat it as promotion-only: subtract the manual part so a cashier's
// manual discount is not displayed or posted as an automatic promotion discount.
export const getLineManualDiscount = (line: EvaluatePromotionLine) => asNumber(line.manualDiscountAmount) ?? 0;

export const getLinePromotionDiscount = (line: EvaluatePromotionLine) => {
    const promotion = asNumber(line.promotionDiscountAmount);
    // Some responses report a volume/quantity discount through `quantityDiscountId` while
    // leaving `promotionDiscountAmount` at 0. In that case the engine's combined
    // `discountAmount` minus the manual part is still an engine value, not a client estimate.
    if (promotion !== undefined && (promotion > 0 || !line.quantityDiscountId)) return promotion;
    return Math.max(0, (asNumber(line.discountAmount) ?? 0) - getLineManualDiscount(line));
};

// `lineTotal` is the engine's total after promotions but before the cashier's manual
// discount. It is the value the create payload posts beside `manualDiscountAmount`, so never
// derive it from the post-manual display total.
export const getLineTotalBeforeManualDiscount = (line: EvaluatePromotionLine) => {
    const beforeManual = asNumber(line.lineTotal);
    if (beforeManual !== undefined) return beforeManual;
    // Older shapes that only carry the post-manual total do not need reconstruction: they
    // also predate the split manual field, so the echoed manual amount is already included.
    return asNumber(line.lineTotalAfterDiscounts) ?? 0;
};

// Display total. `lineTotalAfterDiscounts` includes the cashier's manual discount and wins
// when present; `lineTotal` is only the fallback for older response shapes.
export const getLineTotalAfterDiscounts = (line: EvaluatePromotionLine) =>
    asNumber(line.lineTotalAfterDiscounts) ?? asNumber(line.lineTotal) ?? 0;

export const getEvaluationSubtotal = (evaluation: EvaluatePromotionData) =>
    asNumber(evaluation.subtotal) ?? (evaluation.lines ?? []).reduce((sum, line) => sum + getLineSubtotal(line), 0);

export const getEvaluationTotalDiscount = (evaluation: EvaluatePromotionData) =>
    asNumber(evaluation.totalDiscountAmount) ?? asNumber(evaluation.totalDiscount) ?? 0;

// Promotion-only discount. The total above also contains line-level manual discounts, which
// must stay out of the promotion name/badge and out of the create payload's
// `promotionDiscountAmount` — otherwise the backend subtracts the manual discount twice.
export const getEvaluationPromotionDiscount = (evaluation: EvaluatePromotionData) => {
    // The engine's confirmation object is the most direct promotion-only value: `totalDiscount`
    // there excludes cashier manual discounts. Never substitute `totalDiscountAmount`, which
    // is the combined promotion + manual amount.
    const confirmed = asNumber(evaluation.clientPromotion?.totalDiscount);
    if (confirmed !== undefined) return confirmed;
    const lineTotal = (evaluation.lines ?? []).reduce((sum, line) => sum + getLinePromotionDiscount(line), 0);
    const topLevel = asNumber(evaluation.promotionDiscountAmount);
    if (topLevel !== undefined && (topLevel > 0 || lineTotal === 0)) return topLevel;
    return lineTotal;
};

// Manual line discounts are already echoed on the items, but the evaluate response also
// reports them so the UI can show exactly what the server priced.
export const getEvaluationManualDiscount = (evaluation: EvaluatePromotionData) => {
    const topLevel = asNumber(evaluation.manualDiscountAmount);
    if (topLevel !== undefined) return topLevel;
    return (evaluation.lines ?? []).reduce((sum, line) => sum + getLineManualDiscount(line), 0);
};

// SALE TOTAL / Amount to Pay. `totalAfterDiscounts` is the explicit post-manual payable
// amount; `basketTotal` is the equivalent legacy/alias field some responses also carry.
// Prefer the explicit field over `basketTotal` so a cashier's manual line discount is never
// dropped just because both fields are present. Fall back to `total` only for older shapes.
export const getEvaluationSaleTotal = (evaluation: EvaluatePromotionData) =>
    asNumber(evaluation.totalAfterDiscounts) ??
    asNumber((evaluation as { basketTotal?: number }).basketTotal) ??
    asNumber(evaluation.total) ??
    (evaluation.lines ?? []).reduce((sum, line) => sum + getLineTotalAfterDiscounts(line), 0);

export const getDefaultEvaluateLineKey = (item: { lineKey?: string }, index: number) =>
    item.lineKey || `line-${index + 1}`;

// A discounted-stock line is priced by its allocation, which may differ from the price
// evaluate echoes. This reconciles the backend total with the cart's allocation price. It
// is 0 whenever the backend already priced the allocation correctly.
export function getStockDispositionTotalCorrection<
    T extends { lineKey?: string; stockDispositionId?: string; lineTotal?: number },
>(
    evaluation: EvaluatePromotionData | null | undefined,
    items: readonly T[],
    getLineKey: (item: T, index: number) => string = getDefaultEvaluateLineKey,
): number {
    if (!evaluation?.lines?.length) return 0;
    const evaluatedLines = new Map(evaluation.lines.map((line) => [line.lineKey, line]));
    return items.reduce((sum, item, index) => {
        if (!item.stockDispositionId) return sum;
        const line = evaluatedLines.get(getLineKey(item, index));
        if (!line || asNumber(line.lineTotal) === undefined) return sum;
        return sum + ((item.lineTotal ?? 0) - getLineTotalBeforeManualDiscount(line));
    }, 0);
}

// The evaluate engine owns the rule key. The only accepted forms are `PROMOTION:<uuid>`
// and `QUANTITY_DISCOUNT:<uuid>`; deriving one from `promotionTypeCode` (B1G1, SP, ...)
// produces keys the backend rejects with a 400.
const VALID_RULE_KEY_PREFIXES = ['PROMOTION:', 'QUANTITY_DISCOUNT:'] as const;

export function isValidPromotionRuleKey(key: unknown): key is string {
    if (typeof key !== 'string') return false;
    return VALID_RULE_KEY_PREFIXES.some((prefix) => key.startsWith(prefix) && key.length > prefix.length);
}

type PromotionRuleKeySource = {
    ruleKey?: string;
    ruleType?: string;
    promotionTypeCode?: string;
    ruleId?: string;
    promotionId?: string;
    id?: string;
};

// Returns the engine's key verbatim, or undefined. Never builds a key from a promotion
// type code or a bare id.
export function getPromotionRuleKey(source: PromotionRuleKeySource): string | undefined {
    return isValidPromotionRuleKey(source.ruleKey) ? source.ruleKey : undefined;
}

// Finds the engine-supplied rule key for a promotion in any section of the evaluate
// response. Used when a cashier (or auto-apply) selects an offer so the follow-up
// evaluate request sends `candidate.ruleKey`, not a locally derived value.
export function getEvaluatedRuleKeyForPromotion(
    evaluation: EvaluatePromotionData | null | undefined,
    promotionId: string | undefined,
): string | undefined {
    if (!evaluation || !promotionId) return undefined;

    const sources: Array<{ promotionId?: string; ruleKey?: string }> = [
        ...(evaluation.candidates ?? []),
        ...(evaluation.applications ?? []),
        ...(evaluation.ineligible ?? []),
        ...(evaluation.freeItemOffers ?? []),
    ];
    for (const source of sources) {
        if (source.promotionId === promotionId && isValidPromotionRuleKey(source.ruleKey)) return source.ruleKey;
    }

    const appliedKeys = (evaluation.appliedRuleKeys ?? []).filter(isValidPromotionRuleKey);
    return appliedKeys.length === 1 && appliedKeys[0].endsWith(`:${promotionId}`) ? appliedKeys[0] : undefined;
}

// Builds the confirmation object sent on create / update. The engine's own object is copied
// verbatim — its `totalDiscount` is promotion-only and must never be overwritten with the
// combined `totalDiscountAmount`. Only when the engine omits the object are the applied rule
// keys and promotion-only totals assembled from the evaluation.
export function buildClientPromotion(
    evaluation: EvaluatePromotionData | null | undefined,
): EvaluatePromotionClientPromotion | undefined {
    if (!evaluation) return undefined;

    const applications = evaluation.applications ?? [];
    // Only keys the engine itself returned are valid. Never synthesise one from a
    // promotion type code: `B1G1:<uuid>` is rejected by the create endpoint.
    const appliedRuleKeys = Array.from(
        new Set(
            [...(evaluation.appliedRuleKeys ?? []), ...applications.map((application) => application.ruleKey)].filter(
                isValidPromotionRuleKey,
            ),
        ),
    );

    const explicit = evaluation.clientPromotion;
    if (explicit && typeof explicit === 'object') return { ...explicit };

    const clientPromotion: EvaluatePromotionClientPromotion = {
        appliedRuleKeys,
        appliedRules: applications,
        subtotal: evaluation.subtotal,
        totalDiscount: getEvaluationPromotionDiscount(evaluation),
        // The confirmation total is the engine's evaluated total (pre payment-level
        // discounts), NOT totalAfterDiscounts / basketTotal.
        total: evaluation.total,
        totalAfterDiscounts: evaluation.totalAfterDiscounts,
    };
    if (typeof evaluation.basketTotal === 'number') clientPromotion.basketTotal = evaluation.basketTotal;
    return clientPromotion;
}

// Free / reward items an evaluated offer entitles the customer to. Only lines that are
// actually free (or carry a free quantity) are returned; a percentage offer's discounted
// item is already a normal priced basket line and must not be duplicated.
export function collectPromotionRewardItems(
    offers: EvaluatePromotionFreeItemOffer[] | undefined,
): EvaluatePromotionRewardItem[] {
    return (offers ?? []).flatMap((offer) =>
        (offer.rewardItems ?? []).filter((reward) => reward.isFree || (reward.freeQuantity || 0) > 0),
    );
}

// Request line keys of free lines the backend says the basket has not earned.
export function getUnearnedFreeLineKeys(evaluation: EvaluatePromotionData | null | undefined): Set<string> {
    const keys = [...(evaluation?.unearnedFreeLineKeys ?? [])];
    for (const warning of evaluation?.warnings ?? []) {
        if (warning?.code !== 'FREE_LINE_NOT_EARNED') continue;
        keys.push(...(warning.unearnedFreeLineKeys ?? []), ...(warning.lineKeys ?? []));
        if (warning.lineKey) keys.push(warning.lineKey);
    }
    return new Set(keys);
}

// Some evaluate responses describe free reward lines only in `lines` / `applications`
// (via `isFree` or a rewarded allocation) and leave `freeItemOffers` empty. The cart,
// payment screen and print payload all read offers, so rebuild them from the engine's
// own lines. Nothing is priced here: every value is copied from the response.
export function withDerivedFreeItemOffers(
    evaluation: EvaluatePromotionData | null | undefined,
): EvaluatePromotionData | null | undefined {
    if (!evaluation) return evaluation;

    const existingOffers = evaluation.freeItemOffers ?? [];
    const coveredRewards = new Set(
        existingOffers.flatMap((offer) =>
            (offer.rewardItems ?? []).map((item) => `${item.companyStockDetailId}::${item.freeQuantity}`),
        ),
    );
    const applications = evaluation.applications ?? [];
    const grouped = new Map<string, EvaluatePromotionFreeItemOffer>();
    const unearned = getUnearnedFreeLineKeys(evaluation);

    for (const line of evaluation.lines ?? []) {
        const allocation =
            (line.allocations ?? []).find((candidate) => candidate.lineKey === line.lineKey) ?? line.allocations?.[0];
        // A volume discount is a price reduction on the paid line, never a free reward.
        if (allocation?.quantityDiscountId || (line.quantityDiscountId && !line.promotionId)) continue;
        // Only a line the engine marked free under a promotion is a reward. A rewarded
        // quantity on its own does not make one.
        const promotionId = line.promotionId ?? allocation?.promotionId ?? '';
        if (!line.isFree || !promotionId || unearned.has(line.lineKey)) continue;
        const rewardedQuantity = Number(allocation?.rewardedQuantity ?? 0);
        const freeQuantity = Number(line.quantity || rewardedQuantity);
        const stockDetailId = line.companyStockDetailId ?? allocation?.companyStockDetailId;
        if (!freeQuantity || !stockDetailId) continue;
        if (coveredRewards.has(`${stockDetailId}::${freeQuantity}`)) continue;

        const application =
            applications.find((item) =>
                (!!item.promotionId && item.promotionId === promotionId) ||
                (item.allocations ?? []).some((candidate) => candidate.lineKey === line.lineKey),
            ) ?? undefined;
        const promotionName =
            line.promotionName ?? allocation?.promotionName ?? application?.promotionName ?? 'Promotion';
        const ruleKey = application?.ruleKey;
        const groupKey = promotionId || ruleKey || promotionName;

        let offer = grouped.get(groupKey);
        if (!offer) {
            offer = {
                promotionId,
                ...(ruleKey ? { ruleKey } : {}),
                promotionName,
                freeQuantityAvailable: 0,
                qualifiedByLineKeys: allocation?.qualifiedByLineKeys ? [...allocation.qualifiedByLineKeys] : [],
                rewardItems: [],
            };
            grouped.set(groupKey, offer);
        }

        offer.rewardItems.push({
            companyStockDetailId: stockDetailId,
            ...(line.companyStockPricingId ? { companyStockPricingId: line.companyStockPricingId } : {}),
            ...(line.companyStockPricingTypeId
                ? { companyStockPricingTypeId: line.companyStockPricingTypeId }
                : {}),
            companyTaxRateId: line.companyTaxRateId ?? null,
            ...(line.itemCode ? { itemCode: line.itemCode } : {}),
            ...(line.description ? { description: line.description } : {}),
            ...(line.packSize ? { packSize: line.packSize } : {}),
            quantity: Number(line.quantity ?? freeQuantity),
            freeQuantity,
            isFree: true,
            unitPrice: Number(line.finalUnitPrice ?? allocation?.finalUnitPrice ?? 0),
            discountAmount: Number(line.discountAmount ?? line.promotionDiscountAmount ?? 0),
            lineTotal: Number(line.lineTotalAfterDiscounts ?? line.lineTotal ?? 0),
        });
        offer.freeQuantityAvailable += freeQuantity;
    }

    const derivedOffers = Array.from(grouped.values());
    if (!derivedOffers.length) return evaluation;
    return { ...evaluation, freeItemOffers: [...existingOffers, ...derivedOffers] };
}

// Stable value fingerprint of a reward-item list. Two evaluations that describe the same
// free lines must not produce a new array reference, otherwise the list would feed back
// into the evaluate trigger key and loop forever.
function promotionRewardItemsFingerprint(items: EvaluatePromotionRewardItem[]): string {
    return JSON.stringify(
        items.map((item) => ({
            id: item.companyStockDetailId,
            pricing: item.companyStockPricingId ?? '',
            pricingType: item.companyStockPricingTypeId ?? '',
            tax: item.companyTaxRateId ?? '',
            code: item.itemCode ?? '',
            description: item.description ?? '',
            free: item.freeQuantity || 0,
            unit: item.unitPrice || 0,
            discount: item.discountAmount || 0,
        })),
    );
}

const rewardIdentity = (item: EvaluatePromotionRewardItem) =>
    `${item.companyStockDetailId}::${item.companyStockPricingId ?? ''}`;

// Rewards already refused for one cart state. They are not added again until the cart (or
// another pricing input) changes, so add -> refused -> add can never loop.
export type RejectedPromotionRewards = { scope: string; keys: Set<string> };

export function rejectedRewardsFor(holder: { current: RejectedPromotionRewards }, scope: string): Set<string> {
    if (holder.current.scope !== scope) holder.current = { scope, keys: new Set() };
    return holder.current.keys;
}

// The reward lines to send next: only those the latest response confirms. `previous` must be
// the list the request was built from, because its Nth entry was sent as `line-free-N`.
// A line is confirmed when an offer still lists it, or the engine priced it as a free
// promotion line (it may stop listing the offer once the free line is in the request).
// `prune: false` is for a 409 body, whose line keys need not be the evaluate ones: it only
// removes lines the backend explicitly reports as unearned.
export function mergePromotionRewardItems(
    previous: EvaluatePromotionRewardItem[],
    evaluation: EvaluatePromotionData | null | undefined,
    rejected: Set<string>,
    { prune = true }: { prune?: boolean } = {},
): EvaluatePromotionRewardItem[] {
    if (!evaluation) return previous;

    const offered = collectPromotionRewardItems(evaluation.freeItemOffers);
    const offeredKeys = new Set(offered.map(rewardIdentity));
    const unearned = getUnearnedFreeLineKeys(evaluation);
    const pricedFreeKeys = new Set(
        (evaluation.lines ?? [])
            .filter(
                (line) =>
                    line.isFree &&
                    !!(
                        line.promotionId ||
                        line.allocations?.some((allocation) => allocation.promotionId) ||
                        evaluation.applications?.some((application) =>
                            application.allocations?.some((allocation) => allocation.lineKey === line.lineKey),
                        )
                    ),
            )
            .map((line) => line.lineKey),
    );

    const merged = new Map<string, EvaluatePromotionRewardItem>();
    previous.forEach((item, index) => {
        const key = rewardIdentity(item);
        const lineKey = `line-free-${index + 1}`;
        if (unearned.has(lineKey) || (prune && !offeredKeys.has(key) && !pricedFreeKeys.has(lineKey))) {
            rejected.add(key);
            return;
        }
        merged.set(key, item);
    });

    for (const item of offered) {
        const key = rewardIdentity(item);
        if (rejected.has(key)) continue;
        // A later response can omit the reward's identity fields (e.g. once the free line is
        // already in the basket). Keep what the offer gave us instead of losing the code,
        // description, pricing or tax of the configured reward product.
        const prior = merged.get(key);
        merged.set(
            key,
            prior
                ? {
                      ...item,
                      itemCode: item.itemCode || prior.itemCode,
                      description: item.description || prior.description,
                      packSize: item.packSize ?? prior.packSize,
                      companyStockPricingId: item.companyStockPricingId || prior.companyStockPricingId,
                      companyStockPricingTypeId: item.companyStockPricingTypeId || prior.companyStockPricingTypeId,
                      companyTaxRateId: item.companyTaxRateId ?? prior.companyTaxRateId,
                  }
                : item,
        );
    }
    const mergedList = Array.from(merged.values());

    // Same content must keep the same array, or it would feed back into the evaluate key.
    return promotionRewardItemsFingerprint(mergedList) === promotionRewardItemsFingerprint(previous)
        ? previous
        : mergedList;
}

// Display details of one evaluated free reward line (e.g. `line-free-1`). `reward` is the
// reward item that line was sent from, matched by lineKey (never by product id: a paid line
// and a free line can be the same product). The engine's line wins, then the reward the
// offer configured. Quantities are used as returned (packs) and never multiplied by
// packSize; packSize is only shown as pack information.
export type EvaluatedFreeLineDetails = {
    companyStockDetailId: string;
    itemCode: string;
    description: string;
    companyStockPricingId?: string;
    companyStockPricingTypeId?: string;
    companyTaxRateId?: string | null;
    quantity: number;
    packSize?: number;
    unitPrice: number;
    // Value of the free goods given away (shown as the reward discount).
    rewardValue: number;
    // What the customer pays for the free line: the engine's line total (normally 0).
    amountCharged: number;
};

export function getEvaluatedFreeLineDetails(
    line: EvaluatePromotionLine | undefined,
    reward?: EvaluatePromotionRewardItem,
): EvaluatedFreeLineDetails {
    const allocation = line
        ? ((line.allocations ?? []).find((candidate) => candidate.lineKey === line.lineKey) ?? line.allocations?.[0])
        : undefined;
    const quantity =
        [allocation?.rewardedQuantity, line?.freeQuantity, line?.quantity, reward?.freeQuantity]
            .map((value) => Number(value ?? 0))
            .find((value) => value > 0) ?? 0;
    const unitPrice = line ? getLineUnitPrice(line) : Number(reward?.unitPrice ?? 0);
    const allocationDiscount = Number(allocation?.discountAmount ?? 0);
    const rewardValue =
        allocationDiscount > 0
            ? allocationDiscount
            : line
              ? getLinePromotionDiscount(line)
              : Number(reward?.discountAmount ?? 0);
    const packSize = Number(line?.packSize ?? reward?.packSize ?? 0);
    const companyStockDetailId = line?.companyStockDetailId || reward?.companyStockDetailId || '';
    const itemCode = line?.itemCode || reward?.itemCode || '';
    return {
        companyStockDetailId,
        itemCode,
        description: line?.description || reward?.description || itemCode,
        companyStockPricingId: line?.companyStockPricingId || reward?.companyStockPricingId,
        companyStockPricingTypeId: line?.companyStockPricingTypeId || reward?.companyStockPricingTypeId,
        companyTaxRateId: line?.companyTaxRateId ?? reward?.companyTaxRateId,
        quantity,
        ...(packSize > 0 ? { packSize } : {}),
        unitPrice,
        rewardValue,
        amountCharged: line ? getLineTotalAfterDiscounts(line) : Number(reward?.lineTotal ?? 0),
    };
}

// Index of the reward item a free lineKey was sent from (`line-free-3` -> 2).
export const getRewardIndexFromLineKey = (lineKey: string | undefined): number => {
    const match = /^line-free-(\d+)$/.exec(lineKey ?? '');
    return match ? Number(match[1]) - 1 : -1;
};

// A reward line as an evaluate request item: priced at quantity 0 with the granted free
// quantity carried in `freeQuantity`, so the engine includes it in the basket total.
export function toEvaluateRewardItem(
    reward: EvaluatePromotionRewardItem,
    lineKey: string,
): {
    lineKey: string;
    companyStockDetailId: string;
    quantity: number;
    freeQuantity: number;
    isFree: true;
    companyStockPricingId?: string;
    companyStockPricingTypeId?: string;
} {
    return {
        lineKey,
        companyStockDetailId: reward.companyStockDetailId,
        quantity: 0,
        freeQuantity: reward.freeQuantity || 0,
        isFree: true,
        ...(reward.companyStockPricingId ? { companyStockPricingId: reward.companyStockPricingId } : {}),
        ...(reward.companyStockPricingTypeId ? { companyStockPricingTypeId: reward.companyStockPricingTypeId } : {}),
    };
}

// The create / update endpoint rejects a stale confirmation with HTTP 409 and a
// PROMOTION_MISMATCH code. Any 409 is treated as a promotion mismatch: the documented
// conflict is the promotion one, and a 409 without a parseable code is assumed to be it.
export function isPromotionMismatchError(error: unknown): boolean {
    const response = (error as { response?: { status?: number; data?: Record<string, unknown> } })?.response;
    if (response?.status !== 409) return false;

    const data = response.data ?? {};
    const code = String(data.code ?? data.errorCode ?? data.error ?? '').toUpperCase();
    const message = String(data.message ?? (error as { message?: string })?.message ?? '').toUpperCase();

    if (code.includes('PROMOTION_MISMATCH') || message.includes('PROMOTION_MISMATCH')) return true;
    if (!code && !message) return true;
    return code.includes('PROMOTION') || message.includes('PROMOTION');
}

// A 409 PROMOTION_MISMATCH body carries the server's freshly computed evaluation, so the
// client can refresh the cashier's basket from `data.evaluation` without a second round
// trip. Returns undefined when the body does not include one (then the caller re-evaluates).
export function getPromotionMismatchEvaluation(error: unknown): EvaluatePromotionData | undefined {
    const body = (error as { response?: { data?: Record<string, unknown> } })?.response?.data;
    if (!body || typeof body !== 'object') return undefined;

    const direct = body.evaluation;
    if (direct && typeof direct === 'object')
        return withDerivedFreeItemOffers(direct as EvaluatePromotionData) as EvaluatePromotionData | undefined;

    const nested = (body.data as Record<string, unknown> | undefined)?.evaluation;
    if (nested && typeof nested === 'object')
        return withDerivedFreeItemOffers(nested as EvaluatePromotionData) as EvaluatePromotionData | undefined;

    return undefined;
}

export async function evaluatePromotion(data: EvaluatePromotionInput): Promise<EvaluatePromotionResponse> {
    const result: EvaluatePromotionResponse = (
        await axiosInstance({
            url: apiUrls.promotions.evaluate.url,
            method: apiUrls.promotions.evaluate.method,
            data,
        })
    ).data;
    if (!result?.data) return result;
    // Accept the free-line warnings beside `data` as well as inside it.
    const envelope = result as EvaluatePromotionResponse &
        Pick<EvaluatePromotionData, 'warnings' | 'unearnedFreeLineKeys'>;
    const evaluated: EvaluatePromotionData = {
        ...result.data,
        warnings: result.data.warnings ?? envelope.warnings,
        unearnedFreeLineKeys: result.data.unearnedFreeLineKeys ?? envelope.unearnedFreeLineKeys,
    };
    return { ...result, data: (withDerivedFreeItemOffers(evaluated) ?? evaluated) as EvaluatePromotionData };
}

export const useEvaluatePromotion = () => {
    // The mutate function MUST keep a stable identity across renders. Callers place it in
    // effect dependency arrays; returning a fresh closure each render re-runs those effects
    // after every state update, which made /promotions/evaluate fire continuously.
    const mutate = React.useCallback(async (variables: any, options?: { onSuccess?: any; onError?: any }) => {
        try {
            const result = await evaluatePromotion(variables);
            if (options?.onSuccess) options.onSuccess(result);
            return result;
        } catch (error) {
            if (options?.onError) options.onError(error);
            throw error;
        }
    }, []);
    return {
        mutate,
        isPending: false,
    };
};
