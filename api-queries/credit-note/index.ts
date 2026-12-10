import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance, axiosNetworkInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey, getIDBKey, getMutateIDBKey } from '@/utils/helpers';
import { getDBData, setDBData } from '@/offline/db';
import { CompanyCreditor } from '@/types';
import { StockDetails } from '../company/stock-details';
import { SalesRepresentativeDetails } from '../sales-representatives';
import { addToDBArray } from '@/offline/db';
import { useAuthUser } from '@/stores/auth-user.store';
import type { LoyaltyAdjustment } from '../credit-note-price-mismatch';

const validTimezones = moment.tz.names();

// --------------------------------------- CREDIT NOTE ---------------------------------------

// Credit Notes Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    companyDebtorId?: string;
    isAllocationPending?: boolean;
};

export interface CartItemReponse {
    companyStockDetailId: string;
    /**
     * Pricing row used for the returned units. Optional: a free reward return is located
     * by `originalInvoiceItemId` and carries no pricing (it is always zero value).
     */
    companyStockPricingId?: string;
    companyTaxRateId: string | null;
    /** Tax id alias the backend may expect; populated from the return quote when present. */
    taxRateId?: string | null;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    discount: number;
    /**
     * Exact original invoice line id (`DebtorInvoicingOrderItems[].id`). Required for a
     * free reward line so the backend can locate the original free line, force its value
     * to zero and restore the returned stock. Never use the stock id: paid and free rows
     * can share the same `companyStockDetailId`.
     */
    originalInvoiceItemId?: string;
    stockDispositionId?: string;
    stockDispositionVersion?: number;
}

export interface CreditNoteCartItemBase {
    quantity: number;
    selectedSerialNumber?: string;
    discount: number;
    lineTotal: number;
    unitPrice: number;
    isNewRow?: boolean;
    companyStockPricingId?: string;
    stockDispositionId?: string;
    stockDispositionVersion?: number;
    type: {
        name: string;
    };
    taxName?: string;
    taxPercent?: number;
    companyTaxRateId?: string|null;
    /** Tax id alias the backend may expect; kept alongside companyTaxRateId. */
    taxRateId?: string|null;
    /** Stock detail id resolved by the return quote; falls back to the row's stock id. */
    companyStockDetailId?: string;
    /** Original invoice line id this row was loaded from (account-sale based credit note). */
    originalInvoiceItemId?: string;
    /** True when the line only contains free reward units. */
    isFree?: boolean;
    /** Free reward units on the original invoice line. */
    freeQuantity?: number;
    /** Paid units on the original invoice line. */
    paidQuantity?: number;
    /** Paid + free units (display / physical return cap). */
    displayQuantity?: number;
    /** Maximum physical units that can be returned for this row. */
    maxReturnableQuantity?: number;
}

export type CreditNoteCartItem = CreditNoteCartItemBase & StockDetails;

export type CreditNoteInvoiceCartItem = (CreditNoteCartItemBase & { CompanyStockDetail: StockDetails })[];

export interface CreditNoteInvoiceTotals {
    subtotalExclusive?: number | string | null;
    vatAmount?: number | string | null;
    total?: number | string | null;
}

export interface CreditNoteInvoiceType {
    creditNote: CreditNoteCreateSchema & {
        invoiceTotals?: CreditNoteInvoiceTotals | null;
        creditNoteNumber?: string;
    };
    cartItems: CreditNoteInvoiceCartItem;
    accountNumber: string;
}

export interface CreditNotesDetails extends CreditNoteCreateSchema {
    id: string;
    pdfUrl:string;
    CompanyDebtor: CompanyCreditor;
    creditNoteItems: CreditNoteInvoiceCartItem;
    unallocatedAmount: number;
    representativeId?: string;
    SalesRepresentative?: SalesRepresentativeDetails;
    createdAt: string;
    updatedAt?: string;
    notSynced?: boolean;
    creditNoteType?: 'STANDARD' | 'PRICE_MISMATCH';
    /** Point movement reported on the created document, when it touched loyalty. */
    loyaltyAdjustment?: LoyaltyAdjustment;
    invoiceTotals?: CreditNoteInvoiceTotals | null;
}

export interface GetCreditNoteResponse {
    success: boolean;
    message: string;
    data: { count: number; rows: CreditNotesDetails[] };
}

export async function getCreditNotes(props: FilterProps): Promise<GetCreditNoteResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditNotes.list.url,
            method: apiUrls.creditNotes.list.method,
            data: props,
        })
    ).data;
}

export const useGetCreditNotes = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.creditNotes), props],
        queryFn: async () => await getCreditNotes(props),
    });
};

// Credit Note Offline Listing

export async function getCreditNotesOffline(online: boolean): Promise<GetCreditNoteResponse> {
    if (online) {
        const response = await axiosNetworkInstance({
            url: apiUrls.creditNotes.list.url,
            method: apiUrls.creditNotes.list.method,
        });
        await setDBData(getIDBKey(apiUrls.creditNotes), response.data);
        return response.data;
    } else {
        const cached = await getDBData<GetCreditNoteResponse>(getIDBKey(apiUrls.creditNotes));

        if (!cached) {
            throw new Error('No cached data available');
        }
        return cached;
    }
}

export const useGetCreditNotesOffline = (online: boolean) => {
    return useQuery({
        queryKey: [getIDBKey(apiUrls.creditNotes), online],
        queryFn: async () => await getCreditNotesOffline(online),
    });
};

// Credit Note Get By Id
export interface GetCreditNoteByIdResponse {
    success: boolean;
    data: CreditNotesDetails;
}

export async function getCreditNoteById(id: string): Promise<GetCreditNoteByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditNotes.get.url,
            method: apiUrls.creditNotes.get.method,
            data: { id },
        })
    ).data;
}

export const useGetCreditNoteById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.creditNotes), id],
        queryFn: async () => await getCreditNoteById(id),
    });
};

// Credit Note Create

export const cartItemSchema = z
    .object({
        companyStockDetailId: z.string().min(1, 'Product is required'),
        // A free reward return has no pricing row: it is located by originalInvoiceItemId
        // and is always zero value. Priced lines must still identify their pricing.
        companyStockPricingId: z.string().nullable().optional(),
        companyTaxRateId: z.string().nullable().optional(),
        taxRateId: z.string().nullable().optional(),
        quantity: z.number().min(1, 'Quantity must be at least 1'),
        unitPrice: z.number().nonnegative(),
        discount: z.number().optional(),
        lineTotal: z.number().nonnegative(),
        // Original invoice line id for free reward returns; omitted for manually added rows.
        originalInvoiceItemId: z.string().nullable().optional(),
        // The API echoes these as null for lines that are not controlled dispositions.
        stockDispositionId: z.string().nullable().optional(),
        stockDispositionVersion: z.number().nullable().optional(),
    })
    .refine((item) => item.unitPrice === 0 || !!item.companyStockPricingId, {
        path: ['companyStockPricingId'],
        message: 'Pricing type is required',
    });

export const creditNoteBaseSchema = z.object({
    // Document Details
    companyDebtorId: z.string().min(1, 'Account selection is required'),
    name: z.string().min(1, 'Name is required'),
    address: z.string().nullable().optional(),
    telephone: z.string().nullable().optional(),
    email: z.email('Invalid email format').nullable().optional().or(z.literal('')),
    taxNumber: z.number().nullable().optional(),

    // Credit Note Details
    creditNoteDate: z.string().min(1, 'Credit Note date is required'),
    creditNoteNumber: z.string().min(1, 'Credit Note number is required'),
    creditNoteMemo: z.string().nullable().optional(),
    creditNoteInclusive: z.enum(['Yes', 'No']),

    deliveryMethod: z.string().nullable().optional(),
    orderNumber: z.string().nullable().optional(),
    originalDocumentId: z.string().nullable().optional(),
    // Idempotency: the same clientDocumentId must be resent on a retry so the backend
    // returns the original result instead of posting a duplicate credit note.
    clientDocumentId: z.string().nullable().optional(),
    representativeId: z.string().nullable().optional(),
    deliveryNoteNumber: z.string().nullable().optional(),

    // Additional Details
    storeDepartmentId: z.string().nullable().optional(),
    warehouseId: z.string().nullable().optional(),
    documentGpPercentage: z.number().min(0, 'Document GP cannot be negative'),

    // Cart Details
    goodsTotal: z.number().min(0, 'Goods total cannot be negative'),
    discountAmount: z.number().min(0, 'Discount amount cannot be negative'),
    taxAmount: z.number().min(0, 'Tax amount cannot be negative'),
    totalQuantity: z.number().min(0, 'Total quantity cannot be negative'),
    items: z.array(cartItemSchema).min(1, 'At least one product must be selected'),
});

export const creditNoteCreateSchema = creditNoteBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type CreditNoteCreateSchema = z.infer<typeof creditNoteCreateSchema>;

export type MutateCreditNoteResponse = {
    success: boolean;
    data: CreditNotesDetails;
};

export async function createCreditNote(data: CreditNoteCreateSchema): Promise<MutateCreditNoteResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditNotes.create.url,
            method: apiUrls.creditNotes.create.method,
            data,
        })
    ).data;
}

export const useCreateCreditNote = (isOnline: boolean) => {
    const queryClient = useQueryClient();
    const authData = useAuthUser.getState();
    const companyId = authData?.company?.id;
    const userId = authData?.user?.id;

    return useMutation({
        mutationFn: async (data: CreditNoteCreateSchema) => {
            if (isOnline) {
                return await createCreditNote(data);
            } else {
                const offlineData = {
                    companyId,
                    userId,
                    ...data,
                    createdAt: new Date().toISOString(),
                };
                await addToDBArray(getMutateIDBKey(apiUrls.creditNotes), offlineData);
                return {
                    success: true,
                    data: data as CreditNotesDetails,
                };
            }
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.creditNotes)] });
            queryClient.invalidateQueries({ queryKey: [getIDBKey(apiUrls.creditNotes)] });
            queryClient.invalidateQueries({ queryKey: [getIDBKey(apiUrls.stocks)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty)] });
            // Refresh the source invoice so its remaining returnable quantity (and the
            // credit-note generated flag) reflect the document just posted.
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.accountSales)] });
        },
        networkMode: 'always',
    });
};

// Sync Offline Credit Notes

export type MutateCreditNotesSyncResponse = {
    success: boolean;
    data: null;
};

export interface CreatedCreditNotesSyncSchema {
    syncData: CreditNoteCreateSchema[];
}

export async function syncCreatedCreditNotes(
    data: CreatedCreditNotesSyncSchema,
): Promise<MutateCreditNotesSyncResponse> {
    return (
        await axiosInstance({
            url: apiUrls.creditNotes.syncCreated.url,
            method: apiUrls.creditNotes.syncCreated.method,
            data,
        })
    ).data;
}

export const useSyncCreatedCreditNotes = () => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: syncCreatedCreditNotes,
    });
};
