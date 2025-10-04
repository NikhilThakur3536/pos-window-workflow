import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '@/api-queries';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';

const validTimezones = moment.tz.names();

// --------------------------------------- DEBTOR ALLOCATIONS ---------------------------------------

// Debtor Allocations Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface DebtorAllocationDetails {
    id: string;
    companyId: string;
    type: string;
    internalTaxId: number;
    debtorAllocationId: number;
    description: string;
    taxOnly: boolean;
    positionTaxReportOutput: string;
    positionTaxReportInput: string;
    startDate: string;
    endDate: string;
    priorityRate: boolean;
    default: boolean;
    userSelectable: boolean;
    debtorAllocationPercent: number;
    taxInputControlAccountId: string;
    taxOutputControlAccountId: string;
    taxAgencyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
}

export interface GetDebtorAllocationResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: DebtorAllocationDetails[];
    };
}

export async function getDebtorAllocations(props: FilterProps): Promise<GetDebtorAllocationResponse> {
    return (
        await axiosInstance({
            url: apiUrls.debtorReceiptAllocations.list.url,
            method: apiUrls.debtorReceiptAllocations.list.method,
            data: props,
        })
    ).data;
}

export const useGetDebtorAllocations = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.debtorReceiptAllocations), props],
        queryFn: async () => await getDebtorAllocations(props),
    });
};

// Debtor Allocation Get By Id
export interface GetDebtorAllocationByIdResponse {
    success: boolean;
    data: DebtorAllocationDetails;
}

export async function getDebtorAllocationById(id: string): Promise<GetDebtorAllocationByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.debtorReceiptAllocations.get.url,
            method: apiUrls.debtorReceiptAllocations.get.method,
        })
    ).data;
}

export const useGetDebtorAllocationById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.debtorReceiptAllocations), id],
        queryFn: async () => await getDebtorAllocationById(id),
    });
};

// Debtor Allocation Create

export const debtorAllocationBaseSchema = z.object({
    type: z.enum(['TAX-RATE', 'TAX-RATE-VARIATION']),
    internalTaxId: z.number().min(1, 'Internal Tax ID is required'),
    debtorAllocationId: z.number().min(1, 'Debtor Allocation ID is required'),
    description: z.string().min(1, 'Description is required'),
    positionTaxReportOutput: z.string().optional(),
    positionTaxReportInput: z.string().optional(),
    taxInputControlAccountId: z.string().optional(),
    taxOutputControlAccountId: z.string().optional(),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    taxOnly: z.boolean(),
    priorityRate: z.boolean(),
    default: z.boolean(),
    userSelectable: z.boolean(),
    debtorAllocationPercent: z.number().min(0, 'Percentage is required'),
    taxAgencyId: z.string().min(1, 'Tax agency is required'),
});

export const debtorAllocationCreateSchema = debtorAllocationBaseSchema
    .extend({
        timezone: z.string(),
        companyId: z.string().min(1, 'Company id is required'),
        domainId: z.string().min(1, 'Domain id is required'),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type DebtorAllocationCreateSchema = z.infer<typeof debtorAllocationCreateSchema>;

export type MutateDebtorAllocationResponse = {
    success: boolean;
};

export async function createDebtorAllocation(
    data: DebtorAllocationCreateSchema,
): Promise<MutateDebtorAllocationResponse> {
    return (
        await axiosInstance({
            url: apiUrls.debtorReceiptAllocations.create.url,
            method: apiUrls.debtorReceiptAllocations.create.method,
            data,
        })
    ).data;
}

export const useCreateDebtorAllocation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createDebtorAllocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtorReceiptAllocations)] });
        },
    });
};

// Debtor Allocation Update

export const debtorAllocationUpdateSchema = debtorAllocationBaseSchema.extend({ id: z.string() });

export type DebtorAllocationUpdateSchema = z.infer<typeof debtorAllocationUpdateSchema>;

export async function updateDebtorAllocation(
    data: DebtorAllocationUpdateSchema,
): Promise<MutateDebtorAllocationResponse> {
    return (
        await axiosInstance({
            url: apiUrls.debtorReceiptAllocations.update.url,
            method: apiUrls.debtorReceiptAllocations.update.method,
            data,
        })
    ).data;
}

export const useUpdateDebtorAllocation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateDebtorAllocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtorReceiptAllocations)] });
        },
    });
};

// Debtor Allocation Delete

export async function removeDebtorAllocation(id: string): Promise<MutateDebtorAllocationResponse> {
    return (
        await axiosInstance({
            url: apiUrls.debtorReceiptAllocations.delete.url,
            method: apiUrls.debtorReceiptAllocations.delete.method,
            data: { id },
        })
    ).data;
}

export const useRemoveDebtorAllocation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeDebtorAllocation,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtorReceiptAllocations)] });
        },
    });
};
