import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- IQ Export ---------------------------------------
//
// The backend owns the OTImport.txt contract and the depot PC folder rules. Company scope
// comes from the Company-Id header set by the shared axios interceptor; no companyId is
// sent in any body. Every JSON reply is { success, message, data }.

export interface IqExportProblemDetail {
    invoiceNumber?: string;
    itemId?: string;
    missing?: string[];
    [key: string]: unknown;
}

export type IqExportProblem = string | IqExportProblemDetail;

export interface IqExportPreviewRow {
    code?: string;
    qty?: string;
    account?: string;
    date?: string;
    documentReference?: string;
    [key: string]: unknown;
}

export interface IqExportPreviewData {
    businessDate?: string;
    invoiceCount?: number;
    rowCount?: number;
    errorCount?: number;
    errors?: IqExportProblem[];
    rows?: IqExportPreviewRow[];
}

export interface IqExportSettings {
    enabled?: boolean;
    exportFolder?: string | null;
    archiveFolder?: string | null;
    fileName?: string;
    runTime?: string;
    waitForPickup?: boolean;
    maxSyncLagMinutes?: number;
    lastExportedDate?: string | null;
}

export type IqExportSettingsUpdate = Partial<Omit<IqExportSettings, 'lastExportedDate'>>;

export interface IqExportRun {
    businessDate?: string;
    runTrigger?: string;
    status?: string;
    invoiceCount?: number;
    rowCount?: number;
    errorCount?: number;
    errors?: IqExportProblem[] | null;
    filePath?: string | null;
    message?: string | null;
    createdAt?: string;
}

export interface IqExportSendData {
    published?: string[] | null;
    blocked?: unknown;
    filePath?: string | null;
}

export interface IqExportEnvelope<T> {
    success?: boolean;
    message?: string;
    error?: string;
    data?: T;
    errors?: IqExportProblem[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
    value !== null && typeof value === 'object' && !Array.isArray(value);

export const normalizeIqExportProblems = (value: unknown): IqExportProblem[] => {
    if (!Array.isArray(value)) {
        if (isRecord(value)) {
            const nested = value.errors ?? value.problems;
            if (Array.isArray(nested)) return normalizeIqExportProblems(nested);
        }
        return [];
    }

    const problems: IqExportProblem[] = [];
    for (const item of value) {
        if (typeof item === 'string') {
            if (item.trim()) problems.push(item);
            continue;
        }
        if (isRecord(item)) {
            problems.push(item as IqExportProblemDetail);
            continue;
        }
        if (item !== null && item !== undefined) problems.push(String(item));
    }
    return problems;
};

export class IqExportApiError extends Error {
    readonly status?: number;
    readonly errors: IqExportProblem[];

    constructor(message: string, options?: { status?: number; errors?: unknown }) {
        super(message);
        this.name = 'IqExportApiError';
        this.status = options?.status;
        this.errors = normalizeIqExportProblems(options?.errors);
    }
}

type ErrorLike = {
    message?: unknown;
    response?: {
        status?: number;
        data?: unknown;
    };
};

const errorBody = (error: unknown): Record<string, unknown> | undefined =>
    isRecord((error as ErrorLike)?.response?.data)
        ? ((error as ErrorLike).response?.data as Record<string, unknown>)
        : undefined;

/** Shows the backend message unchanged, including the 403/400/409 wording. */
export const getIqExportErrorMessage = (error: unknown, fallback: string): string => {
    if (error instanceof IqExportApiError) return error.message || fallback;
    if (typeof error === 'string') return error.trim() || fallback;

    const body = errorBody(error);
    const bodyMessage = body?.message ?? body?.error;
    if (typeof bodyMessage === 'string' && bodyMessage.trim()) return bodyMessage.trim();

    const data = (error as ErrorLike)?.response?.data;
    if (typeof data === 'string' && data.trim()) return data.trim();

    const message = (error as ErrorLike)?.message;
    if (typeof message === 'string' && message.trim() && !/^Request failed with status code/i.test(message)) {
        return message.trim();
    }

    return fallback;
};

export const getIqExportErrors = (error: unknown): IqExportProblem[] => {
    if (error instanceof IqExportApiError) return error.errors;
    return normalizeIqExportProblems(errorBody(error)?.errors);
};

async function requestIqExport<T>(
    config: { url: string; method: 'get' | 'post'; data?: unknown; params?: Record<string, string> },
    fallback: string,
): Promise<IqExportEnvelope<T>> {
    try {
        const response = await axiosInstance({
            url: config.url,
            method: config.method,
            ...(config.data === undefined ? {} : { data: config.data }),
            ...(config.params === undefined ? {} : { params: config.params }),
        });
        const envelope = (response.data ?? {}) as IqExportEnvelope<T>;
        if (envelope.success === false) {
            throw new IqExportApiError(envelope.message || fallback, { errors: envelope.errors });
        }
        return envelope;
    } catch (error) {
        if (error instanceof IqExportApiError) throw error;
        const axiosError = error as ErrorLike;
        const body = axiosError.response?.data;
        const bodyRecord = isRecord(body) ? body : undefined;
        const message =
            (typeof bodyRecord?.message === 'string' && bodyRecord.message.trim()) ||
            (typeof body === 'string' && body.trim()) ||
            (typeof axiosError.message === 'string' ? axiosError.message.trim() : '') ||
            fallback;
        throw new IqExportApiError(message, {
            status: axiosError.response?.status,
            errors: bodyRecord?.errors,
        });
    }
}

const iqExportQueryKey = () => [getApiKey(apiUrls.iqExport) ?? 'iqExport'];

const invalidateIqExport = (queryClient: ReturnType<typeof useQueryClient>) =>
    queryClient.invalidateQueries({ queryKey: iqExportQueryKey() });

export const getIqExportSettings = async (): Promise<IqExportEnvelope<IqExportSettings>> =>
    await requestIqExport<IqExportSettings>(
        { url: apiUrls.iqExport.settingsGet.url, method: apiUrls.iqExport.settingsGet.method, data: {} },
        'Failed to load IQ export settings',
    );

export const useGetIqExportSettings = () =>
    useQuery({
        queryKey: [...iqExportQueryKey(), 'settings'],
        queryFn: getIqExportSettings,
        retry: false,
    });

export const updateIqExportSettings = async (payload: IqExportSettingsUpdate) =>
    await requestIqExport<IqExportSettings>(
        { url: apiUrls.iqExport.settingsUpdate.url, method: apiUrls.iqExport.settingsUpdate.method, data: payload },
        'Failed to save IQ export settings',
    );

export const useUpdateIqExportSettings = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateIqExportSettings,
        onSuccess: () => invalidateIqExport(queryClient),
    });
};

export const previewIqExport = async (date: string) =>
    await requestIqExport<IqExportPreviewData>(
        { url: apiUrls.iqExport.preview.url, method: apiUrls.iqExport.preview.method, data: { date } },
        'Failed to preview IQ export',
    );

export const useIqExportPreview = () => useMutation({ mutationFn: previewIqExport });

export const sendIqExport = async (date: string) =>
    await requestIqExport<IqExportSendData>(
        { url: apiUrls.iqExport.send.url, method: apiUrls.iqExport.send.method, data: { date } },
        'Failed to send IQ export',
    );

export const useSendIqExport = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: sendIqExport,
        onSuccess: () => invalidateIqExport(queryClient),
    });
};

export const getIqExportRuns = async (limit: number) =>
    await requestIqExport<IqExportRun[]>(
        { url: apiUrls.iqExport.runsAll.url, method: apiUrls.iqExport.runsAll.method, data: { limit } },
        'Failed to load IQ export history',
    );

export const useGetIqExportRuns = (limit = 30) =>
    useQuery({
        queryKey: [...iqExportQueryKey(), 'runs', limit],
        queryFn: async () => await getIqExportRuns(limit),
        retry: false,
    });

export const getIqExportChanges = async () =>
    await requestIqExport<IqExportRun[]>(
        { url: apiUrls.iqExport.changesAll.url, method: apiUrls.iqExport.changesAll.method, data: {} },
        'Failed to load changed IQ export days',
    );

export const useGetIqExportChanges = () =>
    useQuery({
        queryKey: [...iqExportQueryKey(), 'changes'],
        queryFn: getIqExportChanges,
        retry: false,
    });

const readBlobText = async (payload: unknown): Promise<string> => {
    if (typeof payload === 'string') return payload;
    if (payload && typeof (payload as Blob).text === 'function') return await (payload as Blob).text();
    if (typeof TextDecoder !== 'undefined' && (payload instanceof ArrayBuffer || ArrayBuffer.isView(payload))) {
        return new TextDecoder().decode(payload as ArrayBuffer);
    }
    return '';
};

const resolveDownloadFileName = (disposition: unknown, fallback: string): string => {
    if (typeof disposition !== 'string' || !/filename\*?=/i.test(disposition)) return fallback;
    const match = disposition.match(/filename\*?=(?:UTF-8'')?((['"]).*?\2|[^;\n]*)/i);
    const raw = match?.[1]?.replace(/['"]/g, '').trim();
    if (!raw) return fallback;
    try {
        return decodeURIComponent(raw);
    } catch {
        return raw;
    }
};

const parseJsonEnvelope = (text: string): IqExportEnvelope<unknown> | undefined => {
    if (!text.trim().startsWith('{')) return undefined;
    try {
        const parsed: unknown = JSON.parse(text);
        return isRecord(parsed) ? (parsed as IqExportEnvelope<unknown>) : undefined;
    } catch {
        return undefined;
    }
};

const saveDownloadedFile = (payload: unknown, text: string, fileName: string) => {
    const blob = payload instanceof Blob ? payload : new Blob([text], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(url);
};

/** Downloads OTImport.txt; JSON error blobs are surfaced, never written to disk. */
export const downloadIqExport = async (date: string): Promise<string> => {
    try {
        const response = await axiosInstance({
            url: apiUrls.iqExport.download.url,
            method: apiUrls.iqExport.download.method,
            params: { date },
            responseType: 'blob',
        });
        const payload: unknown = response.data;
        const contentType = String(
            response.headers?.['content-type'] ?? (payload instanceof Blob ? payload.type : '') ?? '',
        );
        const text = await readBlobText(payload);
        const envelope = parseJsonEnvelope(text);
        const isJsonResponse = /json/i.test(contentType) || !!envelope;

        if (isJsonResponse && (envelope?.success === false || envelope?.message || envelope?.errors)) {
            throw new IqExportApiError(envelope?.message || envelope?.error || text.trim() || 'Download failed', {
                status: response.status,
                errors: envelope?.errors,
            });
        }

        const fileName = resolveDownloadFileName(
            response.headers?.['content-disposition'],
            typeof envelope?.data === 'string' ? envelope.data : 'OTImport.txt',
        );
        saveDownloadedFile(payload, text, fileName);
        return fileName;
    } catch (error) {
        if (error instanceof IqExportApiError) throw error;
        const text = await readBlobText((error as ErrorLike)?.response?.data);
        const envelope = parseJsonEnvelope(text);
        const message = envelope?.message || getIqExportErrorMessage(error, 'Failed to download IQ export');
        throw new IqExportApiError(message, {
            status: (error as ErrorLike)?.response?.status,
            errors: envelope?.errors ?? getIqExportErrors(error),
        });
    }
};

export const useDownloadIqExport = () => useMutation({ mutationFn: downloadIqExport });
