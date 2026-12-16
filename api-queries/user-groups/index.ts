import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { useAuthUser } from '@/stores/auth-user.store';
import { useSelectedCompanyId } from '@/hooks/use-selected-company';
import { isAxiosError } from 'axios';

const validTimezones = moment.tz.names();

// --------------------------------------- User Groups ---------------------------------------

// User Groups Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    searchKey?: string;
    status?: string;
    companyId?:string;
    sortBy?:'asc'|'desc'
    /** Only groups that allow this user type. */
    userType?: string;
};

export interface UserGroupDetails {
    id: string;
    name: string;
    groupCode: string;
    status: 'ACTIVE' | 'INACTIVE';
    companyId: string;
    domainId: string;
    description: string;
    isTerminalLock: boolean;
    timezone: string;
    approvalLevel?: number;
    canSupervisorLogin?: boolean;
    userTypes?: ('WAREHOUSE-USER' | 'COMPANY-USER' | 'COMPANY-DEBTOR-USER')[];
    createdAt: string;
    updatedAt: string;
}

export interface GetUserGroupResponse {
    success: boolean;
    message: string;
    count: number;
    data: UserGroupDetails[];
}

export async function getUserGroups(props: FilterProps): Promise<GetUserGroupResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroups.list.url,
            method: apiUrls.userGroups.list.method,
            params: props,
        })
    ).data;
}

export const useGetUserGroups = (props: FilterProps) => {
    // The selected company is part of the cache key so switching company never
    // serves the previous company's groups. The matching `Company-Id` header is
    // injected by the axios interceptor from the same selected company.
    const companyId = useSelectedCompanyId();
    return useQuery({
        queryKey: [getApiKey(apiUrls.userGroups), companyId, props],
        queryFn: async () => await getUserGroups(props),
    });
};

/**
 * True when a group-scoped request was rejected because the group does not exist
 * for the currently selected company (`404` / "Group not found").
 *
 * Callers use this to clear the stale selection and reload the group list for the
 * current company. They must never silently retry the same id under another
 * company — a group belongs to exactly one company.
 */
export const isGroupNotFoundError = (error: unknown): boolean => {
    if (!isAxiosError(error) || error.response?.status !== 404) return false;
    const message = String((error.response?.data as { message?: string } | undefined)?.message ?? '')
        .toLowerCase()
        .trim();
    // Match the backend's "Group not found" rejection. Requiring the words (rather
    // than accepting any 404) avoids clearing the selection on an unrelated 404,
    // e.g. a route that is not deployed yet.
    return message.includes('group') && message.includes('not found');
};

/**
 * The logged-in user's own group, but only when it belongs to the currently
 * selected company.
 *
 * `user.companyUserGroups` is captured at login and is NOT refreshed on a company
 * switch (the app reloads with the same persisted user object). After switching
 * company the stored `groupId` can point at a group that only exists in the
 * previous company. The group listing is the source of truth for the selected
 * company, so:
 *
 *  - while the listing loads, the id is withheld (no request is made with a
 *    possibly cross-company id);
 *  - once the listing loads, the id is only returned when the company actually
 *    has that group;
 *  - if the listing cannot be loaded at all, the persisted id is kept so an
 *    unrelated listing failure does not disable every action right.
 */
export const useCurrentUserGroupId = () => {
    const membershipGroupId = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.groupId ?? null);
    // company-context is authoritative for the selected company after a switch.
    const activeGroupId = useAuthUser((state) => state.activeCompanyUserGroupId);
    const resolvedCompanyId = useAuthUser((state) => state.resolvedCompanyId);
    const companyId = useSelectedCompanyId();
    const groupsQuery = useGetUserGroups({ limit: 1000, offset: 0 });
    const groups = groupsQuery.data?.data;

    // Once the role has been resolved for this company, never fall back to the
    // login-time group id — it belongs to a different company.
    if (activeGroupId && resolvedCompanyId === companyId) {
        return { groupId: activeGroupId, isLoading: false, error: null };
    }

    // The role for the selected company has not resolved yet (e.g. right after a
    // switch). Withhold the login-time id rather than risk using it cross-company.
    if (resolvedCompanyId !== companyId) {
        return { groupId: null, isLoading: true, error: null };
    }

    let groupId: string | null = null;
    if (membershipGroupId) {
        if (Array.isArray(groups)) {
            groupId = groups.some((group) => group.id === membershipGroupId) ? membershipGroupId : null;
        } else if (!groupsQuery.isLoading) {
            groupId = membershipGroupId;
        }
    }

    return { groupId, isLoading: groupsQuery.isLoading, error: groupsQuery.error };
};

// User Group Get By Id
export interface GetUserGroupByIdResponse {
    success: boolean;
    data: UserGroupDetails;
}

export async function getUserGroupById(id: string): Promise<GetUserGroupByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroups.get.url(id),
            method: apiUrls.userGroups.get.method,
        })
    ).data;
}

export const useGetUserGroupById = (id: string) => {
    const companyId = useSelectedCompanyId();
    return useQuery({
        queryKey: [getApiKey(apiUrls.userGroups), companyId, id],
        queryFn: async () => await getUserGroupById(id),
    });
};

// User Groups Create

export const userGroupBaseSchema = z.object({
    name: z.string().min(1, 'Group name is required'),
    groupCode: z.string().min(1, 'Group code is required'),
    isTerminalLock: z.boolean(),
    description: z.string().optional(),
    approvalLevel: z.number().min(0).max(99).optional(),
    canSupervisorLogin: z.boolean().optional(),
    // Which user types may be assigned to this group.
    userTypes: z
        .array(z.enum(['WAREHOUSE-USER', 'COMPANY-USER', 'COMPANY-DEBTOR-USER']))
        .min(1, 'Select at least one allowed user type'),
});

export const userGroupCreateSchema = userGroupBaseSchema
    .extend({
        timezone: z.string(),
        companyId: z.string().min(1, 'Company id is required'),
        domainId: z.string().min(1, 'Domain id is required'),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type UserGroupCreateSchema = z.infer<typeof userGroupCreateSchema>;

export type MutateUserGroupResponse = {
    success: boolean;
};

export async function createUserGroup(data: UserGroupCreateSchema): Promise<MutateUserGroupResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroups.create.url,
            method: apiUrls.userGroups.create.method,
            data,
        })
    ).data;
}

export const useCreateUserGroup = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createUserGroup,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroups)] });
        },
    });
};

// User Group Update

export const userGroupUpdateSchema = userGroupBaseSchema.extend({ id: z.string() });

export type UserGroupUpdateSchema = z.infer<typeof userGroupUpdateSchema>;

export async function updateUserGroup(data: UserGroupUpdateSchema): Promise<MutateUserGroupResponse> {
    const { id, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.userGroups.update.url(id),
            method: apiUrls.userGroups.update.method,
            data: payload,
        })
    ).data;
}

export const useUpdateUserGroup = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateUserGroup,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroups)] });
        },
    });
};

// User Group Delete

export async function removeUserGroup(id: string): Promise<MutateUserGroupResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroups.delete.url(id),
            method: apiUrls.userGroups.delete.method,
        })
    ).data;
}

export const useRemoveUserGroup = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeUserGroup,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroups)] });
        },
    });
};
