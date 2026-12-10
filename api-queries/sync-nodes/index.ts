import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- Sync Nodes (backlog 3257) ---------------------------------------
//
// An offline PC is registered here with a node code. The PC uses that code to sync; a code
// that was never created here is refused by the cloud. Every call is a POST and company
// scope comes from the Company-Id header set by the axios interceptor — `companyId` is
// never part of a request body.

// Security action codes from the backend security-actions registry. The page is gated by
// module 90120 READ (SYNC_NODE_VIEW); these two actions gate the buttons inside it.
export const SYNC_NODE_ACTION_CODES = {
    VIEW: 'SYNC_NODE_VIEW',
    MANAGE: 'SYNC_NODE_MANAGE',
    FULL_SYNC: 'SYNC_NODE_FULL_SYNC',
} as const;

export const SYNC_NODE_TYPES = ['LOCAL_POS', 'LOCAL_WAREHOUSE'] as const;
export type SyncNodeType = (typeof SYNC_NODE_TYPES)[number];

export const SYNC_NODE_TYPE_LABELS: Record<SyncNodeType, string> = {
    LOCAL_POS: 'Local POS',
    LOCAL_WAREHOUSE: 'Local Warehouse',
};

// Full sync runs in the background: QUEUED -> RUNNING -> COMPLETED | FAILED.
export const SYNC_NODE_FULL_SYNC_STATUSES = ['QUEUED', 'RUNNING', 'COMPLETED', 'FAILED'] as const;
export type SyncNodeFullSyncStatus = (typeof SYNC_NODE_FULL_SYNC_STATUSES)[number];

export const isFullSyncInProgress = (status?: string | null): boolean => status === 'QUEUED' || status === 'RUNNING';

export interface SyncNode {
    id: string;
    nodeCode: string;
    nodeName: string;
    nodeType: SyncNodeType;
    companyId?: string;
    companyName?: string;
    domainId?: string;
    syncEnabled: boolean;
    online?: boolean;
    lastHeartbeatAt?: string | null;
    fullSyncStatus?: SyncNodeFullSyncStatus | string | null;
    fullSyncRequestedAt?: string | null;
    fullSyncCompletedAt?: string | null;
    fullSyncEventCount?: number | null;
    fullSyncError?: string | null;
    createdAt?: string;
    updatedAt?: string;
}

export interface SyncNodeListFilter {
    // Omitted = all. true = enabled only, false = disabled only.
    syncEnabled?: boolean;
    // Matches node code or node name on the server.
    search?: string;
}

export interface GetSyncNodesResponse {
    success?: boolean;
    message?: string;
    data?: {
        count?: number;
        rows?: SyncNode[];
    };
}

export const getSyncNodesRows = (res?: GetSyncNodesResponse): SyncNode[] =>
    Array.isArray(res?.data?.rows) ? res.data.rows : [];

export async function getSyncNodes(props: SyncNodeListFilter): Promise<GetSyncNodesResponse> {
    return (
        await axiosInstance({
            url: apiUrls.syncNodes.all.url,
            method: apiUrls.syncNodes.all.method,
            data: props,
        })
    ).data;
}

export const useGetSyncNodes = (props: SyncNodeListFilter) =>
    useQuery({
        queryKey: [getApiKey(apiUrls.syncNodes), 'all', props],
        queryFn: async () => await getSyncNodes(props),
    });

export interface GetSyncNodeResponse {
    success?: boolean;
    message?: string;
    data?: SyncNode | null;
}

export async function getSyncNode(id: string): Promise<GetSyncNodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.syncNodes.get.url,
            method: apiUrls.syncNodes.get.method,
            data: { id },
        })
    ).data;
}

// `pollWhileActive` keeps polling /get every 5s only while a full sync is QUEUED/RUNNING.
export const useGetSyncNode = (id: string | null, options?: { enabled?: boolean; pollWhileActive?: boolean }) =>
    useQuery({
        queryKey: [getApiKey(apiUrls.syncNodes), 'get', id],
        enabled: !!id && options?.enabled !== false,
        queryFn: async () => await getSyncNode(id as string),
        refetchInterval: options?.pollWhileActive
            ? (query) => {
                  const status = query.state.data?.data?.fullSyncStatus;
                  return isFullSyncInProgress(status) ? 5000 : false;
              }
            : false,
        refetchIntervalInBackground: false,
        refetchOnWindowFocus: false,
        retry: 1,
    });

// --------------------------------------- Validation ---------------------------------------

// Mirrors the create API. The FE uppercases as the user types; the API stores capitals.
const NODE_CODE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{2,49}$/;
const NODE_CODE_RULE =
    'nodeCode must be 3-50 characters: letters, digits, "_" or "-", starting with a letter or digit.';

const nodeNameSchema = z
    .string()
    .trim()
    .min(1, 'nodeName is required.')
    .max(150, 'nodeName must be at most 150 characters.');

export const syncNodeCreateSchema = z.object({
    nodeCode: z.string().trim().min(1, 'nodeCode is required.').regex(NODE_CODE_PATTERN, NODE_CODE_RULE),
    nodeName: nodeNameSchema,
    nodeType: z.enum(SYNC_NODE_TYPES),
    syncEnabled: z.boolean(),
});
export type SyncNodeCreateSchema = z.infer<typeof syncNodeCreateSchema>;

// Same editable fields without the code (read-only on edit) or the id.
export const syncNodeEditSchema = z.object({
    nodeName: nodeNameSchema,
    nodeType: z.enum(SYNC_NODE_TYPES),
    syncEnabled: z.boolean(),
});

// The update form validates all three editable fields, but only changed fields are sent.
export const syncNodeUpdateSchema = syncNodeEditSchema.extend({ id: z.string().min(1) });
export type SyncNodeUpdateSchema = z.infer<typeof syncNodeUpdateSchema>;

export interface SyncNodeUpdatePayload {
    id: string;
    nodeName?: string;
    nodeType?: SyncNodeType;
    syncEnabled?: boolean;
}

export interface MutateSyncNodeResponse {
    success?: boolean;
    message?: string;
    data?: SyncNode | null;
}

export async function createSyncNode(data: SyncNodeCreateSchema): Promise<MutateSyncNodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.syncNodes.create.url,
            method: apiUrls.syncNodes.create.method,
            data,
        })
    ).data;
}

export async function updateSyncNode(data: SyncNodeUpdatePayload): Promise<MutateSyncNodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.syncNodes.update.url,
            method: apiUrls.syncNodes.update.method,
            data,
        })
    ).data;
}

export async function requestFullSync(id: string): Promise<MutateSyncNodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.syncNodes.fullSync.url,
            method: apiUrls.syncNodes.fullSync.method,
            data: { id },
        })
    ).data;
}

const invalidateSyncNodes = (queryClient: ReturnType<typeof useQueryClient>) =>
    queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.syncNodes)] });

export const useCreateSyncNode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: SyncNodeCreateSchema) => createSyncNode(data),
        onSuccess: () => invalidateSyncNodes(queryClient),
    });
};

export const useUpdateSyncNode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: SyncNodeUpdatePayload) => updateSyncNode(data),
        onSuccess: () => invalidateSyncNodes(queryClient),
    });
};

export const useFullSyncNode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (id: string) => requestFullSync(id),
        onSuccess: () => invalidateSyncNodes(queryClient),
    });
};

// Show the API's message verbatim, including validation and permission messages.
export const syncNodeMessage = (error: unknown, fallback: string): string => {
    const data = (error as { response?: { data?: { message?: string } } })?.response?.data;
    return data?.message || (error as Error)?.message || fallback;
};
