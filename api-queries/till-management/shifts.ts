import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- SHIFTS ---------------------------------------

export type ShiftFilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    tillNumber?: string;
    storeId?: string;
};

export type ShiftSaleDetails = {
    id?: string;
    invoiceNumber?: string | number | null;
    orderNumber?: string | number | null;
    totalPrice?: number | string | null;
    createdAt?: string | null;
    saleDateTime?: string | null;
    [key: string]: unknown;
};

export type ShiftDetails = {
    id: string;
    tillNumber: string;
    currentShiftNumber?: string | number;
    firstSaleNumber?: number | null;
    firstSaleDateTime?: string | null;
    lastSaleNumber?: number | null;
    lastSaleDateTime?: string | null;
    // Readable first/last sale references (invoice number, else order number) and the
    // sale behind each one. The UUID / number fields above are unchanged.
    firstSaleReference?: string | null;
    lastSaleReference?: string | null;
    firstSaleDetails?: ShiftSaleDetails | null;
    lastSaleDetails?: ShiftSaleDetails | null;
    nextShiftNumber?: string | number;
    domainId?: string;
    storeId?: string;
    companyWarehouseId?: string | null;
    companyId?: string;
    status?: string;
    cashierUserId?: string | null;
    userSessionId?: string | null;
    cashier?: {
        id?: string;
        firstName?: string;
        surname?: string;
        staffNumber?: string | number;
    } | null;
    till?: {
        id?: string;
        name?: string;
        tillNumber?: string;
    } | null;
    createdAt: string;
    updatedAt: string;
    store?: {
        id: string;
        name?: string;
        accountNumber?: string;
    } | null;
    warehouse?: unknown;
};

export interface GetShiftResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: ShiftDetails[];
    };
}

export async function getShifts(props: ShiftFilterProps): Promise<GetShiftResponse> {
    return (
        await axiosInstance({
            url: apiUrls.shift.all.url,
            method: apiUrls.shift.all.method,
            data: props,
        })
    ).data;
}

export const useGetShifts = (props: ShiftFilterProps, enabled = true) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.shift), props],
        queryFn: async () => await getShifts(props),
        enabled,
    });
};

export const shiftBaseSchema = z.object({
    tillNumber: z.string().min(1, 'Till Number is required'),
    currentShiftNumber: z.string().optional(),
    storeId: z.string().optional(),
});

export const shiftCreateSchema = shiftBaseSchema;

export type ShiftCreateSchema = z.infer<typeof shiftCreateSchema>;

export type MutateShiftResponse = {
    success: boolean;
    message?: string;
};

export async function createShift(data: ShiftCreateSchema): Promise<MutateShiftResponse> {
    return (
        await axiosInstance({
            url: apiUrls.shift.create.url,
            method: apiUrls.shift.create.method,
            data,
        })
    ).data;
}

export const useCreateShift = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createShift,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.shift)] });
        },
    });
};

export const shiftUpdateSchema = shiftBaseSchema.extend({ id: z.string() });

export type ShiftUpdateSchema = z.infer<typeof shiftUpdateSchema>;

export async function updateShift(data: ShiftUpdateSchema): Promise<MutateShiftResponse> {
    return (
        await axiosInstance({
            url: apiUrls.shift.update.url,
            method: apiUrls.shift.update.method,
            data,
        })
    ).data;
}

export const useUpdateShift = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateShift,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.shift)] });
        },
    });
};

export async function removeShift(id: string): Promise<MutateShiftResponse> {
    return (
        await axiosInstance({
            url: apiUrls.shift.delete.url,
            method: apiUrls.shift.delete.method,
            data: { id },
        })
    ).data;
}

export const useRemoveShift = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeShift,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.shift)] });
        },
    });
};


export interface CurrentShiftResponse {
    success: boolean;
    message?: string;
    data?: ShiftDetails | { shift?: ShiftDetails | null; currentShift?: ShiftDetails | null } | null;
}

export async function getCurrentShift(): Promise<CurrentShiftResponse> {
    const res = await axiosInstance.post('/api/company/shift/current', {});
    return res.data;
}

export const useGetCurrentShift = () => {
    return useQuery({
        queryKey: ['shift', 'current'],
        queryFn: async () => await getCurrentShift(),
        refetchOnWindowFocus: true,
    });
};

// ---------------- Current shift for one till (New Cash Up, issue 380) ----------------
// The backend matches the logged-in cashier + current login session + terminal + the
// given till. It never returns another cashier's / till's / login's shift, and returns
// `data: null` when there is none. The plain /shift/current call above is unchanged.

export interface TillCurrentShift {
    id: string;
    shiftId?: string;
    shiftName?: string | null;
    currentShiftNumber?: number | string | null;
    status?: string | null;
    openedAt?: string | null;
    closedAt?: string | null;
    cashierName?: string | null;
    staffNumber?: number | string | null;
    till?: { id?: string; name?: string; tillNumber?: string; terminalId?: string | null } | null;
}

export interface TillCurrentShiftResponse {
    success: boolean;
    message?: string;
    data?: TillCurrentShift | null;
}

export async function getCurrentShiftForTill(tillId: string): Promise<TillCurrentShiftResponse> {
    const res = await axiosInstance.post('/api/company/shift/current', { tillId });
    return res.data;
}

// `scope` carries company / terminal / login so a change to any of them is a new query:
// the previous shift is dropped and loaded again instead of being reused.
export const useGetCurrentShiftForTill = (
    tillId: string,
    scope: { companyId?: string; terminalId?: string; userId?: string; sessionKey?: string },
    enabled = true,
) =>
    useQuery({
        queryKey: ['shift', 'current', 'till', tillId, scope],
        queryFn: async () => await getCurrentShiftForTill(tillId),
        enabled: enabled && !!tillId,
        // Never serve a cached shift: every open / refresh asks the backend again.
        staleTime: 0,
        gcTime: 0,
        refetchOnMount: 'always',
        retry: false,
    });

export async function openShift(data: { tillId: string; openingFloat?: number }): Promise<any> {
    const res = await axiosInstance.post('/api/company/shift/open', data);
    return res.data;
}

export const useOpenShift = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: { tillId: string; openingFloat?: number }) => openShift(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['shift', 'current'] });
        },
    });
};

export async function shiftHandover(data: { cashUpId: string; handoverRequestId: string }): Promise<any> {
    const res = await axiosInstance.post('/api/company/shift/handover', data);
    return res.data;
}

// Issue 393: a completed handover reports `sessionEnded`. true → this login has ended and
// must be cleared (show Login). Older backends do not send the flag; they always ended the
// login, so a missing flag keeps that behaviour. Only an explicit false keeps the login.
export const handoverEndedSession = (response: unknown): boolean => {
    const body = (response || {}) as { sessionEnded?: unknown; data?: { sessionEnded?: unknown } | null };
    const flag = body.data?.sessionEnded ?? body.sessionEnded;
    return flag !== false;
};

export const useShiftHandover = () => {
    return useMutation({
        mutationFn: (data: { cashUpId: string; handoverRequestId: string }) => shiftHandover(data),
    });
};

export async function recoverShiftHandover(data: {
    shiftId: string;
    cashUpId: string;
    handoverRequestId: string;
    reason: string;
}): Promise<any> {
    const res = await axiosInstance.post('/api/company/shift/handover/recover', data);
    return res.data;
}

export const useRecoverShiftHandover = () => {
    return useMutation({
        mutationFn: (data: {
            shiftId: string;
            cashUpId: string;
            handoverRequestId: string;
            reason: string;
        }) => recoverShiftHandover(data),
    });
};
