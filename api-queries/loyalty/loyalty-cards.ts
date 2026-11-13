import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';
import { MembershipDetails } from './memberships';
import { B2CCustomerDetails } from '../b2c-customers';
import { CompanyCreditor } from '@/types';

// --------------------------------------- LOYALTY CARDS ---------------------------------------

// Loyalty Cards Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface LoyaltyCardDetails {
    id: string;
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
    name: string;
    cardNumber: string;
    barcode: string;
    description: string;
    /** Present when the card has been issued to a holder. */
    customerLoyaltyCards?: LoyaltyCardAssignment[];
    debtorLoyaltyCards?: LoyaltyCardAssignment[];
}

export interface LoyaltyCardAssignment {
    id: string;
    status?: string;
    customerId?: string;
    debtorId?: string;
    loyaltyCardId?: string;
    membershipId?: string;
    membership?: MembershipDetails;
    customer?: B2CCustomerDetails;
    debtor?: CompanyCreditor;
    isExpired?: boolean;
    isNotYetActive?: boolean;
    usable?: boolean;
    issueDate?: string;
    expiryDate?: string;
    availablePoints?: number;
}

export interface ResolvedLoyaltyCard extends LoyaltyCardDetails {
    assignments: LoyaltyCardAssignment[];
}

export interface LoyaltyCardResolveResponse {
    success: boolean;
    message: string;
    data: ResolvedLoyaltyCard;
}

export interface GetLoyaltyCardResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: LoyaltyCardDetails[];
    };
}

export async function getLoyaltyCards(props: FilterProps): Promise<GetLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.list.url,
            method: apiUrls.loyalty.loyaltyCards.list.method,
            data: props,
        })
    ).data;
}

export const useGetLoyaltyCards = (props: FilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards), props],
        queryFn: async () => await getLoyaltyCards(props),
        enabled: options?.enabled ?? true,
    });
};

// Eligible (unissued) loyalty cards, used by the issue dialog.
export async function getEligibleLoyaltyCards(props: FilterProps): Promise<GetLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.eligible.url,
            method: apiUrls.loyalty.loyaltyCards.eligible.method,
            data: props,
        })
    ).data;
}

export const useGetEligibleLoyaltyCards = (props: FilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards.eligible), props],
        queryFn: async () => await getEligibleLoyaltyCards(props),
        enabled: options?.enabled ?? true,
    });
};

// Loyalty Card Get By Id
export interface GetLoyaltyCardByIdResponse {
    success: boolean;
    data: LoyaltyCardDetails;
}

export async function getLoyaltyCardById(id: string): Promise<GetLoyaltyCardByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.get.url,
            method: apiUrls.loyalty.loyaltyCards.get.method,
            data: { id },
        })
    ).data;
}

export const useGetLoyaltyCardById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards), id],
        queryFn: async () => await getLoyaltyCardById(id),
        enabled: !!id,
    });
};

// --------------------------------------- RESOLVE / SCAN ---------------------------------------

export type ResolveLoyaltyCardPayload = { barcode: string } | { cardNumber: string };

export async function resolveLoyaltyCard(data: ResolveLoyaltyCardPayload): Promise<LoyaltyCardResolveResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.resolve.url,
            method: apiUrls.loyalty.loyaltyCards.resolve.method,
            data,
        })
    ).data;
}

export const useResolveLoyaltyCard = () => {
    return useMutation({
        mutationFn: resolveLoyaltyCard,
    });
};

/**
 * Picks the assignment a sale should use. A physical card being ACTIVE is not enough:
 * the assignment itself must be usable and must not be expired or not-yet-active.
 */
export function getUsableAssignment(card: ResolvedLoyaltyCard | null | undefined): LoyaltyCardAssignment | undefined {
    if (!card?.assignments?.length) return undefined;
    return (
        card.assignments.find(
            (assignment) =>
                assignment.usable === true && assignment.isExpired !== true && assignment.isNotYetActive !== true,
        ) ?? card.assignments[0]
    );
}

// --------------------------------------- CARD MASTER CREATE / UPDATE ---------------------------------------

export const loyaltyCardBaseSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    // Strings, never numbers: leading zeros are meaningful on printed cards.
    cardNumber: z.string().optional(),
    barcode: z.string().optional(),
    description: z.string().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

export const loyaltyCardCreateSchema = loyaltyCardBaseSchema
    .extend({
        clientDocumentId: z.string().min(1, 'Client document id is required'),
    })
    .superRefine((data, ctx) => {
        if (!data.cardNumber && data.barcode) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['cardNumber'],
                message: 'Enter the card number that matches the printed barcode',
            });
        }
    });

export type LoyaltyCardCreateSchema = z.infer<typeof loyaltyCardCreateSchema>;

export type MutateLoyaltyCardResponse = {
    success: boolean;
    message?: string;
    data?: LoyaltyCardDetails;
};

export async function createLoyaltyCard(data: LoyaltyCardCreateSchema): Promise<MutateLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.create.url,
            method: apiUrls.loyalty.loyaltyCards.create.method,
            data: {
                clientDocumentId: data.clientDocumentId,
                name: data.name,
                // Only send identifiers when the user supplied preprinted values; when they
                // are omitted the backend generates them.
                ...(data.cardNumber ? { cardNumber: data.cardNumber } : {}),
                ...(data.barcode ? { barcode: data.barcode } : {}),
                ...(data.description ? { description: data.description } : {}),
                ...(data.status ? { status: data.status } : {}),
            },
        })
    ).data;
}

export const useCreateLoyaltyCard = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createLoyaltyCard,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards.eligible)] });
        },
    });
};

// Card number and barcode are immutable; only descriptive fields and status can change.
export const loyaltyCardUpdateSchema = z.object({
    id: z.string(),
    name: z.string().min(1, 'Name is required').optional(),
    description: z.string().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export type LoyaltyCardUpdateSchema = z.infer<typeof loyaltyCardUpdateSchema>;

// Form-level schema shared by create and edit so the form has a single value type.
// The create-only clientDocumentId and the edit id are both optional here.
export const loyaltyCardFormSchema = loyaltyCardBaseSchema
    .extend({
        id: z.string().optional(),
        clientDocumentId: z.string().optional(),
    })
    .superRefine((data, ctx) => {
        if (!data.cardNumber && data.barcode) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['cardNumber'],
                message: 'Enter the card number that matches the printed barcode',
            });
        }
    });

export type LoyaltyCardFormSchema = z.infer<typeof loyaltyCardFormSchema>;

export async function updateLoyaltyCard(data: LoyaltyCardUpdateSchema): Promise<MutateLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.update.url,
            method: apiUrls.loyalty.loyaltyCards.update.method,
            data,
        })
    ).data;
}

export const useUpdateLoyaltyCard = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateLoyaltyCard,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards.eligible)] });
        },
    });
};

// Loyalty Card Delete

export async function removeLoyaltyCard(loyaltyCardId: string): Promise<MutateLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.delete.url,
            method: apiUrls.loyalty.loyaltyCards.delete.method,
            data: { loyaltyCardId },
        })
    ).data;
}

export const useRemoveLoyaltyCard = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeLoyaltyCard,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards.eligible)] });
        },
    });
};

// --------------------------------------- LABEL / HISTORY / REPLACE / ADJUST ---------------------------------------

export interface LoyaltyCardLabelResponse {
    success: boolean;
    message?: string;
    /** The backend returns printable HTML (including a Code128 SVG), not a PDF. */
    data: { html?: string; svg?: string; cardNumber?: string; barcode?: string } | string;
}

export async function getLoyaltyCardLabel(id: string): Promise<LoyaltyCardLabelResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.label.url,
            method: apiUrls.loyalty.loyaltyCards.label.method,
            data: { id },
        })
    ).data;
}

export const useGetLoyaltyCardLabel = () => {
    return useMutation({
        mutationFn: getLoyaltyCardLabel,
    });
};

export interface LoyaltyCardHistoryEntry {
    id: string;
    action?: string;
    description?: string;
    remarks?: string;
    status?: string;
    createdAt: string;
    createdBy?: string;
    user?: { name?: string; email?: string };
}

export interface LoyaltyCardHistoryResponse {
    success: boolean;
    message?: string;
    data: {
        count: number;
        rows: LoyaltyCardHistoryEntry[];
    };
}

export type LoyaltyCardHistoryFilter = { id: string; limit?: number; offset?: number };

export async function getLoyaltyCardHistory(props: LoyaltyCardHistoryFilter): Promise<LoyaltyCardHistoryResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.history.url,
            method: apiUrls.loyalty.loyaltyCards.history.method,
            data: props,
        })
    ).data;
}

export const useGetLoyaltyCardHistory = (props: LoyaltyCardHistoryFilter, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards.history), props],
        queryFn: async () => await getLoyaltyCardHistory(props),
        enabled: options?.enabled ?? !!props?.id,
    });
};

export type LoyaltyCardOwnerType = 'CUSTOMER' | 'DEBTOR';

export interface ReplaceLoyaltyCardPayload {
    ownerType: LoyaltyCardOwnerType;
    /** Customer/debtor points-account UUID. */
    id: string;
    newLoyaltyCardId: string;
    reason: string;
}

export async function replaceLoyaltyCard(data: ReplaceLoyaltyCardPayload): Promise<MutateLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.replace.url,
            method: apiUrls.loyalty.loyaltyCards.replace.method,
            data,
        })
    ).data;
}

export const useReplaceLoyaltyCard = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: replaceLoyaltyCard,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.customerLoyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.debtorLoyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards.eligible)] });
        },
    });
};

export interface AdjustLoyaltyPointsPayload {
    ownerType: LoyaltyCardOwnerType;
    /** Customer/debtor points-account UUID. */
    accountId: string;
    signedPoints: number;
    reason: string;
    clientDocumentId: string;
}

export async function adjustLoyaltyPoints(data: AdjustLoyaltyPointsPayload): Promise<MutateLoyaltyCardResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.loyaltyCards.adjustPoints.url,
            method: apiUrls.loyalty.loyaltyCards.adjustPoints.method,
            data,
        })
    ).data;
}

export const useAdjustLoyaltyPoints = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: adjustLoyaltyPoints,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.customerLoyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.debtorLoyaltyCards)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.transactions)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.loyaltyCards)] });
        },
    });
};
