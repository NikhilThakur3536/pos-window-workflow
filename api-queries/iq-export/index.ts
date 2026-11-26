import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- IQ Export ---------------------------------------
//
// The backend owns the OTImport_<company>.txt and RETAIL_OUTLETS_<company>.txt contracts
// and the depot PC folder rules. Settings are editable from the web, but a web server
// cannot see a PC folder; /send is only offered when the backend says the folder is local.
// Company scope comes from the Company-Id header set by the shared axios interceptor; no
// companyId is sent in any body. Every JSON reply is { success, message, data }.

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
    companyName?: string;
    [key: string]: unknown;
}

export interface IqExportPreviewDay {
    businessDate?: string;
    invoiceCount?: number;
    rowCount?: number;
    errorCount?: number;
}

export interface IqExportPreviewData {
    dateFrom?: string;
    dateTo?: string;
    companyName?: string;
    businessDate?: string;
    invoiceCount?: number;
    rowCount?: number;
    errorCount?: number;
    errors?: IqExportProblem[];
    /** Per-day counts returned by /preview; the FE only displays them. */
    days?: IqExportPreviewDay[];
    rows?: IqExportPreviewRow[];
}

export interface IqExportOutletsRow {
    account?: string;
    name?: string;
    companyName?: string;
}

export interface IqExportOutletsPreviewData {
    fileName?: string;
    rowCount?: number;
    errorCount?: number;
    errors?: IqExportProblem[];
    rows?: IqExportOutletsRow[];
}

export interface IqExportSettings {
    enabled?: boolean;
    exportFolder?: string | null;
    archiveFolder?: string | null;
    /** Base sales file name, e.g. OTImport.txt. */
    fileName?: string;
    /** Base outlets file name, e.g. RETAIL_OUTLETS.txt. */
    outletsFileName?: string;
    runTime?: string;
    waitForPickup?: boolean;
    maxSyncLagMinutes?: number;
    lastExportedDate?: string | null;
    // Computed by settings/get; never posted back.
    companyName?: string;
    exportFileName?: string;
    outletsExportFileName?: string;
    folderOnThisServer?: boolean;
}

export type IqExportSettingsUpdate = Partial<
    Omit<
        IqExportSettings,
        | 'lastExportedDate'
        | 'companyName'
        | 'exportFileName'
        | 'outletsExportFileName'
        | 'folderOnThisServer'
    >
>;

/** UI sends a range; Changed days keeps sending a single business day. */
export type IqExportDateInput = string | { dateFrom: string; dateTo: string };

const datePayload = (input: IqExportDateInput): Record<string, string> =>
    typeof input === 'string' ? { date: input } : { dateFrom: input.dateFrom, dateTo: input.dateTo };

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
    outletsFilePath?: string | null;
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

/**
 * Settings validation errors are shown inline next to the form. Suppress their toast so it
 * cannot sit over the Save button on short viewports; unexpected/server failures still toast.
 */
export const isIqExportValidationError = (error: unknown): boolean => {
    const status = error instanceof IqExportApiError ? error.status : undefined;
    if (status === 400 || status === 422) return true;

    const message = getIqExportErrorMessage(error, '');
    if (!message) return false;
    if (/^invalid\b/i.test(message)) return true;

    const fieldPattern =
        /^(?:enabled|export\s*folder|archive\s*folder|file\s*name|outlets?\s*file\s*name|run\s*time|wait\s*for\s*pickup|max\s*sync\s*lag(?:\s*\(minutes\)|\s*minutes)?|folder\s*on\s*this\s*server)(?!\w)/i;
    const validationPattern = /\b(?:must|should|required|cannot|can't|invalid|needs|expects)\b/i;
    return fieldPattern.test(message) && validationPattern.test(message);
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

export const previewIqExport = async (input: IqExportDateInput) =>
    await requestIqExport<IqExportPreviewData>(
        {
            url: apiUrls.iqExport.preview.url,
            method: apiUrls.iqExport.preview.method,
            data: datePayload(input),
        },
        'Failed to preview IQ export',
    );

export const useIqExportPreview = () => useMutation({ mutationFn: previewIqExport });

export const sendIqExport = async (input: IqExportDateInput) =>
    await requestIqExport<IqExportSendData>(
        {
            url: apiUrls.iqExport.send.url,
            method: apiUrls.iqExport.send.method,
            data: datePayload(input),
        },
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

export const previewIqExportOutlets = async () =>
    await requestIqExport<IqExportOutletsPreviewData>(
        { url: apiUrls.iqExport.outletsPreview.url, method: apiUrls.iqExport.outletsPreview.method, data: {} },
        'Failed to preview IQ outlets export',
    );

export const useIqExportOutletsPreview = () =>
    useQuery({
        queryKey: [...iqExportQueryKey(), 'outlets', 'preview'],
        queryFn: previewIqExportOutlets,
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

interface DownloadIqExportFileConfig {
    url: string;
    method: string;
    params?: Record<string, string>;
    fallbackFileName: string;
    fallbackMessage: string;
}

/** Saves a backend-authored file. JSON error blobs are surfaced, never written to disk. */
const downloadIqExportFile = async ({
    url,
    method,
    params,
    fallbackFileName,
    fallbackMessage,
}: DownloadIqExportFileConfig): Promise<string> => {
    try {
        const response = await axiosInstance({
            url,
            method,
            ...(params === undefined ? {} : { params }),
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

        // Content-Disposition carries the company-specific file name. The fallback is only
        // used by an older backend that omits the header.
        const fileName = resolveDownloadFileName(
            response.headers?.['content-disposition'],
            typeof envelope?.data === 'string' ? envelope.data : fallbackFileName,
        );
        saveDownloadedFile(payload, text, fileName);
        return fileName;
    } catch (error) {
        if (error instanceof IqExportApiError) throw error;
        const text = await readBlobText((error as ErrorLike)?.response?.data);
        const envelope = parseJsonEnvelope(text);
        const message = envelope?.message || getIqExportErrorMessage(error, fallbackMessage);
        throw new IqExportApiError(message, {
            status: (error as ErrorLike)?.response?.status,
            errors: envelope?.errors ?? getIqExportErrors(error),
        });
    }
};

/** Downloads the sales file for a date or date range. */
export const downloadIqExport = async (input: IqExportDateInput): Promise<string> =>
    await downloadIqExportFile({
        url: apiUrls.iqExport.download.url,
        method: apiUrls.iqExport.download.method,
        params: datePayload(input),
        fallbackFileName: 'OTImport.txt',
        fallbackMessage: 'Failed to download IQ export',
    });

export const useDownloadIqExport = () => useMutation({ mutationFn: downloadIqExport });

/** Downloads the outlets file for the selected company. */
export const downloadIqExportOutlets = async (): Promise<string> =>
    await downloadIqExportFile({
        url: apiUrls.iqExport.outletsDownload.url,
        method: apiUrls.iqExport.outletsDownload.method,
        fallbackFileName: 'RETAIL_OUTLETS.txt',
        fallbackMessage: 'Failed to download IQ outlets export',
    });

export const useDownloadIqExportOutlets = () => useMutation({ mutationFn: downloadIqExportOutlets });
