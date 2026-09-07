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

export const cashUpDenominationItem = z.object({
    denominationId: z.string().min(1, 'Denomination is required'),
    count: z.number().min(0, 'Count is required'),
});

export const cashUpSchema = z.object({
    tillId: z.string().min(1, 'Till is required'),
    shiftId: z.string().optional(),
    cashUpDate: z.string().min(1, 'Cash up date is required'),
    companyDebtorId: z.string().optional(),
    denominations: z.array(cashUpDenominationItem),
});

export type CashUpSchema = z.infer<typeof cashUpSchema>;

export type CreateCashUpPayload = CashUpSchema & { id?: string };

export type MutateCashUpResponse = {
    success: boolean;
    message?: string;
};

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

export async function updateCashUp(data: CreateCashUpPayload): Promise<MutateCashUpResponse> {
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
