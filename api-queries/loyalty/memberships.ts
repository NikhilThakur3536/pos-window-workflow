import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';

const validTimezones = moment.tz.names();

// --------------------------------------- MEMBERSHIPS ---------------------------------------

// Memberships Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface MembershipDetails {
    id: string;
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
    name: string;
    code: string;
    pointsPerSpending: number;
    redeemRate: number;
    description: string;
    /** Human readable explanation returned by the backend, when supplied. */
    ruleExplanation?: string;
}

export interface GetMembershipResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: MembershipDetails[];
    };
}

export async function getMemberships(props: FilterProps): Promise<GetMembershipResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.memberships.list.url,
            method: apiUrls.loyalty.memberships.list.method,
            data: props,
        })
    ).data;
}

export const useGetMemberships = (props: FilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.memberships), props],
        queryFn: async () => await getMemberships(props),
        enabled: options?.enabled ?? true,
    });
};

// Membership Get By Id
export interface GetMembershipByIdResponse {
    success: boolean;
    data: MembershipDetails;
}

export async function getMembershipById(id: string): Promise<GetMembershipByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.memberships.get.url,
            method: apiUrls.loyalty.memberships.get.method,
            data: { id },
        })
    ).data;
}

export const useGetMembershipById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.memberships), id],
        queryFn: async () => await getMembershipById(id),
    });
};

// Membership Create

// A rate of 0 disables the respective benefit, so zero is valid. Rates carry at most two
// decimal places (e.g. pointsPerSpending 10, redeemRate 0.5).
const rateSchema = (label: string) =>
    z
        .number({ error: `${label} is required` })
        .min(0, `${label} cannot be negative`)
        .refine((value) => Math.abs(Math.round(value * 100) - value * 100) < 1e-9, {
            message: `${label} supports at most 2 decimal places`,
        });

export const MEMBERSHIP_STATUS_OPTIONS = [
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
] as const;

export const membershipBaseSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    code: z.string().min(1, 'Code is required'),
    description: z.string().min(1, 'Description is required'),
    pointsPerSpending: rateSchema('Points per spending'),
    redeemRate: rateSchema('Redeem rate'),
    status: z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE'),
});

export const membershipCreateSchema = membershipBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type MembershipCreateSchema = z.infer<typeof membershipCreateSchema>;

export type MutateMembershipResponse = {
    success: boolean;
    message?: string;
};

export async function createMembership(data: MembershipCreateSchema): Promise<MutateMembershipResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.memberships.create.url,
            method: apiUrls.loyalty.memberships.create.method,
            data,
        })
    ).data;
}

export const useCreateMembership = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createMembership,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.memberships)] });
        },
    });
};

// Membership Update

// The edit endpoint accepts a partial plan, including a status-only activation toggle.
export const membershipUpdateSchema = membershipBaseSchema.partial().extend({ id: z.string() });

export type MembershipUpdateSchema = z.infer<typeof membershipUpdateSchema>;

// Form-level schema shared by create and edit so the form has a single value type.
// Create-specific fields (timezone) and the edit id are optional here; the submit
// handler narrows to the create/update payload.
export const membershipFormSchema = membershipBaseSchema.extend({
    id: z.string().optional(),
    timezone: z.string().optional(),
});

export type MembershipFormSchema = z.infer<typeof membershipFormSchema>;

/** Builds a plain-language explanation of a plan's earning/redemption rules. */
export function describeMembershipRules(
    membership?: {
        pointsPerSpending?: number;
        redeemRate?: number;
        ruleExplanation?: string;
    } | null,
): string {
    if (!membership) return '';
    if (membership.ruleExplanation) return membership.ruleExplanation;

    const pointsPerSpending = Number(membership.pointsPerSpending);
    const redeemRate = Number(membership.redeemRate);
    const earning =
        pointsPerSpending > 0
            ? `Earn 1 point for every ${pointsPerSpending} spent.`
            : 'Earning is disabled for this plan.';
    const redemption =
        redeemRate > 0 ? `Each point is worth ${redeemRate} when redeeming.` : 'Redemption is disabled for this plan.';
    return `${earning} ${redemption}`;
}

export async function updateMembership(data: MembershipUpdateSchema): Promise<MutateMembershipResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.memberships.update.url,
            method: apiUrls.loyalty.memberships.update.method,
            data,
        })
    ).data;
}

export const useUpdateMembership = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateMembership,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.memberships)] });
        },
    });
};

// Membership Delete

export async function removeMembership(membershipId: string): Promise<MutateMembershipResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.memberships.delete.url,
            method: apiUrls.loyalty.memberships.delete.method,
            data: { membershipId },
        })
    ).data;
}

export const useRemoveMembership = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeMembership,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.memberships)] });
        },
    });
};
