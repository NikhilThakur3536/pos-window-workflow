import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- GRV BARCODE WORKFLOW ---------------------------------------
//
// 3078 - scan-barcode        : resolve a scanned barcode to a product during GRV
// 3079 - add-temp-item       : create a temporary product for an unknown barcode
//       - unresolved-temp-items : list unresolved temporary items for a GRV
// 3080 - resolve-barcode      : resolve temp items via LINK / CREATE / REPLACE actions
// 3081 - barcode-approvals/list : list pending/approved/rejected barcode approvals
// 3144 - barcode-approvals/action : approve or reject a pending barcode approval
//
// Pass "requestApproval": true on resolve-barcode to submit for supervisor
// approval; omit/false executes directly.

// --------------------------------------- 3078 Scan Barcode ---------------------------------------

export interface ScanBarcodeInput {
    barcode: string;
}

export interface ScanBarcodeResult {
    matchedStockDetailId?: string;
    found?: boolean;
    barcode?: string;
    itemCode?: string;
    description?: string;
    isTemporary?: boolean;
    tempItemId?: string;
    // Packaging barcode conversion (from companyStockBarcodes): baseStockQuantity =
    // scannedPackageQuantity * baseQuantityPerScan. Use it as the item quantity.
    packageType?: string;
    scannedPackageQuantity?: number;
    baseQuantityPerScan?: number;
    baseStockQuantity?: number;
    [key: string]: unknown;
}

export interface ScanBarcodeResponse {
    success: boolean;
    message?: string;
    data?: ScanBarcodeResult | null;
}

export async function scanBarcode(data: ScanBarcodeInput): Promise<ScanBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditorGoodsReceiving.scanBarcode.url,
            method: apiUrls.creditorGoodsReceiving.scanBarcode.method,
            data,
        })
    ).data;
}

// --------------------------------------- 3079 Temporary Item ---------------------------------------

export interface AddTempItemInput {
    grvId: string;
    barcode: string;
    description?: string;
    quantity: number;
    unitPrice?: number;
    clientDocumentId?: string;
}

export interface TempItem {
    id?: string;
    grvId?: string;
    grvItemId?: string;
    barcode?: string;
    description?: string;
    itemCode?: string;
    quantity?: number;
    unitPrice?: number;
    resolved?: boolean;
    resolutionType?: string;
    clientDocumentId?: string;
    createdAt?: string;
    [key: string]: unknown;
}

export interface AddTempItemResponse {
    success: boolean;
    message?: string;
    data?: TempItem | null;
}

export async function addTempItem(data: AddTempItemInput): Promise<AddTempItemResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditorGoodsReceiving.addTempItem.url,
            method: apiUrls.creditorGoodsReceiving.addTempItem.method,
            data,
        })
    ).data;
}

// --------------------------------------- Unresolved Temp Items ---------------------------------------

export interface UnresolvedTempItemsInput {
    grvId: string;
}

export interface UnresolvedTempItemsResponse {
    success: boolean;
    message?: string;
    data?: {
        rows?: TempItem[];
        items?: TempItem[];
    } | null;
}

export async function getUnresolvedTempItems(data: UnresolvedTempItemsInput): Promise<UnresolvedTempItemsResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditorGoodsReceiving.unresolvedTempItems.url,
            method: apiUrls.creditorGoodsReceiving.unresolvedTempItems.method,
            data,
        })
    ).data;
}

export function toUnresolvedTempItems(data: UnresolvedTempItemsResponse['data']): TempItem[] {
    if (!data) return [];
    if (Array.isArray(data.rows)) return data.rows;
    if (Array.isArray(data.items)) return data.items;
    return [];
}

// --------------------------------------- 3080/3081 Resolve Barcode ---------------------------------------

export type ResolveBarcodeAction = 'LINK' | 'CREATE' | 'REPLACE';

export interface CreateProductData {
    itemCode?: string;
    description?: string;
    stockCategoryId?: string;
    [key: string]: unknown;
}

export interface ResolveBarcodeInput {
    action: ResolveBarcodeAction;
    grvItemId?: string;
    companyStockDetailId?: string;
    oldBarcode?: string;
    newBarcode?: string;
    reason?: string;
    replacementReason?: string;
    productData?: CreateProductData;
    requestApproval?: boolean;
}

export interface ResolveBarcodeResponse {
    success: boolean;
    message?: string;
    data?: {
        resolved?: boolean;
        approvalRequired?: boolean;
        approvalRequestId?: string;
        tempItemId?: string;
        companyStockDetailId?: string;
        [key: string]: unknown;
    } | null;
}

export async function resolveBarcode(data: ResolveBarcodeInput): Promise<ResolveBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditorGoodsReceiving.resolveBarcode.url,
            method: apiUrls.creditorGoodsReceiving.resolveBarcode.method,
            data,
        })
    ).data;
}

// --------------------------------------- Barcode Approvals ---------------------------------------

export type BarcodeApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface BarcodeApproval {
    id?: string;
    grvId?: string;
    grvItemId?: string;
    action?: ResolveBarcodeAction;
    status?: BarcodeApprovalStatus;
    barcode?: string;
    reason?: string;
    oldBarcode?: string;
    newBarcode?: string;
    companyStockDetailId?: string;
    requestedBy?: {
        id?: string;
        firstName?: string;
        lastName?: string;
    } | null;
    approvedBy?: {
        id?: string;
        firstName?: string;
        lastName?: string;
    } | null;
    rejectedBy?: {
        id?: string;
        firstName?: string;
        lastName?: string;
    } | null;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export interface ListBarcodeApprovalsInput {
    status?: BarcodeApprovalStatus;
    grvId?: string;
    limit?: number;
    offset?: number;
}

export interface ListBarcodeApprovalsResponse {
    success: boolean;
    message?: string;
    data?: {
        count?: number;
        rows?: BarcodeApproval[];
        items?: BarcodeApproval[];
    } | null;
}

export async function getBarcodeApprovals(data: ListBarcodeApprovalsInput): Promise<ListBarcodeApprovalsResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditorGoodsReceiving.barcodeApprovals.list.url,
            method: apiUrls.creditorGoodsReceiving.barcodeApprovals.list.method,
            data,
        })
    ).data;
}

export function toBarcodeApprovals(data: ListBarcodeApprovalsResponse['data']): BarcodeApproval[] {
    if (!data) return [];
    if (Array.isArray(data.rows)) return data.rows;
    if (Array.isArray(data.items)) return data.items;
    return [];
}

// --------------------------------------- 3144 Barcode Approval Action ---------------------------------------

export type BarcodeApprovalAction = 'APPROVE' | 'REJECT';

export interface BarcodeApprovalActionInput {
    id: string;
    action: BarcodeApprovalAction;
    reason?: string;
}

export interface BarcodeApprovalActionResponse {
    success: boolean;
    message?: string;
    data?: unknown;
}

export async function barcodeApprovalAction(data: BarcodeApprovalActionInput): Promise<BarcodeApprovalActionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditorGoodsReceiving.barcodeApprovals.action.url,
            method: apiUrls.creditorGoodsReceiving.barcodeApprovals.action.method,
            data,
        })
    ).data;
}

// --------------------------------------- Hooks ---------------------------------------

const invalidateBarcodeQueries = (queryClient: ReturnType<typeof useQueryClient>) => {
    queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.creditorGoodsReceiving)] });
    queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stocks)] });
};

export const useScanBarcode = () => useMutation({ mutationFn: scanBarcode });

export const useAddTempItem = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: addTempItem,
        onSuccess: () => invalidateBarcodeQueries(queryClient),
    });
};

export const useGetUnresolvedTempItems = (grvId: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.creditorGoodsReceiving.unresolvedTempItems.url), grvId],
        enabled: !!grvId,
        queryFn: async () => await getUnresolvedTempItems({ grvId: grvId as string }),
    });
};

export const useResolveBarcode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: resolveBarcode,
        onSuccess: () => invalidateBarcodeQueries(queryClient),
    });
};

export const useGetBarcodeApprovals = (props: ListBarcodeApprovalsInput) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.creditorGoodsReceiving.barcodeApprovals.list.url), props],
        queryFn: async () => await getBarcodeApprovals(props),
    });
};

export const useBarcodeApprovalAction = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: barcodeApprovalAction,
        onSuccess: () => invalidateBarcodeQueries(queryClient),
    });
};
