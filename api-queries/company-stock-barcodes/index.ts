import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- PACKAGING BARCODES ---------------------------------------
//
// A product (companyStockDetail) can carry multiple package barcodes:
//   UNIT (1 base unit), SHRINK (e.g. 6), CASE (e.g. 24), PALLET (e.g. 960).
// Scanning a package barcode resolves to the product plus a converted base quantity:
//   baseStockQuantity = scannedPackageQuantity * baseQuantityPerScan.
// The FE then uses companyStockDetailId + baseStockQuantity in the POS / Account Sale /
// GRV / inventory payload. Every update is captured in the barcode history endpoint.

export const PACKAGE_TYPES = ['UNIT', 'SHRINK', 'CASE', 'PALLET'] as const;
export type PackageType = (typeof PACKAGE_TYPES)[number];

export const PACKAGE_TYPE_LABELS: Record<PackageType, string> = {
    UNIT: 'UNIT (1 base unit)',
    SHRINK: 'SHRINK (pack)',
    CASE: 'CASE (case)',
    PALLET: 'PALLET (pallet)',
};

export interface StockBarcodeRecord {
    id: string;
    companyStockDetailId?: string;
    barcode: string;
    barcodeType?: string;
    packageType?: PackageType | string;
    companyUomId?: string | null;
    baseQuantityPerScan?: number;
    isPrimary?: boolean;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    status?: 'ACTIVE' | 'INACTIVE' | string;
    itemCode?: string;
    description?: string;
    createdAt?: string;
    updatedAt?: string;
    [key: string]: unknown;
}

export type StockBarcodeFilterProps = {
    companyStockDetailId?: string;
    barcode?: string;
    packageType?: string;
    status?: string;
    limit?: number;
    offset?: number;
};

export interface GetStockBarcodeListResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: StockBarcodeRecord[];
    };
}

export interface MutateStockBarcodeResponse {
    success: boolean;
    message: string;
    data?: StockBarcodeRecord | Record<string, unknown> | null;
}

// --------------------------------------- Save (create) ---------------------------------------

export interface SaveStockBarcodeInput {
    companyStockDetailId: string;
    barcode: string;
    barcodeType?: string;
    packageType: string;
    companyUomId?: string;
    baseQuantityPerScan: number;
    isPrimary?: boolean;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    clientDocumentId?: string;
}

export async function saveStockBarcode(data: SaveStockBarcodeInput): Promise<MutateStockBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.save.url,
            method: apiUrls.stockBarcodes.save.method,
            data,
        })
    ).data;
}

export const useSaveStockBarcode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: saveStockBarcode,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockBarcodes)] });
        },
    });
};

// --------------------------------------- List ---------------------------------------

export async function getStockBarcodes(props: StockBarcodeFilterProps): Promise<GetStockBarcodeListResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.list.url,
            method: apiUrls.stockBarcodes.list.method,
            data: props,
        })
    ).data;
}

export const useGetStockBarcodes = (props: StockBarcodeFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockBarcodes), 'list', props],
        queryFn: async () => await getStockBarcodes(props),
    });
};

// --------------------------------------- Get by id ---------------------------------------

export async function getStockBarcode(id: string): Promise<MutateStockBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.get.url,
            method: apiUrls.stockBarcodes.get.method,
            data: { id },
        })
    ).data;
}

export const useGetStockBarcode = (id: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockBarcodes), 'get', id],
        queryFn: async () => await getStockBarcode(id as string),
        enabled: !!id,
    });
};

// --------------------------------------- Update ---------------------------------------

export interface UpdateStockBarcodeInput {
    id: string;
    packageType?: string;
    baseQuantityPerScan?: number;
    companyUomId?: string | null;
    isPrimary?: boolean;
    effectiveFrom?: string | null;
    effectiveTo?: string | null;
    reason?: string;
}

export async function updateStockBarcode(data: UpdateStockBarcodeInput): Promise<MutateStockBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.update.url,
            method: apiUrls.stockBarcodes.update.method,
            data,
        })
    ).data;
}

export const useUpdateStockBarcode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateStockBarcode,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockBarcodes)] });
        },
    });
};

// --------------------------------------- Resolve scan ---------------------------------------

export interface ResolveStockBarcodeInput {
    barcode: string;
    scannedPackageQuantity: number;
    // Warehouse logins resolve the scan against that warehouse's inventory. The
    // conversion itself is unchanged: baseStockQuantity = qty * baseQuantityPerScan.
    warehouseId?: string;
}

export interface ResolveStockBarcodeResult {
    companyStockBarcodeId?: string;
    companyStockDetailId?: string;
    // Backlog 3013: the resolver names the product to sell and the base product the
    // document resolves to, along with the selected selling pack size. The document
    // quantity is baseStockQuantity / selectedPackSize; it is never multiplied twice.
    selectedCompanyStockDetailId?: string;
    baseCompanyStockDetailId?: string;
    selectedPackSize?: number;
    warehouseId?: string;
    packageType?: string;
    scannedPackageQuantity?: number;
    baseQuantityPerScan?: number;
    baseStockQuantity?: number;
    itemCode?: string;
    description?: string;
    // The backend echoes the audit snapshot on saved documents. The FE must never
    // manufacture or edit it, so it is typed as opaque data.
    packageConversionSnapshot?: unknown;
    [key: string]: unknown;
}

// Kept on every scan-derived document line so posting re-validates the exact same
// barcode conversion the cashier saw. Repeated scans of one barcode increase
// scannedPackageQuantity instead of creating a new line.
export interface PackageScan {
    barcode: string;
    scannedPackageQuantity: number;
}

export interface ResolvedPackageScanLine {
    packageScan: PackageScan;
    baseStockQuantity: number;
    documentQuantity: number;
    selectedPackSize: number;
    packageType: string;
    description: string;
}

type PackageScanProduct = {
    id?: string;
    inventoryUnitsPerSellingUnit?: number | null;
    baseStockDetailId?: string | null;
};

const positiveNumber = (value: unknown): number | null => {
    if (value === undefined || value === null || value === '') return null;
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : null;
};

const formatPackageQty = (value: number): string => String(Math.round(value * 1000) / 1000);

// Infers the selling pack size only when the resolver did not return one. The
// configured pack/unit mapping is the only trustworthy fallback: a unit row is
// one base unit, while a pack row whose unit count is missing cannot be
// converted safely (returns null so the caller blocks the line).
const inferSelectedPackSize = (product?: PackageScanProduct | null): number | null => {
    const units = positiveNumber(product?.inventoryUnitsPerSellingUnit);
    if (units) return units;
    const baseId = product?.baseStockDetailId;
    if (baseId && product?.id && baseId !== product.id) return null;
    return 1;
};

/**
 * Builds the scan metadata and document quantity for a resolved barcode.
 *
 * `documentQuantity = baseStockQuantity / selectedPackSize`, so a CASE of 24
 * mapped to a UNIT product posts 24 units, while the same CASE mapped to a
 * PACK24 product posts 1 pack. Returns null when the resolver did not supply
 * enough conversion data - callers must block the line instead of guessing one
 * unit.
 */
export function resolvePackageScanLine(
    result: ResolveStockBarcodeResult | null | undefined,
    barcode: string,
    product?: PackageScanProduct | null,
    scannedPackageQuantity = 1,
): ResolvedPackageScanLine | null {
    if (!result) return null;

    const scanned = positiveNumber(result.scannedPackageQuantity) ?? positiveNumber(scannedPackageQuantity);
    if (!scanned) return null;

    const perScan = positiveNumber(result.baseQuantityPerScan);
    const baseStockQuantity = positiveNumber(result.baseStockQuantity) ?? (perScan ? perScan * scanned : null);
    if (!baseStockQuantity) return null;

    const selectedPackSize = positiveNumber(result.selectedPackSize) ?? inferSelectedPackSize(product);
    if (!selectedPackSize) return null;
    const documentQuantity = baseStockQuantity / selectedPackSize;
    if (!Number.isFinite(documentQuantity) || documentQuantity <= 0) return null;
    // A package conversion must land on whole document units. A fractional pack
    // (e.g. a 4-unit barcode on a PACK6 SKU) is a pack/product configuration error,
    // so callers block it instead of posting a rounded quantity.
    if (Math.abs(documentQuantity - Math.round(documentQuantity)) > 1e-6) return null;

    const packageType = String(result.packageType || 'UNIT').toUpperCase();
    const unitsPerPackage = perScan ?? baseStockQuantity / scanned;

    return {
        packageScan: { barcode, scannedPackageQuantity: scanned },
        baseStockQuantity,
        documentQuantity,
        selectedPackSize,
        packageType,
        description: `${formatPackageQty(scanned)} ${packageType} × ${formatPackageQty(
            unitsPerPackage,
        )} units = ${formatPackageQty(baseStockQuantity)} base units.`,
    };
}

/**
 * A resolver message that names an inactive, expired, ambiguous, invalid or
 * mismatched barcode must block the line. Generic "not found" responses still
 * fall through to the ordinary product-barcode search / unknown-barcode flow.
 */
export function isBlockingBarcodeError(message?: string | null): boolean {
    if (!message) return false;
    return /inactive|expired|ambiguous|invalid|mismatch|precision|not\s+active|deactivat/i.test(message);
}

/** Attachment for a caller that receives an explicit package scan (for example a UI scan row). */
export function packageScanPayload(barcode: string, scannedPackageQuantity = 1): PackageScan | undefined {
    const quantity = positiveNumber(scannedPackageQuantity);
    if (!barcode?.trim() || !quantity) return undefined;
    return { barcode: barcode.trim(), scannedPackageQuantity: quantity };
}

export interface ResolveStockBarcodeResponse {
    success: boolean;
    message: string;
    data?: ResolveStockBarcodeResult | null;
}

export async function resolveStockBarcode(data: ResolveStockBarcodeInput): Promise<ResolveStockBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.resolve.url,
            method: apiUrls.stockBarcodes.resolve.method,
            data,
        })
    ).data;
}

export const useResolveStockBarcode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: resolveStockBarcode,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockBarcodes)] });
        },
    });
};

// --------------------------------------- History ---------------------------------------

export interface StockBarcodeHistoryEntry {
    id?: string;
    companyStockBarcodeId?: string;
    field?: string;
    oldValue?: unknown;
    newValue?: unknown;
    reason?: string;
    changedBy?: {
        id?: string;
        name?: string;
    } | null;
    createdAt?: string;
    [key: string]: unknown;
}

export async function getStockBarcodeHistory(companyStockBarcodeId: string): Promise<MutateStockBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.history.url,
            method: apiUrls.stockBarcodes.history.method,
            data: { companyStockBarcodeId },
        })
    ).data;
}

export const useGetStockBarcodeHistory = (companyStockBarcodeId: string | null) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.stockBarcodes), 'history', companyStockBarcodeId],
        queryFn: async () => await getStockBarcodeHistory(companyStockBarcodeId as string),
        enabled: !!companyStockBarcodeId,
    });
};

// --------------------------------------- Deactivate ---------------------------------------

export async function deactivateStockBarcode(data: {
    id: string;
    reason?: string;
}): Promise<MutateStockBarcodeResponse> {
    return (
        await axiosInstance({
            url: apiUrls.stockBarcodes.deactivate.url,
            method: apiUrls.stockBarcodes.deactivate.method,
            data,
        })
    ).data;
}

export const useDeactivateStockBarcode = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deactivateStockBarcode,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockBarcodes)] });
        },
    });
};
