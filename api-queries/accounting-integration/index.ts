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
    targetCompanyName?: string;
    targetBranchName?: string;
};

export interface AccountingDestination {
    targetDomainId: string;
    targetCompanyId: string;
    targetCompanyName: string;
    targetBranchId: string;
    targetBranchName: string;
    currency: string;
}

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

export async function post<T>(url: string, body: object = {}): Promise<T> {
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
export const useDiscoverAccountingDestination = () =>
    useMutation({
        mutationKey: [CONNECTION_MUTATION],
        mutationFn: (payload: { billingCompanyId: string; apiKey: string }) =>
            post<AccountingDestination>(urls.connections.discover.url, payload),
        gcTime: 0,
    });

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

// --------------------------------------- Return API Keys (POS -> Accounting reverse integration) ---------------------------------------

export const RETURN_KEY_TYPES = [
    'RECEIPT',
    'ADJUSTMENT',
    'REVERSAL',
    'ALLOCATION',
    'ALLOCATION_REVERSAL',
] as const;

export type ReturnKeyType = (typeof RETURN_KEY_TYPES)[number];

export interface AccountingReturnApiKey {
    id: string;
    permissions?: ReturnKeyType[] | string[];
    types?: ReturnKeyType[] | string[];
    status: ApiKeyStatus | string;
    expiresAt?: string | null;
    createdAt?: string | null;
    lastUsedAt?: string | null;
}

export interface ReturnKeysListData {
    rows?: AccountingReturnApiKey[];
    keys?: AccountingReturnApiKey[];
    count?: number;
}

const RETURN_KEYS_QUERY = 'accounting-integration-return-keys';

export const useGetAccountingReturnKeys = (connectionId: string, limit = 25, offset = 0) =>
    useQuery({
        queryKey: [RETURN_KEYS_QUERY, connectionId, limit, offset],
        queryFn: () =>
            post<ReturnKeysListData | AccountingReturnApiKey[]>(urls.returns.keys.list.url, {
                connectionId,
                limit,
                offset,
            }),
        enabled: !!connectionId,
    });

function useReturnKeyMutation<TVariables extends object, TData>(url: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (variables: TVariables) => post<TData>(url, variables),
        gcTime: 0,
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [RETURN_KEYS_QUERY] });
        },
    });
}

export const useGenerateAccountingReturnKey = () =>
    useReturnKeyMutation<{ connectionId: string; types: ReturnKeyType[]; expiresInDays: number }, { apiKey: string }>(
        urls.returns.keys.generate.url,
    );

export const useRegenerateAccountingReturnKey = () =>
    useReturnKeyMutation<{ connectionId: string; id: string; expiresInDays: number }, { apiKey: string }>(
        urls.returns.keys.regenerate.url,
    );

export const useRevokeAccountingReturnKey = () =>
    useReturnKeyMutation<{ connectionId: string; id: string }, unknown>(urls.returns.keys.revoke.url);

// --------------------------------------- Customer Mapping ---------------------------------------

export interface AccountingCustomerMapping {
    id: string;
    companyDebtorId?: string;
    accountingCustomerId?: string;
    debtorName?: string;
    debtorCode?: string;
    accountingCustomerName?: string;
    status?: string;
    enabled?: boolean;
    createdAt?: string | null;
}

export interface CustomerMappingsListData {
    rows?: AccountingCustomerMapping[];
    mappings?: AccountingCustomerMapping[];
    count?: number;
}

const RETURN_CUSTOMERS_QUERY = 'accounting-integration-return-customers';

export const useGetAccountingCustomerMappings = (connectionId: string, limit = 25, offset = 0) =>
    useQuery({
        queryKey: [RETURN_CUSTOMERS_QUERY, connectionId, limit, offset],
        queryFn: () =>
            post<CustomerMappingsListData | AccountingCustomerMapping[]>(urls.returns.customers.list.url, {
                connectionId,
                limit,
                offset,
            }),
        enabled: !!connectionId,
    });

export const useSaveAccountingCustomerMapping = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: {
            connectionId: string;
            mappings: { companyDebtorId: string; accountingCustomerId: string }[];
        }) => post<unknown>(urls.returns.customers.save.url, payload),
        onSuccess: () => {
            toast.success('Customer mapping saved');
            return queryClient.invalidateQueries({ queryKey: [RETURN_CUSTOMERS_QUERY] });
        },
        onError: (error) => toast.error(getAccountingError(error)),
    });
};

export const useDisableAccountingCustomerMapping = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: { connectionId: string; id: string }) =>
            post<unknown>(urls.returns.customers.disable.url, payload),
        onSuccess: () => {
            toast.success('Customer mapping disabled');
            return queryClient.invalidateQueries({ queryKey: [RETURN_CUSTOMERS_QUERY] });
        },
        onError: (error) => toast.error(getAccountingError(error)),
    });
};

// --------------------------------------- Incoming Transaction History ---------------------------------------

export interface AccountingReference {
    id?: string;
    documentNumber?: string;
    referenceNumber?: string;
    documentNo?: string;
    type?: string;
    transactionType?: string;
    amount?: number | string | null;
    totalAmount?: number | string | null;
    date?: string | null;
    transactionDate?: string | null;
    createdAt?: string | null;
    status?: string;
    postingStatus?: string;
    [key: string]: unknown;
}

export interface ReferencesListData {
    rows?: AccountingReference[];
    references?: AccountingReference[];
    count?: number;
}

const REFERENCES_QUERY = 'accounting-integration-references';

export const useGetAccountingReferences = (limit = 20, offset = 0, enabled = true) =>
    useQuery({
        queryKey: [REFERENCES_QUERY, limit, offset],
        queryFn: () => post<ReferencesListData | AccountingReference[]>(urls.references.list.url, { limit, offset }),
        enabled,
    });

