import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls } from '..';
import { post } from '.';

// Field names not fixed by the backend handoff are read tolerantly, see `pick` / `listOf`.

const urls = apiUrls.accountingIntegration;

const DOCUMENTS_QUERY = 'accounting-reconciliation-documents';
const MAPPINGS_QUERY = 'accounting-reconciliation-mappings';
const OPENINGS_QUERY = 'accounting-reconciliation-openings';
const CHECKS_QUERY = 'accounting-reconciliation-checks';

export type Row = Record<string, unknown>;

export const isObject = (value: unknown): value is Row => !!value && typeof value === 'object' && !Array.isArray(value);

/** First non-empty value among the candidate keys. */
export const pick = (row: unknown, ...keys: string[]): unknown => {
    if (!isObject(row)) return undefined;
    for (const key of keys) {
        const value = row[key];
        if (value !== undefined && value !== null && value !== '') return value;
    }
    return undefined;
};

export const pickText = (row: unknown, ...keys: string[]) => {
    const value = pick(row, ...keys);
    return typeof value === 'string' || typeof value === 'number' ? String(value) : '';
};

export const listOf = (data: unknown): Row[] => {
    if (Array.isArray(data)) return data as Row[];
    const list = pick(data, 'rows', 'documents', 'items', 'mappings', 'openings', 'checks', 'results');
    return Array.isArray(list) ? (list as Row[]) : [];
};

// --------------------------------------- Documents ---------------------------------------

export const DOCUMENT_TYPES = [
    'INVOICE',
    'CREDIT_NOTE',
    'RECEIPT',
    'ALLOCATION',
    'ALLOCATION_REVERSAL',
    'Z_REPORT',
] as const;

export const DOCUMENT_PAGE_SIZE = 5;

export interface DocumentFilters {
    connectionId: string;
    billingCompanyId: string;
    dateFrom: string;
    dateTo: string;
    documentType?: string;
    sourceDocumentId?: string;
}

export const useGetDocumentReconciliation = (filters: DocumentFilters | null, offset: number) =>
    useQuery({
        queryKey: [DOCUMENTS_QUERY, filters, offset],
        queryFn: () =>
            post<unknown>(urls.reconciliation.documents.url, { ...filters, limit: DOCUMENT_PAGE_SIZE, offset }),
        enabled: !!filters,
        refetchOnWindowFocus: false,
    });

// --------------------------------------- Customer mappings ---------------------------------------

export const MAPPING_PAGE_SIZE = 25;

export const useGetEnabledMappings = (connectionId: string, offset: number) =>
    useQuery({
        queryKey: [MAPPINGS_QUERY, connectionId, offset],
        queryFn: () =>
            post<unknown>(urls.returns.customers.list.url, {
                connectionId,
                enabled: true,
                limit: MAPPING_PAGE_SIZE,
                offset,
            }),
        enabled: !!connectionId,
    });

// --------------------------------------- Opening balances ---------------------------------------

export const OPENING_PAGE_SIZE = 20;
export const OPENING_MAX_LINES = 500;

export interface OpeningPayload {
    connectionId: string;
    mappingId: string;
    cutoverDate: string;
    currency: string;
    invoices: { invoiceId: string; dueDate: string; amount: string }[];
    credits: { type: 'RECEIPT' | 'CREDIT_NOTE'; id: string; amount: string }[];
    reason: string;
    replacesId?: string;
}

export const useGetOpenings = (connectionId: string, mappingId: string, offset: number) =>
    useQuery({
        queryKey: [OPENINGS_QUERY, connectionId, mappingId, offset],
        queryFn: () =>
            post<unknown>(urls.reconciliation.openings.list.url, {
                connectionId,
                mappingId,
                limit: OPENING_PAGE_SIZE,
                offset,
            }),
        enabled: !!connectionId && !!mappingId,
        refetchOnWindowFocus: false,
    });

export const useSaveOpening = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: OpeningPayload) => post<unknown>(urls.reconciliation.openings.save.url, payload),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: [OPENINGS_QUERY] }),
    });
};

// --------------------------------------- Customer checks ---------------------------------------

export const CHECK_PAGE_SIZE = 20;

export const CHECK_STATUSES = [
    'MATCHED',
    'MISMATCH',
    'WAITING',
    'UNAVAILABLE',
    'INVALID_RESPONSE',
    'LOCAL_CONFLICT',
] as const;

export interface CheckFilters {
    connectionId: string;
    unresolvedOnly: boolean;
    mappingId?: string;
    asOf?: string;
    status?: string;
}

export const listChecks = (filters: CheckFilters, offset = 0) =>
    post<unknown>(urls.reconciliation.customers.list.url, { ...filters, limit: CHECK_PAGE_SIZE, offset });

export const useGetChecks = (filters: CheckFilters, offset: number) =>
    useQuery({
        queryKey: [CHECKS_QUERY, filters, offset],
        queryFn: () => listChecks(filters, offset),
        enabled: !!filters.connectionId,
    });

export const useRunCustomerCheck = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: { connectionId: string; mappingId: string; asOf: string }) =>
            post<unknown>(urls.reconciliation.customers.run.url, payload),
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [CHECKS_QUERY] });
        },
    });
};

/** Review only needs a note; sending `resolvedByRunId` as well resolves the discrepancy. */
export const useReviewCheck = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (payload: {
            connectionId: string;
            mappingId: string;
            runId: string;
            note: string;
            resolvedByRunId?: string;
        }) => post<unknown>(urls.reconciliation.customers.review.url, payload),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: [CHECKS_QUERY] }),
    });
};
