import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '../..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';

const validTimezones = moment.tz.names();

// --------------------------------------- TILLS ---------------------------------------

// Tills Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    scope?: 'ALL' | 'COMPANY' | 'STORE';
    companyDebtorId?: string;
};

export interface TillDetails {
    id: string;
    companyId: string;
    domainId: string;
    name: string;
    tillNumber: string;
    terminalId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
    cashThreshold?: number | string | null;
    currentBalance?: number | null;
    companyDebtorId?: string | null;
    companyDebtor?: {
        id?: string;
        name?: string;
    } | null;
    balanceStatus?: {
        isAboveThreshold: boolean;
        excess: number;
        message?: string;
    } | null;
}

export interface GetTillResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: TillDetails[];
    };
}

export async function getTills(props: FilterProps): Promise<GetTillResponse> {
    return (
        await axiosInstance({
            url: apiUrls.masters.tills.list.url,
            method: apiUrls.masters.tills.list.method,
            data: { filters: props },
        })
    ).data;
}

export const useGetTills = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.masters.tills), props],
        queryFn: async () => await getTills(props),
    });
};

// Till Get By Id
export interface GetTillByIdResponse {
    success: boolean;
    data: TillDetails;
}

export async function getTillById(id: string): Promise<GetTillByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.masters.tills.get.url,
            method: apiUrls.masters.tills.get.method,
        })
    ).data;
}

export const useGetTillById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.masters.tills), id],
        queryFn: async () => await getTillById(id),
    });
};

// Till Create

export const tillBaseSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    tillNumber: z.string().min(1, 'Till Number is required'),
    terminalId: z.string().min(1, 'Terminal ID is required'),
    cashThreshold: z.number().min(0).optional(),
    companyDebtorId: z.string().nullable().optional(),
});

export const tillCreateSchema = tillBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type TillCreateSchema = z.infer<typeof tillCreateSchema>;

export type MutateTillResponse = {
    success: boolean;
};

export async function createTill(data: TillCreateSchema): Promise<MutateTillResponse> {
    return (
        await axiosInstance({
            url: apiUrls.masters.tills.create.url,
            method: apiUrls.masters.tills.create.method,
            data,
        })
    ).data;
}

export const useCreateTill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createTill,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.masters.tills)] });
        },
    });
};

// Till Update

export const tillUpdateSchema = tillBaseSchema.extend({ id: z.string() });

export type TillUpdateSchema = z.infer<typeof tillUpdateSchema>;

export async function updateTill(data: TillUpdateSchema): Promise<MutateTillResponse> {
    return (
        await axiosInstance({
            url: apiUrls.masters.tills.update.url,
            method: apiUrls.masters.tills.update.method,
            data,
        })
    ).data;
}

export const useUpdateTill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateTill,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.masters.tills)] });
        },
    });
};

// Till Delete

export async function removeTill(id: string): Promise<MutateTillResponse> {
    return (
        await axiosInstance({
            url: apiUrls.masters.tills.delete.url,
            method: apiUrls.masters.tills.delete.method,
            data: { id },
        })
    ).data;
}

export const useRemoveTill = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeTill,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.masters.tills)] });
        },
    });
};
