import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- User Group Permissions ---------------------------------------

// User Group Permissions Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    searchKey?: string;
    status?: string;
};

export interface UserGroupPermissionDetails {
    id: string;
    moduleId: string;
    moduleName: string;
    moduleCode: string;
    companyUserGroupId: string;
    canAccess: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    status: 'ACTIVE' | 'INACTIVE';
    companyId: string;
    domainId: string;
    createdAt: string;
    updatedAt: string;
}

export interface GetUserGroupPermissionResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: UserGroupPermissionDetails[];
    };
}

export async function getUserGroupPermissions(props: FilterProps): Promise<GetUserGroupPermissionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroupPermissions.list.url,
            method: apiUrls.userGroupPermissions.get.method,
            data: props,
        })
    ).data;
}

export const useGetUserGroupPermissions = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.userGroupPermissions), props],
        queryFn: async () => await getUserGroupPermissions(props),
    });
};

// User Group Permission Get By Id
export interface GetUserGroupPermissionByIdResponse {
    success: boolean;
    data: UserGroupPermissionDetails;
}

export async function getUserGroupPermissionById(id: string): Promise<GetUserGroupPermissionByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroupPermissions.get.url(id),
            method: apiUrls.userGroupPermissions.get.method,
        })
    ).data;
}

export const useGetUserGroupPermissionById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.userGroupPermissions), id],
        queryFn: async () => await getUserGroupPermissionById(id),
    });
};

// User Group Permissions Create

export const UserGroupPermissionBaseSchema = z.object({
    canAccess: z.boolean(),
    canCreate: z.boolean(),
    canUpdate: z.boolean(),
    canDelete: z.boolean(),
});

export const userGroupPermissionCreateSchema = UserGroupPermissionBaseSchema.extend({
    moduleId: z.string().min(1, 'Company id is required'),
    companyUserGroupId: z.string().min(1, 'Company id is required'),
    companyId: z.string().min(1, 'Company id is required'),
    domainId: z.string().min(1, 'Domain id is required'),
});

export type UserGroupPermissionCreateSchema = z.infer<typeof userGroupPermissionCreateSchema>;

export type MutateUserGroupPermissionResponse = {
    success: boolean;
};

export async function createUserGroupPermission(
    data: UserGroupPermissionCreateSchema,
): Promise<MutateUserGroupPermissionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroupPermissions.create.url,
            method: apiUrls.userGroupPermissions.create.method,
            data,
        })
    ).data;
}

export const useCreateUserGroupPermission = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createUserGroupPermission,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroupPermissions)] });
        },
    });
};

// User Group Permission Update

export const userGroupPermissionUpdateSchema = UserGroupPermissionBaseSchema.extend({ id: z.string() });

export type UserGroupPermissionUpdateSchema = z.infer<typeof userGroupPermissionUpdateSchema>;

export async function updateUserGroupPermission(
    data: UserGroupPermissionUpdateSchema,
): Promise<MutateUserGroupPermissionResponse> {
    const { id, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.userGroupPermissions.update.url(id),
            method: apiUrls.userGroupPermissions.update.method,
            data: payload,
        })
    ).data;
}

export const useUpdateUserGroupPermission = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateUserGroupPermission,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroupPermissions)] });
        },
    });
};

// User Group Permission Delete

export async function removeUserGroupPermission(id: string): Promise<MutateUserGroupPermissionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.userGroupPermissions.delete.url(id),
            method: apiUrls.userGroupPermissions.delete.method,
        })
    ).data;
}

export const useRemoveUserGroupPermission = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeUserGroupPermission,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroupPermissions)] });
        },
    });
};
