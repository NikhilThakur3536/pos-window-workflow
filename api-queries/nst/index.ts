import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';
import { CompanyCreditor } from '@/types';
import { StockDetails } from '../company/stock-details';

// --------------------------------------- NST / STOCK DISPOSITION ---------------------------------------
// NST = Near-Stock / non-saleable stock (near-expiry, damaged, expired).
// The backend exposes a single resource: stockDisposition, split into rules,
// candidates, allocations and reporting.

export const NST_DISPOSITION_TYPES = ['NEAR_EXPIRY', 'DAMAGED', 'EXPIRED'] as const;
export type NSTDispositionType = (typeof NST_DISPOSITION_TYPES)[number];

export const NST_TRIGGER_MODES = ['AUTOMATIC', 'MANUAL', 'BOTH'] as const;
export type NSTTriggerMode = (typeof NST_TRIGGER_MODES)[number];

export const NST_ACTION_TYPES = ['DISCOUNT_SALE', 'WRITE_OFF', 'RETURN_TO_SUPPLIER'] as const;
export type NSTActionType = (typeof NST_ACTION_TYPES)[number];

export const NST_DISCOUNT_TYPES = ['PERCENTAGE', 'FIXED'] as const;
export type NSTDiscountType = (typeof NST_DISCOUNT_TYPES)[number];

export const NST_SCOPE_TYPES = ['ALL', 'CATEGORY', 'SUBCATEGORY', 'WAREHOUSE'] as const;
export type NSTScopeType = (typeof NST_SCOPE_TYPES)[number];

export const NST_SOURCE_TYPES = ['MANUAL', 'AUTOMATIC'] as const;
export type NSTSourceType = (typeof NST_SOURCE_TYPES)[number];

export const NST_STATUS = ['ACTIVE', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'CANCELLED', 'WRITTEN_OFF', 'RETURNED', 'SOLD'] as const;
export type NSTStatus = (typeof NST_STATUS)[number];

// ------------------------- Rules -------------------------

export interface NSTRuleScope {
    scopeType: NSTScopeType;
    scopeId?: string;
}

export interface DispositionRule {
    id: string;
    code: string;
    name: string;
    dispositionType: NSTDispositionType;
    triggerMode: NSTTriggerMode;
    nearExpiryFromDays: number;
    nearExpiryToDays: number;
    actionType: NSTActionType;
    discountType?: NSTDiscountType;
    discountValue?: number;
    maximumDiscountPercentage?: number;
    minimumMarginPercentage?: number;
    allowSale: boolean;
    allowPromotionStacking: boolean;
    requireApproval: boolean;
    minimumApproverLevel: number;
    priority: number;
    status: 'ACTIVE' | 'INACTIVE';
    scopes: NSTRuleScope[];
    createdAt: string;
    updatedAt?: string;
}

export interface GetDispositionRuleListResponse {
    success: boolean;
    message: string;
    data: DispositionRule[];
}

const scopeSchema = z.object({
    scopeType: z.enum(NST_SCOPE_TYPES),
    scopeId: z.string().optional(),
});

export const dispositionRuleCreateSchema = z.object({
    code: z.string().min(1, 'Rule code is required'),
    name: z.string().min(1, 'Rule name is required'),
    dispositionType: z.enum(NST_DISPOSITION_TYPES),
    triggerMode: z.enum(NST_TRIGGER_MODES),
    nearExpiryFromDays: z.number().min(0, 'From days cannot be negative'),
    nearExpiryToDays: z.number().min(0, 'To days cannot be negative'),
    actionType: z.enum(NST_ACTION_TYPES),
    discountType: z.enum(NST_DISCOUNT_TYPES).optional(),
    discountValue: z.number().nonnegative().optional(),
    maximumDiscountPercentage: z.number().nonnegative().optional(),
    minimumMarginPercentage: z.number().nonnegative().optional(),
    allowSale: z.boolean().optional(),
    allowPromotionStacking: z.boolean().optional(),
    requireApproval: z.boolean().optional(),
    minimumApproverLevel: z.number().min(1, 'Approver level must be at least 1').optional(),
    priority: z.number().min(0).optional(),
    scopes: z.array(scopeSchema).default([]),
});

export type DispositionRuleCreateSchema = z.infer<typeof dispositionRuleCreateSchema>;

export const dispositionRuleUpdateSchema = dispositionRuleCreateSchema.partial().extend({
    id: z.string().min(1, 'Rule id is required'),
});

export type DispositionRuleUpdateSchema = z.infer<typeof dispositionRuleUpdateSchema>;

export interface GetDispositionRuleListProps {
    status?: string;
    dispositionType?: NSTDispositionType;
}

export async function getDispositionRules(props?: GetDispositionRuleListProps): Promise<GetDispositionRuleListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.rules.list.url,
            method: apiUrls.stockDisposition.rules.list.method,
            data: props || {},
        })
    ).data;
}

export const useGetDispositionRules = (props?: GetDispositionRuleListProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), 'rules', props],
        queryFn: async () => await getDispositionRules(props),
    });
};

export interface GetDispositionRuleByIdProps {
    id: string;
}

export async function getDispositionRuleById(props: GetDispositionRuleByIdProps): Promise<{ success: boolean; data: DispositionRule }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.rules.get.url,
            method: apiUrls.stockDisposition.rules.get.method,
            data: props,
        })
    ).data;
}

export const useGetDispositionRuleById = (props: GetDispositionRuleByIdProps | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), 'rules', 'get', props],
        enabled: !!props?.id,
        queryFn: async () => await getDispositionRuleById(props as GetDispositionRuleByIdProps),
    });
};

export async function createDispositionRule(data: DispositionRuleCreateSchema) {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.rules.create.url,
            method: apiUrls.stockDisposition.rules.create.method,
            data,
        })
    ).data;
}

export const useCreateDispositionRule = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createDispositionRule,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

export async function updateDispositionRule(data: DispositionRuleUpdateSchema) {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.rules.update.url,
            method: apiUrls.stockDisposition.rules.update.method,
            data,
        })
    ).data;
}

export const useUpdateDispositionRule = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateDispositionRule,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

export async function deleteDispositionRule(id: string) {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.rules.delete.url,
            method: apiUrls.stockDisposition.rules.delete.method,
            data: { id },
        })
    ).data;
}

export const useDeleteDispositionRule = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteDispositionRule,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

// ------------------------- Candidates -------------------------

export interface DispositionCandidate {
    companyStockDetailId: string;
    companyStockInventoryId: string;
    CompanyStockDetail?: StockDetails;
    description?: string;
    itemCode?: string;
    barcode?: string;
    expiryDate?: string;
    batchNumber?: string;
    availableStock?: number;
    unitCost?: number;
    suggestedUnitPrice?: number;
    discountPercentage?: number;
    marginPercentage?: number;
    ruleId?: string;
    ruleName?: string;
}

export interface GetDispositionCandidatesProps {
    companyDebtorId?: string;
    maxDays?: number;
    dispositionType?: NSTDispositionType;
}

export async function getDispositionCandidates(props?: GetDispositionCandidatesProps): Promise<{ success: boolean; data: DispositionCandidate[] }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.candidates.list.url,
            method: apiUrls.stockDisposition.candidates.list.method,
            data: props || {},
        })
    ).data;
}

export const useGetDispositionCandidates = (props?: GetDispositionCandidatesProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), 'candidates', props],
        queryFn: async () => await getDispositionCandidates(props),
    });
};

// ------------------------- Allocations (create / get / list) -------------------------

export interface StockDispositionItem {
    id: string;
    companyStockDetailId: string;
    companyStockInventoryId?: string;
    companyStockPricingId?: string;
    CompanyStockDetail?: StockDetails;
    stockDispositionRuleId?: string;
    dispositionType: NSTDispositionType;
    sourceType: NSTSourceType;
    allocatedQuantity: number;
    availableQuantity: number;
    remainingQuantity: number;
    soldQuantity?: number;
    returnedQuantity?: number;
    writtenOffQuantity?: number;
    discountPercentage?: number;
    unitPrice?: number;
    originalValue?: number;
    realisedValue?: number;
    reason?: string;
    photoUrls?: string[];
    pdfUrl?: string;
    labelUrl?: string;
    status: NSTStatus;
    stockDispositionVersion?: number;
    approvalId?: string;
    approvedAt?: string;
    approvedBy?: string;
    cancelledAt?: string;
    createdAt: string;
    updatedAt?: string;
}

export interface StockDisposition {
    id: string;
    companyDebtorId?: string;
    CompanyDebtor?: CompanyCreditor;
    companyStockDetailId: string;
    companyStockInventoryId?: string;
    stockDispositionRuleId?: string;
    Rule?: DispositionRule;
    dispositionType: NSTDispositionType;
    sourceType: NSTSourceType;
    allocatedQuantity: number;
    availableQuantity: number;
    remainingQuantity: number;
    soldQuantity?: number;
    returnedQuantity?: number;
    writtenOffQuantity?: number;
    discountPercentage?: number;
    unitPrice?: number;
    originalValue?: number;
    realisedValue?: number;
    reason?: string;
    photoUrls?: string[];
    pdfUrl?: string;
    labelUrl?: string;
    batchNumber?: string;
    expiryDate?: string;
    stockDispositionRuleName?: string;
    status: NSTStatus;
    stockDispositionVersion?: number;
    approvalId?: string;
    approvedAt?: string;
    approvedBy?: string;
    cancelledAt?: string;
    clientDocumentId?: string;
    notSynced?: boolean;
    items?: StockDispositionItem[];
    CompanyStockDetail?: StockDetails;
    createdAt: string;
    updatedAt?: string;
}

export interface GetStockDispositionListResponse {
    success: boolean;
    message: string;
    data: { count: number; rows: StockDisposition[] };
}

export interface GetStockDispositionProps {
    companyDebtorId?: string;
    dispositionType?: NSTDispositionType;
    status?: string;
    search?: string;
    limit?: number;
    offset?: number;
}

export async function getStockDispositions(props: GetStockDispositionProps): Promise<GetStockDispositionListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.list.url,
            method: apiUrls.stockDisposition.list.method,
            data: props,
        })
    ).data;
}

export const useGetStockDispositions = (props: GetStockDispositionProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), props],
        queryFn: async () => await getStockDispositions(props),
    });
};

export interface GetStockDispositionByIdProps {
    id: string;
    companyDebtorId?: string;
}

export async function getStockDispositionById(props: GetStockDispositionByIdProps): Promise<{ success: boolean; data: StockDisposition }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.get.url,
            method: apiUrls.stockDisposition.get.method,
            data: props,
        })
    ).data;
}

export const useGetStockDispositionById = (props: GetStockDispositionByIdProps | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), 'get', props],
        enabled: !!props?.id,
        queryFn: async () => await getStockDispositionById(props as GetStockDispositionByIdProps),
    });
};

export const stockDispositionCreateSchema = z.object({
    companyDebtorId: z.string().optional(),
    companyStockDetailId: z.string().min(1, 'Product is required'),
    companyStockInventoryId: z.string().min(1, 'Product inventory is required'),
    stockDispositionRuleId: z.string().optional(),
    dispositionType: z.enum(NST_DISPOSITION_TYPES),
    sourceType: z.enum(NST_SOURCE_TYPES),
    allocatedQuantity: z.number().min(1, 'Quantity must be at least 1'),
    reason: z.string().optional(),
    photoUrls: z.array(z.string()).optional(),
    clientDocumentId: z.string().optional(),
});

export type StockDispositionCreateSchema = z.infer<typeof stockDispositionCreateSchema>;

export interface CreateStockDispositionResponse {
    success: boolean;
    message?: string;
    data?: StockDisposition & {
        approvalId?: string;
        requiresApproval?: boolean;
    };
}

export async function createStockDisposition(data: StockDispositionCreateSchema): Promise<CreateStockDispositionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.create.url,
            method: apiUrls.stockDisposition.create.method,
            data,
        })
    ).data;
}

export const useCreateStockDisposition = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createStockDisposition,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

// Label payload for an approved discounted NST item

export interface GetStockDispositionLabelProps {
    id: string;
    companyDebtorId?: string;
}

export async function getStockDispositionLabel(props: GetStockDispositionLabelProps): Promise<{ success: boolean; data: any }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.label.url,
            method: apiUrls.stockDisposition.label.method,
            data: props,
        })
    ).data;
}

export const useGetStockDispositionLabel = (props: GetStockDispositionLabelProps | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), 'label', props],
        enabled: !!props?.id,
        queryFn: async () => await getStockDispositionLabel(props as GetStockDispositionLabelProps),
    });
};

// ------------------------- Approval -------------------------
// If approval is required, the security flow returns 428. After completing
// supervisor/fingerprint approval, resend with the received approval token.

export const stockDispositionApproveSchema = z.object({
    id: z.string().min(1, 'Disposition id is required'),
    companyDebtorId: z.string().optional(),
    reason: z.string().optional(),
});

export type StockDispositionApproveSchema = z.infer<typeof stockDispositionApproveSchema>;

export interface ApproveStockDispositionInput extends StockDispositionApproveSchema {
    approvalToken: string;
}

export async function approveStockDisposition(data: ApproveStockDispositionInput): Promise<{ success: boolean; message?: string; data?: StockDisposition }> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.approve.url,
            method: apiUrls.stockDisposition.approve.method,
            data: payload,
            headers: { 'X-Approval-Token': approvalToken },
        })
    ).data;
}

export const useApproveStockDisposition = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: approveStockDisposition,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

// ------------------------- Cancel / Write-off / Return -------------------------

const dispositionActionSchema = z.object({
    id: z.string().min(1, 'Disposition id is required'),
    companyDebtorId: z.string().optional(),
    quantity: z.number().min(1, 'Quantity must be at least 1'),
    reason: z.string().optional(),
});

export type DispositionActionSchema = z.infer<typeof dispositionActionSchema>;

export async function cancelStockDisposition(data: DispositionActionSchema): Promise<{ success: boolean; message?: string }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.cancel.url,
            method: apiUrls.stockDisposition.cancel.method,
            data,
        })
    ).data;
}

export const useCancelStockDisposition = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: cancelStockDisposition,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

export async function writeOffStockDisposition(data: DispositionActionSchema): Promise<{ success: boolean; message?: string }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.writeOff.url,
            method: apiUrls.stockDisposition.writeOff.method,
            data,
        })
    ).data;
}

export const useWriteOffStockDisposition = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: writeOffStockDisposition,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

export async function returnStockDispositionToSupplier(data: DispositionActionSchema): Promise<{ success: boolean; message?: string }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.returnToSupplier.url,
            method: apiUrls.stockDisposition.returnToSupplier.method,
            data,
        })
    ).data;
}

export const useReturnStockDispositionToSupplier = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: returnStockDispositionToSupplier,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
        },
    });
};

// ------------------------- Reporting -------------------------

export interface NSTReportLine {
    companyStockDetailId?: string;
    description?: string;
    itemCode?: string;
    categoryId?: string;
    dispositionType: NSTDispositionType;
    availableQuantity?: number;
    soldQuantity?: number;
    discountedQuantity?: number;
    originalValue?: number;
    realisedValue?: number;
    discountLoss?: number;
    returnedQuantity?: number;
    writtenOffQuantity?: number;
    returns?: number;
    writeOffs?: number;
}

export interface NSTReportSummary {
    availableDamagedQuantity?: number;
    availableNearExpiryQuantity?: number;
    availableExpiredQuantity?: number;
    discountedQuantitySold?: number;
    totalOriginalValue?: number;
    totalRealisedValue?: number;
    totalDiscountLoss?: number;
    totalReturns?: number;
    totalWriteOffs?: number;
    rows?: NSTReportLine[];
}

export interface GetNSTReportProps {
    companyDebtorId?: string;
    dateFrom?: string;
    dateTo?: string;
    categoryId?: string;
    dispositionType?: NSTDispositionType;
}

export async function getNSTReport(props?: GetNSTReportProps): Promise<{ success: boolean; data: NSTReportSummary }> {
    return (
        await axiosInstance({
            url: apiUrls.stockDisposition.report.url,
            method: apiUrls.stockDisposition.report.method,
            data: props || {},
        })
    ).data;
}

export const useGetNSTReport = (props?: GetNSTReportProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockDisposition), 'report', props],
        queryFn: async () => await getNSTReport(props),
    });
};

// Shared invalidation helper used by the NST module

export const invalidateNST = (queryClient: ReturnType<typeof useQueryClient>) => {
    queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
};
