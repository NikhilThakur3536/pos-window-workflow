import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- GROUP PAYMENT ALLOCATION ---------------------------------------
//
// Group allocation applies customer receipts to an entire group of debtors in one
// action. Reverse / list / get endpoints round out the module. The allocate action
// may require a supervisor approval; when the security flow returns 428 resend with
// the approval token received after completing the approval.

// --------------------------------------- Types ---------------------------------------

export interface GroupAllocationEligibleReceipt {
    id: string;
    receiptNumber?: string;
    companyDebtorId?: string;
    debtorName?: string;
    accountNumber?: string;
    receiptDate?: string;
    amount?: number;
    unallocatedAmount?: number;
    currency?: string;
    [key: string]: unknown;
}

export interface GroupAllocationCandidateDebtor {
    id: string;
    debtorName?: string;
    accountNumber?: string;
    outstandingBalance?: number;
    [key: string]: unknown;
}

export interface GroupAllocationEligibleResponse {
    success: boolean;
    message?: string;
    data?: {
        receipts?: GroupAllocationEligibleReceipt[];
        debtors?: GroupAllocationCandidateDebtor[];
    };
}

export interface GroupAllocationRecord {
    id: string;
    allocationNumber?: string;
    companyDebtorId?: string;
    debtorName?: string;
    accountNumber?: string;
    receipts?: number;
    totalAllocated?: number;
    allocatedAt?: string;
    status?: string;
    reversedAt?: string | null;
    reversedBy?: string | null;
    reason?: string;
    createdAt?: string;
    [key: string]: unknown;
}

export interface GroupAllocationListFilterProps {
    search?: string;
    fromDate?: string;
    toDate?: string;
    status?: string;
    limit?: number;
    offset?: number;
}

export interface GroupAllocationListResponse {
    success: boolean;
    message?: string;
    data: {
        count: number;
        rows: GroupAllocationRecord[];
    };
}

export interface GroupAllocationDetail {
    id: string;
    allocationNumber?: string;
    companyDebtorId?: string;
    debtorName?: string;
    accountNumber?: string;
    allocatedAt?: string;
    allocatedBy?: string;
    status?: string;
    reason?: string;
    items?: Array<{
        receiptId?: string;
        receiptNumber?: string;
        allocatedAmount?: number;
        [key: string]: unknown;
    }>;
    [key: string]: unknown;
}

export interface AllocateInput {
    companyDebtorId?: string;
    receiptIds?: string[];
    amount?: number;
    allocateToAll?: boolean;
    reason?: string;
    approvalToken?: string;
}

export interface ReverseInput {
    allocationId: string;
    reason?: string;
    approvalToken?: string;
}

// --------------------------------------- Eligible ---------------------------------------

export async function getGroupAllocationEligible(
    props: { search?: string; companyDebtorId?: string; dateFrom?: string; dateTo?: string } = {},
): Promise<GroupAllocationEligibleResponse> {
    return (
        await axiosInstance({
            url: apiUrls.groupAllocation.eligible.url,
            method: apiUrls.groupAllocation.eligible.method,
            data: props,
        })
    ).data;
}

export const useGetGroupAllocationEligible = (props: { search?: string; companyDebtorId?: string } = {}) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.groupAllocation.eligible.url), props],
        queryFn: async () => await getGroupAllocationEligible(props),
    });
};

// --------------------------------------- Allocate ---------------------------------------

export async function allocateGroup(data: AllocateInput): Promise<{ success: boolean; message?: string; data?: GroupAllocationDetail }> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.groupAllocation.allocate.url,
            method: apiUrls.groupAllocation.allocate.method,
            data: payload,
            ...(approvalToken ? { headers: { 'X-Approval-Token': approvalToken } } : {}),
        })
    ).data;
}

export const useAllocateGroup = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: allocateGroup,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.groupAllocation)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtors)] });
        },
    });
};

// --------------------------------------- List ---------------------------------------

export async function getGroupAllocationList(
    props: GroupAllocationListFilterProps,
): Promise<GroupAllocationListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.groupAllocation.list.url,
            method: apiUrls.groupAllocation.list.method,
            data: props,
        })
    ).data;
}

export const useGetGroupAllocationList = (props: GroupAllocationListFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.groupAllocation.list.url), props],
        queryFn: async () => await getGroupAllocationList(props),
    });
};

// --------------------------------------- Get ---------------------------------------

export async function getGroupAllocation(id: string): Promise<{ success: boolean; message?: string; data?: GroupAllocationDetail }> {
    return (
        await axiosInstance({
            url: apiUrls.groupAllocation.get.url,
            method: apiUrls.groupAllocation.get.method,
            data: { id },
        })
    ).data;
}

export const useGetGroupAllocation = (id: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.groupAllocation.get.url), id],
        enabled: !!id,
        queryFn: async () => await getGroupAllocation(id as string),
    });
};

// --------------------------------------- Reverse ---------------------------------------

export async function reverseGroupAllocation(data: ReverseInput): Promise<{ success: boolean; message?: string; data?: GroupAllocationDetail }> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.groupAllocation.reverse.url,
            method: apiUrls.groupAllocation.reverse.method,
            data: payload,
            ...(approvalToken ? { headers: { 'X-Approval-Token': approvalToken } } : {}),
        })
    ).data;
}

export const useReverseGroupAllocation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: reverseGroupAllocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.groupAllocation)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtors)] });
        },
    });
};