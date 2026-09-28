import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';
import type { DenominationDetails } from './denominations';

// --------------------------------------- CASH UP ---------------------------------------

export type CashUpFilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    tillId?: string;
    shiftId?: string;
    companyDebtorId?: string;
    fromDate?: string;
    toDate?: string;
};

export type CashUpTill = {
    id: string;
    name?: string;
    tillNumber?: string;
    terminalId?: string;
};

export type CashUpShift = {
    id: string;
    tillNumber?: string;
    currentShiftNumber?: number;
    status?: string;
};

export type CashUpStore = {
    id: string;
    name?: string;
    accountNumber?: string;
};

export type CashUpDenomination = {
    id: string;
    denominationId: string;
    count: number;
    value?: string | null;
    Denomination?: DenominationDetails | null;
    denomination?: {
        id: string;
        label?: string;
        conversionValue?: string;
    } | null;
};

export type CashUpUser = {
    id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
};

export type CashUpVarianceAction = {
    id?: string;
    type?: string;
    amount?: string | number;
    reason?: string;
    resolved?: boolean;
    resolvedBy?: CashUpUser | null;
};

export type CashUpDetails = {
    id: string;
    tillId: string;
    shiftId?: string | null;
    companyId?: string;
    domainId?: string;
    companyDebtorId?: string;
    companyWarehouseId?: string | null;
    cashUpDate: string;
    discountAmount?: string | null;
    couponAmount?: string | null;
    cashFloat?: string | null;
    cheques?: string | null;
    epos?: string | null;
    vouchersCashedIn?: string | null;
    other?: string | null;
    bankTransfers?: string | null;
    safeDrop?: string | null;
    createdAt: string;
    updatedAt: string;
    till?: CashUpTill | null;
    shift?: CashUpShift | null;
    store?: CashUpStore | null;
    warehouse?: unknown;
    denominations?: CashUpDenomination[];
    CashUpDenominations?: CashUpDenomination[];
    status?: string;
    resolution?: string | null;
    declaredTotal?: string | number | null;
    declaredTotals?: string | number | null;
    expectedTotal?: string | number | null;
    expectedTotals?: string | number | null;
    variance?: string | number | null;
    approvedBy?: CashUpUser | null;
    varianceActions?: CashUpVarianceAction[] | null;
    totalAmount?: number;
};

export interface GetCashUpResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: CashUpDetails[];
    };
}

export async function getCashUps(props: CashUpFilterProps): Promise<GetCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.all.url,
            method: apiUrls.cashUp.all.method,
            data: props,
        })
    ).data;
}

export const useGetCashUps = (props: CashUpFilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.cashUp), props],
        queryFn: async () => await getCashUps(props),
    });
};

export async function getCashUpById(id: string): Promise<GetCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.get.url,
            method: apiUrls.cashUp.get.method,
            data: { id },
        })
    ).data;
}

export const useGetCashUp = (id?: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.cashUp.get.url), id],
        queryFn: async () => await getCashUpById(id as string),
        enabled: !!id,
    });
};

export const cashUpDenominationItem = z.object({
    denominationId: z.string().min(1, 'Denomination is required'),
    count: z.number().min(0, 'Count is required'),
});

export const CASH_UP_STATUSES = ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'] as const;
export type CashUpStatus = (typeof CASH_UP_STATUSES)[number];

export const CASH_UP_RESOLUTIONS = ['PENDING', 'ACCEPTED', 'REJECTED', 'RECOUNT', 'INVESTIGATE', 'SAFE_ADJUSTMENT'] as const;
export type CashUpResolution = (typeof CASH_UP_RESOLUTIONS)[number];

export const cashUpSchema = z.object({
    tillId: z.string().min(1, 'Till is required'),
    shiftId: z.string().optional(),
    cashUpDate: z.string().min(1, 'Cash up date is required'),
    companyDebtorId: z.string().optional(),
    // Declared counted cash for the shift, sent as a 2-decimal string. The server
    // derives declaredTotal/expectedTotal/variance from this plus the denominations.
    cashFloat: z.union([z.string(), z.number()]).optional(),
    status: z.enum(CASH_UP_STATUSES).optional(),
    denominations: z.array(cashUpDenominationItem),
});

export type CashUpSchema = z.infer<typeof cashUpSchema>;

// The backend sets status to DRAFT on create, so it is deliberately excluded here.
export type CreateCashUpPayload = Omit<CashUpSchema, 'status'> & { id?: string };

export type MutateCashUpResponse = {
    success: boolean;
    message?: string;
};

export interface CashUpUpdatePayload extends Partial<CashUpSchema> {
    id: string;
    status?: CashUpStatus;
    resolution?: CashUpResolution;
    notes?: string;
}

export async function createCashUp(data: CreateCashUpPayload): Promise<MutateCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.create.url,
            method: apiUrls.cashUp.create.method,
            data,
        })
    ).data;
}

export const useCreateCashUp = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCashUp,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashUp)] });
        },
    });
};

export async function updateCashUp(data: CashUpUpdatePayload): Promise<MutateCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.update.url,
            method: apiUrls.cashUp.update.method,
            data,
        })
    ).data;
}

export const useUpdateCashUp = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateCashUp,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashUp)] });
        },
    });
};

export async function removeCashUp(id: string): Promise<MutateCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.delete.url,
            method: apiUrls.cashUp.delete.method,
            data: { id },
        })
    ).data;
}

export const useRemoveCashUp = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeCashUp,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashUp)] });
        },
    });
};

// --------------------------------------- 3048 CASH-UP SALES & NON-BANKABLE TOTALS ---------------------------------------
//
// Returns the total sales breakdown along with non-bankable transaction totals
// for the cash-up settlement.
//
//   POST /api/company/cashUp/tenders
//   {
//     "dateFrom": "2026-08-08",
//     "dateTo": "2026-09-08",
//     // "isCsv": true,
//     // "tillId": "till-uuid-here"
//   }

export interface CashUpTendersFilter {
    date?: string;
    dateFrom?: string;
    dateTo?: string;
    tillId?: string;
    shiftId?: string;
    sourceTypes?: string[];
    isCsv?: boolean;
}

export interface CashUpTenderRow {
    id?: string;
    tenderTypeId?: string;
    tenderCode?: string;
    tenderDescription?: string;
    transactionCount?: number;
    salesAmount?: number;
    bankable?: boolean;
    nonBankable?: boolean;
    [key: string]: unknown;
}

export interface CashUpTendersSummary {
    totalSales?: number;
    bankableTotal?: number;
    nonBankableTotal?: number;
    totalCount?: number;
    [key: string]: unknown;
}

export interface CashUpTendersData {
    rows?: CashUpTenderRow[];
    items?: CashUpTenderRow[];
    tenders?: CashUpTenderRow[];
    summary?: CashUpTendersSummary;
    nonBankable?: CashUpTenderRow[];
    [key: string]: unknown;
}

export interface GetCashUpTendersResponse {
    success: boolean;
    message?: string;
    data?: CashUpTendersData | null;
}

export async function getCashUpTenders(props: CashUpTendersFilter): Promise<GetCashUpTendersResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.tenders.url,
            method: apiUrls.cashUp.tenders.method,
            data: props,
        })
    ).data;
}

export const useGetCashUpTenders = (props: CashUpTendersFilter) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.cashUp.tenders.url), props],
        queryFn: async () => await getCashUpTenders(props),
    });
};

export function toCashUpTenderRows(data: GetCashUpTendersResponse['data']): CashUpTenderRow[] {
    if (!data) return [];
    if (Array.isArray(data.rows)) return data.rows;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.tenders)) return data.tenders;
    return [];
}

export function toNonBankableRows(data: GetCashUpTendersResponse['data']): CashUpTenderRow[] {
    if (!data) return [];
    if (Array.isArray(data.nonBankable)) return data.nonBankable;
    return toCashUpTenderRows(data).filter((row) => row.nonBankable || row.bankable === false);
}

// --------------------------------------- CASH UP LIFECYCLE ACTIONS ---------------------------------------
//
// Status is never set by the create call; the backend opens every cash-up as DRAFT and
// the only way forward is one of the actions below, each gated by its own permission:
//
//   CASHUP_MANAGE  (DRAFT)    edit / save draft
//   CASHUP_SUBMIT  (DRAFT)    submit - sends APPROVED and lets the backend decide:
//                             zero variance approves, a variance leaves it SUBMITTED
//   CASHUP_APPROVE (SUBMITTED) approve / recount / reject

export interface SubmitCashUpPayload {
    id: string;
    // Deliberately APPROVED: the backend downgrades this to SUBMITTED when a variance exists.
    status: 'APPROVED';
    notes?: string;
}

export async function submitCashUp(data: SubmitCashUpPayload): Promise<MutateCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.update.url,
            method: apiUrls.cashUp.update.method,
            data,
        })
    ).data;
}

export const useSubmitCashUp = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: submitCashUp,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashUp)] });
        },
    });
};

export type CashUpDecision = 'APPROVE' | 'RECOUNT' | 'REJECT';

export interface DecideCashUpPayload {
    id: string;
    decision: CashUpDecision;
    notes?: string;
}

const DECISION_PAYLOADS: Record<CashUpDecision, Omit<CashUpUpdatePayload, 'id'>> = {
    // Accept the counted variance and approve.
    APPROVE: { status: 'APPROVED', resolution: 'ACCEPTED' },
    // Approve but send it back for a recount.
    RECOUNT: { status: 'APPROVED', resolution: 'RECOUNT' },
    // A rejection carries no resolution.
    REJECT: { status: 'REJECTED' },
};

export async function decideCashUp(data: DecideCashUpPayload): Promise<MutateCashUpResponse> {
    return (
        await axiosInstance({
            url: apiUrls.cashUp.update.url,
            method: apiUrls.cashUp.update.method,
            data: {
                id: data.id,
                ...DECISION_PAYLOADS[data.decision],
                ...(data.notes ? { notes: data.notes } : {}),
            },
        })
    ).data;
}

export const useDecideCashUp = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: decideCashUp,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.cashUp)] });
        },
    });
};
