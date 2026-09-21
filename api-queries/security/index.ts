import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- SECURITY ---------------------------------------
//
// Supervisor Approval & Group Security.
// All endpoints live under /api/company/security and are POST.

// --------------------------------------- Action Catalogue ---------------------------------------

export type AuthMethod = 'PASSWORD' | 'FINGERPRINT';

export interface SecurityAction {
    actionCode: string;
    name: string;
    description?: string;
    module?: string;
    resourceType?: string;
}

export interface GetSecurityActionsResponse {
    success: boolean;
    message: string;
    data: SecurityAction[];
}

export async function getSecurityActions(): Promise<GetSecurityActionsResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.actions.url,
            method: apiUrls.security.actions.method,
            data: {},
        })
    ).data;
}

export const useGetSecurityActions = () => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'actions'],
        queryFn: async () => await getSecurityActions(),
    });
};

// Actions grouped by module (tree)

export interface SecurityActionNode extends SecurityAction {
    children?: SecurityActionNode[];
}

export interface GetSecurityActionsTreeResponse {
    success: boolean;
    message: string;
    data: SecurityActionNode[];
}

export async function getSecurityActionsTree(): Promise<GetSecurityActionsTreeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.actionsTree.url,
            method: apiUrls.security.actionsTree.method,
            data: {},
        })
    ).data;
}

export const useGetSecurityActionsTree = () => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'actions-tree'],
        queryFn: async () => await getSecurityActionsTree(),
    });
};

// --------------------------------------- Action Policy ---------------------------------------

export const securityActionPolicySchema = z.object({
    actionCode: z.string().min(1, 'Action code is required'),
    minimumApproverLevel: z.number().min(0).optional(),
    allowedAuthMethods: z.array(z.enum(['PASSWORD', 'FINGERPRINT'])).optional(),
    sameStoreOnly: z.boolean().optional(),
    requireReason: z.boolean().optional(),
    approvalTtlSeconds: z.number().optional(),
    conditions: z.record(z.string(), z.any()).optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export type SecurityActionPolicyInput = z.infer<typeof securityActionPolicySchema>;

export interface SecurityPolicyData extends SecurityActionPolicyInput {
    actionCode: string;
    minimumApproverLevel?: number;
    allowedAuthMethods?: AuthMethod[];
    sameStoreOnly?: boolean;
    requireReason?: boolean;
    approvalTtlSeconds?: number;
    conditions?: Record<string, unknown>;
    status?: 'ACTIVE' | 'INACTIVE';
    label?: string;
}

// action policy is GET-like but exposed as POST returning current policy for an action
export async function getSecurityActionPolicy(
    actionCode: string,
): Promise<{ success: boolean; message: string; data: SecurityPolicyData | null }> {
    return (
        await axiosInstance({
            url: apiUrls.security.actionPolicy.url,
            method: apiUrls.security.actionPolicy.method,
            data: { actionCode },
        })
    ).data;
}

export const useGetSecurityActionPolicy = (actionCode: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'action-policy', actionCode],
        enabled: !!actionCode,
        queryFn: async () => await getSecurityActionPolicy(actionCode as string),
    });
};

// Save / update policy
export async function updateSecurityActionPolicy(
    data: SecurityActionPolicyInput,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.security.actionPolicy.url,
            method: apiUrls.security.actionPolicy.method,
            data,
        })
    ).data;
}

export const useUpdateSecurityActionPolicy = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateSecurityActionPolicy,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.security)] });
        },
    });
};

// --------------------------------------- Group Action Permissions ---------------------------------------

export type GroupActionPermissionStatus = 'ACTIVE' | 'INACTIVE';

export interface GroupActionPermissionItem {
    actionCode: string;
    canRequest: boolean;
    canExecute: boolean;
    canApprove: boolean;
    status: GroupActionPermissionStatus;
}

export interface GetGroupActionsResponse {
    success: boolean;
    message: string;
    data: GroupActionPermissionItem[];
}

export async function getGroupActions(groupId: string): Promise<GetGroupActionsResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.groupActions.url,
            method: apiUrls.security.groupActions.method,
            data: { groupId },
        })
    ).data;
}

export const useGetGroupActions = (groupId: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'group-actions', groupId],
        enabled: !!groupId,
        queryFn: async () => await getGroupActions(groupId as string),
    });
};

export async function updateGroupActions(
    groupId: string,
    permissions: GroupActionPermissionItem[],
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.security.groupActionsUpdate.url,
            method: apiUrls.security.groupActionsUpdate.method,
            data: { groupId, permissions },
        })
    ).data;
}

export const useUpdateGroupActions = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ groupId, permissions }: { groupId: string; permissions: GroupActionPermissionItem[] }) =>
            updateGroupActions(groupId, permissions),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.security)] });
        },
    });
};

// Effective permissions for a group

export interface EffectivePermission {
    actionCode: string;
    canRequest: boolean;
    canExecute: boolean;
    canApprove: boolean;
    approvalLevel: number;
    canSupervisorLogin: boolean;
}

export interface GetEffectivePermissionsResponse {
    success: boolean;
    message: string;
    data: EffectivePermission[];
}

export async function getEffectivePermissions(groupId: string): Promise<GetEffectivePermissionsResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.groupEffectivePermissions.url,
            method: apiUrls.security.groupEffectivePermissions.method,
            data: { groupId },
        })
    ).data;
}

export const useGetEffectivePermissions = (groupId: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'effective-permissions', groupId],
        enabled: !!groupId,
        queryFn: async () => await getEffectivePermissions(groupId as string),
    });
};

// --------------------------------------- Authorize / Approvals ---------------------------------------

export interface AuthorizeInput {
    actionCode: string;
    resourceType: string;
    resourceId?: string;
    requestReference: string;
    reason?: string;
    context: Record<string, unknown>;
    companyStoreId?: string;
    terminalId?: string;
}

export interface ApprovalsRequiredError {
    success: false;
    code: 'APPROVAL_REQUIRED';
    data: {
        approvalRequestId: string;
        allowedMethods: AuthMethod[];
        expiresAt: string;
    };
}

export async function authorizeRequest(
    data: AuthorizeInput,
): Promise<{ success: boolean; required?: boolean; data?: ApprovalsRequiredError['data'] }> {
    return (
        await axiosInstance({
            url: apiUrls.security.authorize.url,
            method: apiUrls.security.authorize.method,
            data,
        })
    ).data;
}

export const useAuthorizeRequest = () => {
    return useMutation({ mutationFn: authorizeRequest });
};

// Approve (password or fingerprint)

export const approvalApproveSchema = z.object({
    approvalId: z.string().min(1, 'Approval id is required'),
    authenticationMethod: z.enum(['PASSWORD', 'FINGERPRINT']),
    staffNumber: z.string().optional(),
    password: z.string().optional(),
    templateReference: z.string().optional(),
    deviceId: z.string().optional(),
});

export type ApprovalApproveInput = z.infer<typeof approvalApproveSchema>;

export interface ApprovalApproveResponse {
    success: boolean;
    message: string;
    data?: {
        approvalToken: string;
    };
}

export async function approveApproval(data: ApprovalApproveInput): Promise<ApprovalApproveResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.approvalsApprove.url,
            method: apiUrls.security.approvalsApprove.method,
            data,
        })
    ).data;
}

export const useApproveApproval = () => {
    return useMutation({ mutationFn: approveApproval });
};

// Approval get / reject / cancel

export async function getApproval(approvalId: string): Promise<{ success: boolean; message: string; data: any }> {
    return (
        await axiosInstance({
            url: apiUrls.security.approvalsGet.url,
            method: apiUrls.security.approvalsGet.method,
            data: { approvalId },
        })
    ).data;
}

export const useGetApproval = (approvalId: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'approval', approvalId],
        enabled: !!approvalId,
        queryFn: async () => await getApproval(approvalId as string),
    });
};

export async function rejectApproval(
    approvalId: string,
    reason?: string,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.security.approvalsReject.url,
            method: apiUrls.security.approvalsReject.method,
            data: { approvalId, ...(reason ? { reason } : {}) },
        })
    ).data;
}

export const useRejectApproval = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ approvalId, reason }: { approvalId: string; reason?: string }) =>
            rejectApproval(approvalId, reason),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.security)] });
        },
    });
};

export async function cancelApproval(
    approvalId: string,
    reason?: string,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.security.approvalsCancel.url,
            method: apiUrls.security.approvalsCancel.method,
            data: { approvalId, ...(reason ? { reason } : {}) },
        })
    ).data;
}

export const useCancelApproval = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ approvalId, reason }: { approvalId: string; reason?: string }) =>
            cancelApproval(approvalId, reason),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.security)] });
        },
    });
};

// --------------------------------------- Approvals List & Summary ---------------------------------------

export const APPROVAL_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED', 'EXPIRED'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export interface ApprovalListFilterProps {
    status?: ApprovalStatus[];
    actionCode?: string;
    requestedByUserId?: string;
    approvedByUserId?: string;
    companyStoreId?: string;
    terminalId?: string;
    resourceType?: string;
    resourceId?: string;
    approvalGroupId?: string;
    authenticationMethod?: AuthMethod;
    dateFrom?: string;
    dateTo?: string;
    failedOnly?: boolean;
    minimumAuthFailedCount?: number;
    search?: string;
    limit?: number;
    offset?: number;
}

export interface ApprovalRecord {
    id: string;
    approvalId: string;
    actionCode: string;
    actionName?: string;
    status: ApprovalStatus;
    requestedByUserId?: string;
    requestedByName?: string;
    approvedByUserId?: string;
    approvedByName?: string;
    authenticationMethod?: AuthMethod;
    authFailedCount?: number;
    requestedAt?: string;
    approvedAt?: string;
    expiresAt?: string;
    reason?: string;
    companyStoreId?: string;
    terminalId?: string;
    resourceType?: string;
    resourceId?: string;
    requestReference?: string;
    approvalGroupId?: string;
}

export interface GetApprovalsListResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: ApprovalRecord[];
    };
}

export async function getApprovalsList(props: ApprovalListFilterProps): Promise<GetApprovalsListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.approvalsList.url,
            method: apiUrls.security.approvalsList.method,
            data: props,
        })
    ).data;
}

export const useGetApprovalsList = (props: ApprovalListFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'approvals-list', props],
        queryFn: async () => await getApprovalsList(props),
    });
};

export interface ApprovalSummaryFilters {
    status?: ApprovalStatus[];
    actionCode?: string;
    requestedByUserId?: string;
    approvedByUserId?: string;
    companyStoreId?: string;
    terminalId?: string;
    resourceType?: string;
    resourceId?: string;
    approvalGroupId?: string;
    authenticationMethod?: AuthMethod;
    dateFrom?: string;
    dateTo?: string;
    failedOnly?: boolean;
    minimumAuthFailedCount?: number;
    search?: string;
}

export interface ApprovalSummaryData {
    statusCounts?: Record<string, number>;
    actionCounts?: Record<string, number>;
    requesterBreakdown?: Array<{ userId?: string; name?: string; count?: number }>;
    approverBreakdown?: Array<{ userId?: string; name?: string; count?: number }>;
    authenticationFailureTotal?: number;
    total?: number;
}

export interface GetApprovalsSummaryResponse {
    success: boolean;
    message: string;
    data: ApprovalSummaryData;
}

export async function getApprovalsSummary(
    props: ApprovalSummaryFilters,
): Promise<GetApprovalsSummaryResponse> {
    return (
        await axiosInstance({
            url: apiUrls.security.approvalsSummary.url,
            method: apiUrls.security.approvalsSummary.method,
            data: props,
        })
    ).data;
}

export const useGetApprovalsSummary = (props: ApprovalSummaryFilters) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'approvals-summary', props],
        queryFn: async () => await getApprovalsSummary(props),
    });
};

// --------------------------------------- Discount Override Notifications ---------------------------------------

export const DISCOUNT_OVERRIDE_NOTIFICATION_STATES = ['PENDING', 'READ', 'ACKNOWLEDGED', 'RESOLVED'] as const;
export type DiscountOverrideNotificationState = (typeof DISCOUNT_OVERRIDE_NOTIFICATION_STATES)[number];

export const DISCOUNT_OVERRIDE_ACTION_CODES = [
    'POS_DISCOUNT_OVERRIDE',
    'ACCOUNT_SALE_DISCOUNT_OVERRIDE',
] as const;
export type DiscountOverrideActionCode = (typeof DISCOUNT_OVERRIDE_ACTION_CODES)[number];

export const DISCOUNT_OVERRIDE_SOURCE_TYPES = ['POS_CASH_SALE', 'ACCOUNT_SALE', 'SALE_ORDER'] as const;
export type DiscountOverrideSourceType = (typeof DISCOUNT_OVERRIDE_SOURCE_TYPES)[number];

export interface DiscountOverrideNotificationRecord {
    id: string;
    notificationId?: string;
    approvalRequestId?: string;
    actionCode?: DiscountOverrideActionCode | string;
    sourceType?: DiscountOverrideSourceType | string;
    notificationState?: DiscountOverrideNotificationState | string;
    companyDebtorId?: string;
    companyDebtorName?: string;
    orderId?: string;
    orderNumber?: string;
    invoiceNumber?: string;
    discountAmount?: number;
    discountPercentage?: number;
    totalAmount?: number;
    currency?: string;
    requestedByUserId?: string;
    requestedByName?: string;
    approvedByUserId?: string;
    approvedByName?: string;
    note?: string;
    read?: boolean;
    acknowledged?: boolean;
    acknowledgedAt?: string;
    readAt?: string;
    approvedAt?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface DiscountOverrideNotificationsFilterProps {
    notificationState?: DiscountOverrideNotificationState | string;
    actionCode?: DiscountOverrideActionCode | string;
    sourceType?: DiscountOverrideSourceType | string;
    companyDebtorId?: string;
    dateFrom?: string;
    dateTo?: string;
    read?: boolean;
    acknowledged?: boolean;
    limit?: number;
    offset?: number;
}

export interface GetDiscountOverrideNotificationsResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: DiscountOverrideNotificationRecord[];
    };
}

export async function getDiscountOverrideNotifications(
    props: DiscountOverrideNotificationsFilterProps,
): Promise<GetDiscountOverrideNotificationsResponse> {
    return (
        await axiosInstance({
            url: apiUrls.discountOverrides.notifications.url,
            method: apiUrls.discountOverrides.notifications.method,
            data: props,
        })
    ).data;
}

export const useGetDiscountOverrideNotifications = (props: DiscountOverrideNotificationsFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'discount-overrides-notifications', props],
        queryFn: async () => await getDiscountOverrideNotifications(props),
    });
};

export interface DiscountOverrideNotificationsSummaryData {
    total?: number;
    pending?: number;
    read?: number;
    acknowledged?: number;
    unacknowledged?: number;
    totalDiscountAmount?: number;
    byActionCode?: Record<string, number>;
    bySourceType?: Record<string, number>;
}

export interface GetDiscountOverrideNotificationsSummaryResponse {
    success: boolean;
    message: string;
    data?: DiscountOverrideNotificationsSummaryData;
}

export async function getDiscountOverrideNotificationsSummary(): Promise<GetDiscountOverrideNotificationsSummaryResponse> {
    return (
        await axiosInstance({
            url: apiUrls.discountOverrides.notificationsSummary.url,
            method: apiUrls.discountOverrides.notificationsSummary.method,
        })
    ).data;
}

export const useGetDiscountOverrideNotificationsSummary = () => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.security), 'discount-overrides-notifications-summary'],
        queryFn: async () => await getDiscountOverrideNotificationsSummary(),
    });
};

export async function markDiscountOverrideNotificationRead(
    id: string,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.discountOverrides.notificationsRead.url,
            method: apiUrls.discountOverrides.notificationsRead.method,
            data: { id },
        })
    ).data;
}

export const useMarkDiscountOverrideNotificationRead = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => markDiscountOverrideNotificationRead(id),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.security)] });
        },
    });
};

export async function acknowledgeDiscountOverrideNotification(
    id: string,
    note?: string,
): Promise<{ success: boolean; message: string }> {
    return (
        await axiosInstance({
            url: apiUrls.discountOverrides.notificationsAcknowledge.url,
            method: apiUrls.discountOverrides.notificationsAcknowledge.method,
            data: { id, ...(note ? { note } : {}) },
        })
    ).data;
}

export const useAcknowledgeDiscountOverrideNotification = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, note }: { id: string; note?: string }) =>
            acknowledgeDiscountOverrideNotification(id, note),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.security)] });
        },
    });
};
