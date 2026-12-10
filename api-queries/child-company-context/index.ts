import { useQuery } from '@tanstack/react-query';
import { axiosInstance, apiUrls } from '..';
import { getApiKey } from '@/utils/helpers';
import type { EligibleTill } from '@/api-queries/auth';

// ------------------------------- TYPES -----------------------------
export interface PermissionGroup {
    id: string;
    name?: string;
    groupCode?: string;
    description?: string;
    status?: string;
    permissions?: any[];
    [key: string]: any;
}

export interface CompanyContextUserGroup {
    groupId: string;
    group?: PermissionGroup;
    [key: string]: any;
}

export interface CompanyContext {
    companyId?: string;
    // Backend-authoritative terminal binding for this company. These replace any
    // terminal/till state kept from the previous company on login and on switch.
    terminalId?: string;
    eligibleTills?: EligibleTill[];
    installationId?: string;
    rosterAssignmentId?: string;
    inventoryCompanyId?: string;
    isChildCompany?: boolean;
    parentCompanyId?: string;
    parentCompanyName?: string;
    childPermissionGroupId?: string;
    permissionGroup?: PermissionGroup;
    // Roles the user holds in the company selected by the Company-Id header.
    // This is the authoritative source for the group id after a company switch.
    companyUserGroups?: CompanyContextUserGroup[];
    // When both are true the user is an administrator of the selected company and sees
    // every menu, even with an empty companyUserGroups array.
    administrator?: boolean;
    canAccessCompany?: boolean;
    [key: string]: any;
}

export interface GetCompanyContextResponse {
    success: boolean;
    data: CompanyContext;
    message?: string;
}

export type CompanyContextOptions = {
    /** Child company UUID — sent as Company-Id header */
    companyId?: string;
    /** Needed before the login token has been committed to the auth store. */
    token?: string;
};

// --------------------------------------- COMPANY CONTEXT ---------------------------------------
export const getCompanyContextFn = async (options?: CompanyContextOptions): Promise<GetCompanyContextResponse> => {
    const headers: Record<string, string> = {};
    if (options?.companyId) {
        headers['Company-Id'] = options.companyId;
    }
    if (options?.token) {
        headers.Authorization = `Bearer ${options.token}`;
    }

    return (
        await axiosInstance({
            url: apiUrls.companyContext.url,
            method: apiUrls.companyContext.method,
            headers,
        })
    ).data;
};

export const useGetCompanyContext = (enabled: boolean = true, options?: CompanyContextOptions) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyContext), options?.companyId],
        queryFn: () => getCompanyContextFn(options),
        enabled,
    });
};
