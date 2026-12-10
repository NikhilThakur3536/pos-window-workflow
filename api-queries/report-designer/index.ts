import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { axiosInstance, apiUrls } from '..';
import { getApiKey } from '@/utils/helpers';
import { toast } from 'sonner';

// ------------------------------- TYPES -----------------------------
export type ReportTemplateStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | string;
// Preserve every status the backend returns verbatim (including SUPERSEDED).
export type ReportVersionStatus = 'DRAFT' | 'PUBLISHED' | 'SUPERSEDED' | string;
export type ExportFormat = 'pdf' | 'xlsx' | 'csv';
export type FieldType = 'string' | 'number' | 'boolean' | 'date' | string;
export type SortDirection = 'ASC' | 'DESC';

export interface ReportDataSourceSummary {
    id: string; // Logical id returned by BE (e.g. "STOCK")
    name: string; // Display label
    description?: string;
    [key: string]: any;
}

export interface ReportField {
    id: string; // Field identifier
    name: string; // Display label
    type: FieldType;
    nullable?: boolean;
    sortable?: boolean;
    filterable?: boolean;
    aggregations?: string[];
    [key: string]: any;
}

export interface ReportDataSourceDetail {
    dataSource: ReportDataSourceSummary;
    fields: ReportField[];
}

export interface ReportPageMargins {
    top: number;
    right: number;
    bottom: number;
    left: number;
}

export interface ReportPageConfig {
    size: 'A4' | 'Letter' | 'Legal' | string;
    orientation: 'portrait' | 'landscape';
    /** Explicit custom paper width in mm. Takes precedence over `size`/`orientation`. */
    width?: number;
    /** Explicit custom paper height in mm. Takes precedence over `size`/`orientation`. */
    height?: number;
    /** Preferred margin key in the current backend contract. */
    margin?: ReportPageMargins;
    /** Legacy alias still present on older revisions. */
    margins?: ReportPageMargins;
    maxRowsPerPage?: number;
}

export interface ReportDefinitionDataSource {
    id: string; // Logical binding name inside template (e.g. "stock")
    sourceId: string; // Logical source returned by BE (e.g. "STOCK")
}

export type ReportExpressionType = 'function' | 'field' | 'literal' | 'binary';

export interface ReportExpression {
    type: ReportExpressionType;
    name?: 'SUM' | 'AVG' | 'COUNT' | 'MIN' | 'MAX' | 'ROUND' | 'IF' | string;
    field?: string;
    value?: any;
    args?: ReportExpression[];
    /** Binary expression operator, e.g. "*", "+", "-", "/". */
    operator?: string;
    /** Left operand of a binary expression. */
    left?: ReportExpression;
    /** Right operand of a binary expression. */
    right?: ReportExpression;
}

export interface ReportTableColumnStyle {
    alignment?: 'left' | 'center' | 'right';
    bold?: boolean;
    italic?: boolean;
    fontSize?: number;
    [key: string]: any;
}

export interface ReportTableColumn {
    id: string;
    header: string;
    field: string;
    width: number;
    /** Display-only numeric format (e.g. "0.00", "currency"). */
    displayFormat?: string;
    style?: ReportTableColumnStyle;
    [key: string]: any;
}

export interface ReportElement {
    id: string;
    type: 'text' | 'field' | 'table' | 'image' | 'line' | 'rectangle' | 'expression';
    text?: string;
    field?: string; // e.g. "stock.description"
    expression?: ReportExpression;
    x: number; // in mm
    y: number; // in mm
    width: number; // in mm
    height: number; // in mm
    fontSize?: number; // in pt
    bold?: boolean;
    italic?: boolean;
    alignment?: 'left' | 'center' | 'right';
    border?: boolean;
    wordWrap?: boolean;
    visibility?: boolean;
    printable?: boolean;
    displayFormat?: string;
    /** Embedded PNG/JPEG/WebP data URL (<750KB). Preferred key for new images. */
    src?: string;
    /** Legacy embedded image key. Still supported when reading older revisions. */
    imageData?: string; // embedded PNG/JPEG/WebP data URL (<750KB)
    columns?: ReportTableColumn[];
    [key: string]: any;
}

export interface ReportBand {
    id: string;
    type:
        | 'reportHeader'
        | 'pageHeader'
        | 'columnHeader'
        | 'groupHeader'
        | 'masterData'
        | 'groupFooter'
        | 'columnFooter'
        | 'pageFooter'
        | 'reportSummary';
    height: number; // in mm
    dataSourceId?: string; // e.g. "stock" for masterData
    /** Identifies which declared group a groupHeader/groupFooter band belongs to. */
    groupField?: string;
    elements: ReportElement[];
    [key: string]: any;
}

export interface ReportFilter {
    id: string;
    field: string;
    operator: string;
    /**
     * Either a direct literal value (string/number/boolean/date/array/null) or a
     * parameter reference `{ parameter: 'id' }`. Literals must never be wrapped in
     * `{ literal: ... }`.
     */
    value?: any;
}

export interface ReportSort {
    field: string;
    direction: 'ASC' | 'DESC';
}

export interface ReportGroup {
    field: string;
    direction?: 'ASC' | 'DESC';
}

export interface ReportParameter {
    id: string;
    type: 'string' | 'number' | 'boolean' | 'date';
    required: boolean;
    defaultValue?: any;
}

export interface ReportDefinition {
    schemaVersion: number;
    page: ReportPageConfig;
    dataSources: ReportDefinitionDataSource[];
    bands: ReportBand[];
    elements: ReportElement[];
    filters: ReportFilter[];
    sorting: ReportSort[];
    groups: ReportGroup[];
    parameters: ReportParameter[];
    [key: string]: any;
}

export interface ReportAuthorRef {
    id?: string;
    name?: string;
    staffNumber?: number | string;
    [key: string]: any;
}

export interface ReportTemplateVersion {
    id: string;
    reportTemplateId?: string;
    version: number;
    schemaVersion?: number;
    definitionJson: ReportDefinition;
    status: ReportVersionStatus;
    createdBy?: string;
    createdByName?: string;
    createdByDetails?: ReportAuthorRef;
    publishedBy?: string;
    publishedByName?: string;
    publishedByDetails?: ReportAuthorRef;
    createdAt?: string;
    publishedAt?: string;
    [key: string]: any;
}

export interface ReportVersionSummary {
    id: string;
    version: number;
    status: ReportVersionStatus;
    [key: string]: any;
}

export interface ReportTemplate {
    id: string;
    companyId?: string;
    domainId?: string;
    name: string;
    code?: string;
    description?: string;
    status: ReportTemplateStatus;
    currentVersionId?: string;
    publishedVersionId?: string;
    currentRevision?: number;
    publishedRevision?: number;
    /** Summary of the current (mode-selected) revision. */
    currentVersionSummary?: ReportVersionSummary | null;
    /** Summary of the published revision. Null means nothing is published yet. */
    publishedVersionSummary?: ReportVersionSummary | null;
    currentVersion?: ReportTemplateVersion;
    publishedVersion?: ReportTemplateVersion;
    createdBy?: string;
    updatedBy?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: any;
}

export interface ReportTemplatePagination {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
}

export type ReportTemplateFilterProps = {
    page?: number;
    pageSize?: number;
    search?: string;
    status?: ReportTemplateStatus;
};

export interface ReportCapabilities {
    elementTypes: string[];
    bandTypes: string[];
    filterOperators: string[];
    controlledFunctions: string[];
    coordinateUnits: string[];
    exportFormats: string[];
    safetyLimits: {
        maxDataSources: number;
        minPreviewRows: number;
        maxPreviewRows: number;
        maxTotalRows: number;
        maxTableColumns: number;
        maxTemplateSizeBytes: number;
        maxImageSizeBytes: number;
    };
}

export const DEFAULT_CAPABILITIES: ReportCapabilities = {
    elementTypes: ['text', 'field', 'table', 'image', 'line', 'rectangle', 'expression'],
    bandTypes: [
        'reportHeader',
        'pageHeader',
        'columnHeader',
        'groupHeader',
        'masterData',
        'groupFooter',
        'columnFooter',
        'pageFooter',
        'reportSummary',
    ],
    filterOperators: ['=', '!=', '>', '<', '>=', '<=', 'IN', 'NOT_IN', 'CONTAINS', 'BETWEEN', 'IS_NULL', 'IS_NOT_NULL'],
    controlledFunctions: ['SUM', 'AVG', 'COUNT', 'MIN', 'MAX', 'ROUND', 'IF'],
    coordinateUnits: ['mm', 'pt'],
    exportFormats: ['pdf', 'xlsx', 'csv'],
    safetyLimits: {
        maxDataSources: 8,
        minPreviewRows: 1,
        maxPreviewRows: 500,
        maxTotalRows: 10000,
        maxTableColumns: 50,
        maxTemplateSizeBytes: 1048576,
        maxImageSizeBytes: 768000,
    },
};

// ---------- Responses ----------
export interface ListDataSourcesResponse {
    success?: boolean;
    data: ReportDataSourceSummary[];
    message?: string;
}

export interface GetDataSourceResponse {
    success?: boolean;
    data: ReportDataSourceDetail;
    message?: string;
}

export interface AvailableDataSourcesResponse {
    success?: boolean;
    data: { dataSources?: ReportDataSourceSummary[] } | ReportDataSourceSummary[];
    message?: string;
}

export interface GetTemplatesResponse {
    success?: boolean;
    data?: {
        rows: ReportTemplate[];
        /** Total matching rows (BE list contract). */
        count?: number;
        limit?: number;
        offset?: number;
        pagination?: ReportTemplatePagination;
    } | ReportTemplate[];
    message?: string;
}

export interface GetTemplateResponse {
    success?: boolean;
    data?: ReportTemplate & {
        currentVersion?: ReportTemplateVersion;
        publishedVersion?: ReportTemplateVersion;
    };
    message?: string;
}

export interface GetVersionsResponse {
    success?: boolean;
    data?: ReportTemplateVersion[] | {
        rows: ReportTemplateVersion[];
        count: number;
    };
    message?: string;
}

export interface ReportPreviewColumn {
    /** Exact binding key used to read the value from a preview row. */
    key: string;
    /** Display label; may be a friendly metadata name. */
    label?: string;
    field?: string;
    [key: string]: any;
}

export interface ReportDataPreview {
    columns: ReportPreviewColumn[];
    rows: Record<string, any>[];
}

export interface ReportExecutionResult {
    report?: {
        id: string;
        name: string;
        versionId?: string;
        mode?: 'DRAFT' | 'PUBLISHED';
    };
    definition?: ReportDefinition;
    /** Explicit preview projection: the columns and rows the backend selected. */
    dataPreview?: ReportDataPreview;
    rows?: Record<string, any>[];
    rendered?: {
        page?: any;
        pages?: any[];
        bands?: any[];
        totals?: Record<string, any>;
    };
    pagination?: {
        totalRows: number;
        hasMore: boolean;
        limit?: number;
        offset?: number;
    };
    limits?: Record<string, any>;
}

export interface PreviewExportResponse {
    success?: boolean;
    data?: ReportExecutionResult;
    message?: string;
}

// --------------------------------------- CAPABILITIES ---------------------------------------
export const getReportCapabilitiesFn = async (): Promise<ReportCapabilities> => {
    try {
        const response = await axiosInstance({
            url: apiUrls.companyReports.capabilities.url,
            method: apiUrls.companyReports.capabilities.method,
        });
        return response.data?.data ?? response.data ?? DEFAULT_CAPABILITIES;
    } catch {
        return DEFAULT_CAPABILITIES;
    }
};

export const useReportCapabilities = () => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyReports.capabilities)],
        queryFn: getReportCapabilitiesFn,
        staleTime: 5 * 60_000,
        placeholderData: DEFAULT_CAPABILITIES,
    });
};

// --------------------------------------- LIST DATA SOURCES ---------------------------------------
export const listReportDataSourcesFn = async (): Promise<ListDataSourcesResponse> => {
    const response = await axiosInstance({
        url: apiUrls.companyReports.listDataSources.url,
        method: apiUrls.companyReports.listDataSources.method,
    });
    const raw = response.data;
    const items = Array.isArray(raw?.data) ? raw.data : Array.isArray(raw) ? raw : raw?.dataSources ?? [];
    return { success: true, data: items };
};

export const useListReportDataSources = (enabled: boolean = true) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyReports.listDataSources)],
        queryFn: listReportDataSourcesFn,
        enabled,
        staleTime: 60_000,
    });
};

// --------------------------------------- GET DATA SOURCE + FIELDS ---------------------------------------
export const getReportDataSourceFn = async (id: string): Promise<GetDataSourceResponse> => {
    const response = await axiosInstance({
        url: apiUrls.companyReports.getDataSource.url + encodeURIComponent(id),
        method: apiUrls.companyReports.getDataSource.method,
    });
    const raw = response.data?.data ?? response.data;
    return {
        success: true,
        data: {
            dataSource: raw?.dataSource ?? { id, name: id },
            fields: Array.isArray(raw?.fields) ? raw.fields : [],
        },
    };
};

export const useGetReportDataSource = (id?: string, enabled: boolean = true) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyReports.getDataSource), id],
        queryFn: () => getReportDataSourceFn(id!),
        enabled: enabled && !!id,
        // Field metadata is refreshed on every mount/refetch so newly deployed numeric
        // types are picked up instead of being served from a stale cache.
        staleTime: 0,
    });
};

// --------------------------------------- AVAILABLE RELATED DATA SOURCES ---------------------------------------
export interface AvailableDataSourcesPayload {
    selectedDataSources: string[];
}

export const getAvailableDataSourcesFn = async (
    data: AvailableDataSourcesPayload
): Promise<AvailableDataSourcesResponse> => {
    const response = await axiosInstance({
        url: apiUrls.companyReports.availableDataSources.url,
        method: apiUrls.companyReports.availableDataSources.method,
        data,
    });
    return response.data;
};

export const useGetAvailableDataSources = () => {
    return useMutation({
        mutationFn: getAvailableDataSourcesFn,
    });
};

// --------------------------------------- LIST TEMPLATES ---------------------------------------
export const listReportTemplatesFn = async (
    props?: ReportTemplateFilterProps
): Promise<GetTemplatesResponse> => {
    // The report templates list endpoint uses page/pageSize pagination and returns
    // `data.rows` with `data.count` (or `data.pagination`) for the total.
    const page = props?.page ?? 1;
    const pageSize = props?.pageSize ?? 25;
    const params = {
        page,
        pageSize,
        ...(props?.search ? { search: props.search } : {}),
        ...(props?.status ? { status: props.status } : {}),
    };
    const response = await axiosInstance({
        url: apiUrls.companyReports.listTemplates.url,
        method: apiUrls.companyReports.listTemplates.method,
        params,
    });
    return response.data;
};

export const useListReportTemplates = (
    enabled: boolean = true,
    props?: ReportTemplateFilterProps
) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyReports.listTemplates), props],
        queryFn: () => listReportTemplatesFn(props),
        enabled,
    });
};

// --------------------------------------- CREATE TEMPLATE ---------------------------------------
export interface CreateReportTemplatePayload {
    name: string;
    code?: string;
    description?: string;
    definitionJson: ReportDefinition;
}

export interface CreateReportTemplateResponse {
    success?: boolean;
    data?: ReportTemplate;
    message?: string;
}

export const createReportTemplateFn = async (
    data: CreateReportTemplatePayload
): Promise<CreateReportTemplateResponse> => {
    const response = await axiosInstance({
        url: apiUrls.companyReports.createTemplate.url,
        method: apiUrls.companyReports.createTemplate.method,
        data,
    });
    return response.data;
};

export const useCreateReportTemplate = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createReportTemplateFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyReports.listTemplates)] });
        },
    });
};

// --------------------------------------- GET TEMPLATE ---------------------------------------
export const getReportTemplateFn = async (
    id: string,
    mode?: 'DRAFT' | 'PUBLISHED'
): Promise<GetTemplateResponse> => {
    const url = `${apiUrls.companyReports.getTemplate.url}${encodeURIComponent(id)}${
        mode ? `?mode=${mode}` : ''
    }`;
    const response = await axiosInstance({
        url,
        method: apiUrls.companyReports.getTemplate.method,
    });
    return response.data;
};

export const useGetReportTemplate = (
    id?: string,
    mode?: 'DRAFT' | 'PUBLISHED',
    enabled: boolean = true
) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyReports.getTemplate), id, mode],
        queryFn: () => getReportTemplateFn(id!, mode),
        enabled: enabled && !!id,
    });
};

// --------------------------------------- UPDATE TEMPLATE ---------------------------------------
export interface UpdateReportTemplatePayload {
    templateId: string;
    name: string;
    description?: string;
    expectedCurrentVersionId?: string;
    definitionJson: ReportDefinition;
}

export const updateReportTemplateFn = async (
    data: UpdateReportTemplatePayload
): Promise<GetTemplateResponse> => {
    const { templateId, ...payload } = data;
    const response = await axiosInstance({
        url: apiUrls.companyReports.updateTemplate.url + encodeURIComponent(templateId),
        method: apiUrls.companyReports.updateTemplate.method,
        data: payload,
    });
    return response.data;
};

export const useUpdateReportTemplate = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateReportTemplateFn,
        onSuccess: (data, variables) => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyReports.listTemplates)] });
            queryClient.invalidateQueries({
                queryKey: [getApiKey(apiUrls.companyReports.getTemplate), variables.templateId],
            });
            queryClient.invalidateQueries({
                queryKey: [getApiKey(apiUrls.companyReports.listVersions), variables.templateId],
            });
        },
    });
};

// --------------------------------------- DELETE TEMPLATE ---------------------------------------
export const deleteReportTemplateFn = async (id: string) => {
    const response = await axiosInstance({
        url: apiUrls.companyReports.deleteTemplate.url + encodeURIComponent(id),
        method: apiUrls.companyReports.deleteTemplate.method,
    });
    return response.data;
};

export const useDeleteReportTemplate = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteReportTemplateFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyReports.listTemplates)] });
        },
    });
};

// --------------------------------------- VERSION HISTORY ---------------------------------------
export const listReportTemplateVersionsFn = async (id: string): Promise<GetVersionsResponse> => {
    const response = await axiosInstance({
        url: `${apiUrls.companyReports.listVersions.url}${encodeURIComponent(id)}/versions`,
        method: apiUrls.companyReports.listVersions.method,
    });
    return response.data;
};

export const useListReportTemplateVersions = (id?: string, enabled: boolean = true) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyReports.listVersions), id],
        queryFn: () => listReportTemplateVersionsFn(id!),
        enabled: enabled && !!id,
    });
};

// --------------------------------------- PUBLISH ---------------------------------------
export interface PublishReportTemplatePayload {
    templateId: string;
    versionId: string;
    expectedCurrentVersionId: string;
}

export const publishReportTemplateFn = async (
    data: PublishReportTemplatePayload
): Promise<GetTemplateResponse> => {
    const { templateId, ...payload } = data;
    const response = await axiosInstance({
        url: `${apiUrls.companyReports.publishTemplate.url}${encodeURIComponent(templateId)}/publish`,
        method: apiUrls.companyReports.publishTemplate.method,
        data: payload,
    });
    return response.data;
};

export const usePublishReportTemplate = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: publishReportTemplateFn,
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyReports.listTemplates)] });
            queryClient.invalidateQueries({
                queryKey: [getApiKey(apiUrls.companyReports.getTemplate), variables.templateId],
            });
            queryClient.invalidateQueries({
                queryKey: [getApiKey(apiUrls.companyReports.listVersions), variables.templateId],
            });
        },
    });
};

// --------------------------------------- ROLLBACK ---------------------------------------
export interface RollbackReportTemplatePayload {
    templateId: string;
    versionId: string;
    expectedCurrentVersionId: string;
}

export const rollbackReportTemplateFn = async (
    data: RollbackReportTemplatePayload
): Promise<GetTemplateResponse> => {
    const { templateId, ...payload } = data;
    const response = await axiosInstance({
        url: `${apiUrls.companyReports.rollbackTemplate.url}${encodeURIComponent(templateId)}/rollback`,
        method: apiUrls.companyReports.rollbackTemplate.method,
        data: payload,
    });
    return response.data;
};

export const useRollbackReportTemplate = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: rollbackReportTemplateFn,
        onSuccess: (_, variables) => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyReports.listTemplates)] });
            queryClient.invalidateQueries({
                queryKey: [getApiKey(apiUrls.companyReports.getTemplate), variables.templateId],
            });
            queryClient.invalidateQueries({
                queryKey: [getApiKey(apiUrls.companyReports.listVersions), variables.templateId],
            });
        },
    });
};

// --------------------------------------- DESIGNER PREVIEW (BEFORE SAVING) ---------------------------------------
export interface DesignerPreviewPayload {
    definitionJson: ReportDefinition;
    parameters?: Record<string, any>;
    /**
     * Runtime filter overrides keyed by the filter's declared id. The backend merges
     * these over the literal values in `definitionJson`, so preview and export always
     * run against the same effective criteria.
     */
    filters?: Record<string, any>;
    limit?: number;
    offset?: number;
}

export const designerPreviewFn = async (
    data: DesignerPreviewPayload
): Promise<PreviewExportResponse> => {
    const response = await axiosInstance({
        url: apiUrls.companyReports.designerPreview.url,
        method: apiUrls.companyReports.designerPreview.method,
        data,
    });
    return response.data;
};

export const useDesignerPreview = () => {
    return useMutation({
        mutationFn: designerPreviewFn,
    });
};

// --------------------------------------- PREVIEW SAVED DRAFT OR PUBLISHED REPORT ---------------------------------------
export interface PreviewReportTemplatePayload {
    templateId: string;
    mode?: 'DRAFT' | 'PUBLISHED';
    versionId?: string;
    parameters?: Record<string, any>;
    filters?: Record<string, any>;
    limit?: number;
    offset?: number;
}

export const previewReportTemplateFn = async (
    data: PreviewReportTemplatePayload
): Promise<PreviewExportResponse> => {
    const { templateId, ...payload } = data;
    const response = await axiosInstance({
        url: `${apiUrls.companyReports.previewTemplate.url}${encodeURIComponent(templateId)}/preview`,
        method: apiUrls.companyReports.previewTemplate.method,
        data: payload,
    });
    return response.data;
};

export const usePreviewReportTemplate = () => {
    return useMutation({
        mutationFn: previewReportTemplateFn,
    });
};

// --------------------------------------- RUN PUBLISHED REPORT ---------------------------------------
export interface RunReportTemplatePayload {
    templateId: string;
    parameters?: Record<string, any>;
    filters?: Record<string, any>;
    limit?: number;
    offset?: number;
}

export const runReportTemplateFn = async (
    data: RunReportTemplatePayload
): Promise<PreviewExportResponse> => {
    const { templateId, ...payload } = data;
    const response = await axiosInstance({
        url: `${apiUrls.companyReports.runTemplate.url}${encodeURIComponent(templateId)}/run`,
        method: apiUrls.companyReports.runTemplate.method,
        data: payload,
    });
    return response.data;
};

export const useRunReportTemplate = () => {
    return useMutation({
        mutationFn: runReportTemplateFn,
    });
};

// --------------------------------------- EXPORT FILE DOWNLOAD HELPERS ---------------------------------------
export interface ExportReportOptions {
    templateId: string;
    format: ExportFormat;
    parameters?: Record<string, any>;
    filters?: Record<string, any>;
    mode?: 'DRAFT' | 'PUBLISHED';
    versionId?: string;
    fileName?: string;
}

export interface DesignerExportOptions {
    /** The exact unsaved canvas definition. */
    definitionJson: ReportDefinition;
    /** Report name used by the backend for the generated file. */
    name?: string;
    format: ExportFormat;
    parameters?: Record<string, any>;
    filters?: Record<string, any>;
    fileName?: string;
}

const EXPORT_MIME_TYPES: Record<string, string> = {
    pdf: 'application/pdf',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    csv: 'text/csv;charset=utf-8',
};

const EXPORT_EXTENSIONS: Record<string, string> = {
    pdf: 'pdf',
    xlsx: 'xlsx',
    csv: 'csv',
};

/** Extracts and decodes the filename from a Content-Disposition header. */
function resolveExportFileName(disposition: string | undefined, fallback: string): string {
    if (disposition && /filename\*?=/i.test(disposition)) {
        const match = disposition.match(/filename\*?=(?:UTF-8'')?((['"]).*?\2|[^;\n]*)/i);
        if (match && match[1]) {
            const raw = match[1].replace(/['"]/g, '').trim();
            if (raw) {
                try {
                    return decodeURIComponent(raw);
                } catch {
                    return raw;
                }
            }
        }
    }
    return fallback;
}

/** Extracts the backend's user-facing message from common API error envelopes. */
function extractApiErrorMessage(payload: any): string | undefined {
    // For Axios errors the HTTP body must win over `error.message` ("Request failed with
    // status code 422"). For already-unwrapped JSON envelopes, `message` is authoritative.
    const isAxiosLike = payload?.response !== undefined || payload?.isAxiosError === true;
    const body = isAxiosLike ? payload?.response?.data : payload?.data;
    const candidates = isAxiosLike
        ? [body?.message, body?.error, payload?.message, payload?.error]
        : [payload?.message, payload?.error, body?.message, body?.error];
    if (typeof body === 'string' && body.trim()) candidates.splice(isAxiosLike ? 0 : 2, 0, body);
    for (const candidate of candidates) {
        if (typeof candidate === 'string' && candidate.trim()) return candidate;
    }
    return undefined;
}

/**
 * One message resolver for every Report Designer error path. The backend always supplies
 * `message`; preserve it verbatim (including access-denied / not-found text), then fall
 * back to a thrown Error message and finally to a caller-supplied generic message.
 */
export function getReportApiErrorMessage(error: any, fallback: string): string {
    return extractApiErrorMessage(error) || (typeof error?.message === 'string' ? error.message : '') || fallback;
}

/** Report toasts must not sit over the preview or its buttons for the default 20s. */
export const REPORT_TOAST_DURATION = 5000;

/** Shared toast helpers keep every Report Designer message scoped and short-lived. */
export function notifyReportError(errorOrMessage: any, fallback?: string, id?: string): void {
    const message =
        typeof errorOrMessage === 'string'
            ? errorOrMessage
            : getReportApiErrorMessage(errorOrMessage, fallback ?? 'Something went wrong.');
    toast.error(message, {
        ...(id ? { id } : {}),
        duration: REPORT_TOAST_DURATION,
    });
}

export function notifyReportSuccess(message: string): void {
    toast.success(message, { duration: REPORT_TOAST_DURATION });
}

/** True for reply bodies that must never be saved as an export file. */
function isNonFileExportContentType(contentType: string): boolean {
    // Only real error payloads are text. `application/vnd.openxmlformats-...` contains
    // "xml" but is a valid XLSX workbook, so it must never be classified as an error.
    return /^(application\/(problem\+)?json|application\/xml|text\/(plain|html|xml))\b/i.test(contentType.trim());
}

/** Reads a Blob/string/JSON reply so error messages survive `responseType: 'blob'`. */
async function readResponseText(payload: any): Promise<string> {
    if (payload == null) return '';
    if (typeof payload === 'string') return payload;
    if (typeof payload?.text === 'function') return payload.text();
    if (typeof TextDecoder !== 'undefined' && (payload instanceof ArrayBuffer || ArrayBuffer.isView(payload))) {
        return new TextDecoder().decode(payload as ArrayBuffer);
    }
    if (typeof payload === 'object') {
        try {
            return JSON.stringify(payload);
        } catch {
            return '';
        }
    }
    return '';
}

/** Decodes an error payload returned as a Blob (the export endpoints use `responseType: 'blob'`). */
async function readBlobErrorMessage(payload: any): Promise<string | undefined> {
    if (!payload) return undefined;
    const text = await readResponseText(payload);
    if (!text) return getReportApiErrorMessage(payload, '') || undefined;
    try {
        return getReportApiErrorMessage(JSON.parse(text), '') || text.trim() || undefined;
    } catch {
        return text.trim() || undefined;
    }
}

function saveBlobToDisk(data: BlobPart, format: ExportFormat, fileName: string) {
    const blob = new Blob([data], { type: EXPORT_MIME_TYPES[format] || 'application/octet-stream' });
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.parentNode?.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
}

/**
 * Shared blob download pipeline for both export endpoints. Reads the filename from
 * Content-Disposition, decodes JSON error blobs, and surfaces a toast on failure
 * before rethrowing so callers do not report a false success.
 */
async function performBlobExport(
    request: Promise<any>,
    format: ExportFormat,
    fallbackFileName: string,
): Promise<void> {
    try {
        const response = await request;
        const responseBody = response.data;
        const contentType = String(response.headers?.['content-type'] || responseBody?.type || '');
        // A 200 JSON/text body is still an error: never hand it to the browser as a
        // .csv/.xlsx/.pdf, and never show a generic "download succeeded" toast for it.
        if (isNonFileExportContentType(contentType)) {
            const text = await readResponseText(responseBody);
            let parsed: any;
            try {
                parsed = JSON.parse(text);
            } catch {}
            throw new Error(getReportApiErrorMessage(parsed ?? text, text.trim() || 'Export failed'));
        }

        if (
            !(responseBody instanceof Blob) &&
            typeof responseBody?.text !== 'function' &&
            typeof responseBody !== 'string'
        ) {
            throw new Error('The export response was not a file. Please try again.');
        }

        const disposition = response.headers?.['content-disposition'];
        const resolvedFileName = resolveExportFileName(disposition, fallbackFileName);
        saveBlobToDisk(responseBody, format, resolvedFileName);
    } catch (error: any) {
        const message =
            (await readBlobErrorMessage(error?.response?.data)) ||
            getReportApiErrorMessage(error, 'Failed to export report');
        // One toast per failure: dismiss anything stale first so an old error does not linger.
        toast.dismiss();
        notifyReportError(message);
        const wrapped = new Error(message);
        (wrapped as any).response = error?.response;
        (wrapped as any).cause = error;
        throw wrapped;
    }
}

/** Exports a saved template revision (draft or published). */
export const downloadReportExport = async ({
    templateId,
    format,
    parameters,
    filters,
    mode,
    versionId,
    fileName,
}: ExportReportOptions): Promise<void> => {
    const request = axiosInstance({
        url: `${apiUrls.companyReports.exportTemplate.url}${encodeURIComponent(templateId)}/export`,
        method: 'POST',
        data: {
            format,
            parameters: parameters ?? {},
            filters: filters ?? {},
            ...(mode ? { mode } : {}),
            ...(versionId ? { versionId } : {}),
        },
        responseType: 'blob',
    });

    const fallback = fileName || `Report-${Date.now()}.${EXPORT_EXTENSIONS[format] || format}`;
    await performBlobExport(request, format, fallback);
};

/**
 * Exports the exact unsaved canvas via the designer export endpoint. Use this for
 * in-progress edits so the export matches the canvas rather than the last saved
 * revision. Includes all matching rows (not just the visible preview page).
 */
export const downloadDesignerExport = async ({
    definitionJson,
    name,
    format,
    parameters,
    filters,
    fileName,
}: DesignerExportOptions): Promise<void> => {
    const request = axiosInstance({
        url: apiUrls.companyReports.designerExport.url,
        method: apiUrls.companyReports.designerExport.method,
        data: {
            definitionJson,
            ...(name ? { name } : {}),
            format,
            parameters: parameters ?? {},
            filters: filters ?? {},
        },
        responseType: 'blob',
    });

    const safeName = name ? name.replace(/[^a-zA-Z0-9_-]/g, '_') : 'Report';
    const fallback = fileName || `${safeName}-${Date.now()}.${EXPORT_EXTENSIONS[format] || format}`;
    await performBlobExport(request, format, fallback);
};

// --------------------------------------- DEFAULT DEFINITION FACTORY ---------------------------------------
/**
 * Picks a usable starter field from the backend's field metadata for a data source.
 * The backend decides which fields exist per source, so the frontend must never assume a
 * specific field name (for example `.description`). We prefer a human-readable string
 * field for the starter template and otherwise fall back to the first field returned.
 */
export function pickStarterField(fields?: ReportField[]): ReportField | undefined {
    if (!fields?.length) return undefined;
    return fields.find((field) => String(field.type || '').toLowerCase() === 'string') ?? fields[0];
}

export function createBlankReportDefinition(primarySource?: {
    id: string;
    sourceId: string;
    name?: string;
    fields?: ReportField[];
}): ReportDefinition {
    const bindingId = primarySource?.id || 'stock';
    const sourceId = primarySource?.sourceId || 'STOCK';
    const title = primarySource?.name ? `${primarySource.name} Listing` : 'Stock Listing';

    // Derive the starter field from the data source metadata; when the metadata is not
    // available the starter elements are left empty rather than guessing a field name.
    const starterField = pickStarterField(primarySource?.fields);
    const starterFieldRef = starterField ? `${bindingId}.${starterField.id}` : undefined;
    const starterFieldLabel = starterField?.name || starterField?.id || 'Field';

    const masterDataElements: ReportElement[] = starterFieldRef
        ? [
              {
                  id: 'rowField1',
                  type: 'field',
                  field: starterFieldRef,
                  x: 0,
                  y: 0,
                  width: 180,
                  height: 7,
                  wordWrap: true,
              },
          ]
        : [];

    const summaryElements: ReportElement[] = starterFieldRef
        ? [
              {
                  id: 'countExpr',
                  type: 'expression',
                  expression: {
                      type: 'function',
                      name: 'COUNT',
                      args: [
                          {
                              type: 'field',
                              field: starterFieldRef,
                          },
                      ],
                  },
                  x: 0,
                  y: 0,
                  width: 50,
                  height: 8,
              },
          ]
        : [];

    const bands: ReportBand[] = [
        {
            id: 'title',
            type: 'reportHeader',
            height: 15,
            elements: [
                {
                    id: 'titleText',
                    type: 'text',
                    text: title,
                    x: 0,
                    y: 0,
                    width: 180,
                    height: 10,
                    fontSize: 16,
                    bold: true,
                    alignment: 'left',
                },
            ],
        },
        {
            id: 'columns',
            type: 'columnHeader',
            height: 8,
            elements: [
                {
                    id: 'colHeading1',
                    type: 'text',
                    text: starterFieldLabel,
                    x: 0,
                    y: 0,
                    width: 180,
                    height: 7,
                    bold: true,
                },
            ],
        },
        {
            id: 'rows',
            type: 'masterData',
            dataSourceId: bindingId,
            height: 8,
            elements: masterDataElements,
        },
        {
            id: 'summary',
            type: 'reportSummary',
            height: 10,
            elements: summaryElements,
        },
    ];

    return {
        schemaVersion: 1,
        page: {
            size: 'A4',
            orientation: 'portrait',
            margin: {
                top: 10,
                right: 10,
                bottom: 10,
                left: 10,
            },
            maxRowsPerPage: 20,
        },
        dataSources: [
            {
                id: bindingId,
                sourceId: sourceId,
            },
        ],
        bands,
        elements: [],
        filters: [],
        sorting: [],
        groups: [],
        parameters: [],
    };
}
