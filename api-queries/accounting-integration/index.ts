import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AxiosError } from 'axios';
import { toast } from 'sonner';
import { apiUrls, axiosInstance } from '..';

const urls = apiUrls.accountingIntegration;

const KEYS_QUERY = 'accounting-integration-keys';
const CONNECTIONS_QUERY = 'accounting-integration-connections';
export const CONNECTION_MUTATION = 'accounting-integration-connection';

export type KeyPermission = 'products' | 'customerChanges';
export type ApiKeyStatus = 'ACTIVE' | 'EXPIRED' | 'REVOKED';

export interface AccountingApiKey {
    id: string;
    billingCompanyIds: string[];
    permissions: string[];
    status: ApiKeyStatus;
    expiresAt: string | null;
    lastUsedAt: string | null;
}

export interface AccountingKeysData {
    companyId: string;
    companies: { id: string; name: string }[];
    keys: AccountingApiKey[];
}

export interface ConnectionPayload {
    id?: string;
    billingCompanyId: string;
    targetDomainId: string;
    targetCompanyId: string;
    targetBranchId: string;
    currency: string;
    timeZone: string;
    cutoverDate: string;
    apiKey?: string;
    enabled: boolean;
    allowCredits: boolean;
    allowReceipts: boolean;
    allowAllocations: boolean;
    allowZReports: boolean;
    allowManualPackages: boolean;
}

export type AccountingConnection = Omit<ConnectionPayload, 'apiKey' | 'id'> & {
    id: string;
    unavailable?: boolean;
};

export interface AccountingConnectionsData {
    host: string | null;
    configured: boolean;
    automatic: boolean;
    connections: AccountingConnection[];
    fileIssuers: string[];
}

export interface ConnectionTestResult {
    ready: boolean;
    errors: string[];
    expiresAt: string | null;
    daysRemaining: number | null;
    warningDays: number | null;
}

async function post<T>(url: string, body: object = {}): Promise<T> {
    const response = (await axiosInstance.post(url, body)).data;
    if (response?.success === false) {
        throw new Error(response.message || response.error || 'Request failed');
    }
    return response.data;
}

export const getAccountingError = (error: unknown): string => {
    if (error instanceof AxiosError) {
        const data = error.response?.data;
        const message = data?.message || data?.error;
        if (typeof message === 'string') return message;
        if (typeof message?.message === 'string') return message.message;
    }
    return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
};

// --------------------------------------- POS API Keys ---------------------------------------

export const useGetAccountingKeys = (companyId: string) =>
    useQuery({
        queryKey: [KEYS_QUERY, companyId],
        queryFn: () => post<AccountingKeysData>(urls.keys.list.url),
    });

// The plain API key is returned only once, so it is never kept in the query cache (gcTime: 0).
function useKeyMutation<TVariables extends object, TData>(url: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (variables: TVariables) => post<TData>(url, variables),
        gcTime: 0,
        // Not awaited: a new key must be shown as soon as it arrives, not after the listing reloads.
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [KEYS_QUERY] });
        },
    });
}

export const useGenerateAccountingKey = () =>
    useKeyMutation<
        { billingCompanyIds: string[]; permissions: KeyPermission[]; expiresInDays: number },
        { apiKey: string }
    >(urls.keys.generate.url);

export const useRegenerateAccountingKey = () =>
    useKeyMutation<{ id: string; expiresInDays: number }, { apiKey: string }>(urls.keys.regenerate.url);

export const useRevokeAccountingKey = () => useKeyMutation<{ id: string }, unknown>(urls.keys.revoke.url);

// --------------------------------------- Connections ---------------------------------------

export const useGetAccountingConnections = (companyId: string) =>
    useQuery({
        queryKey: [CONNECTIONS_QUERY, companyId],
        queryFn: () => post<AccountingConnectionsData>(urls.connections.list.url),
    });

// Variables carry the financial API key, so these are also dropped from the cache immediately.
export const useTestAccountingConnection = () =>
    useMutation({
        mutationKey: [CONNECTION_MUTATION],
        mutationFn: (payload: ConnectionPayload) => post<ConnectionTestResult>(urls.connections.test.url, payload),
        gcTime: 0,
    });

export const useSaveAccountingConnection = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: [CONNECTION_MUTATION],
        mutationFn: (payload: ConnectionPayload) => post<unknown>(urls.connections.save.url, payload),
        gcTime: 0,
        onSuccess: () => {
            // Toast here: saving a new connection remounts the form, which drops its own callbacks.
            toast.success('Connection saved');
            return queryClient.invalidateQueries({ queryKey: [CONNECTIONS_QUERY] });
        },
    });
};

export const useDisableAccountingConnection = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationKey: [CONNECTION_MUTATION],
        mutationFn: (payload: { id: string }) => post<unknown>(urls.connections.disable.url, payload),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: [CONNECTIONS_QUERY] }),
    });
};
