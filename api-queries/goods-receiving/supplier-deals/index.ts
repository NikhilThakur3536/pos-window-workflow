import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosDownloadCSV, axiosInstance } from '../..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { StockDetails } from '@/api-queries/company/stock-details';
import { CompanyCreditor } from '@/types';

const validTimezones = moment.tz.names();

// --------------------------------------- SUPPLIER DEALS ---------------------------------------

// Supplier Deals Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    isCsv?: boolean;
    csvLabel?: string;
};

export interface SupplierDealDetails {
    id: string;
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
    CompanyTaxRate?:{
        taxRatePercent:string;
    }
    companyStockId: string;
    companyCreditorId: string;
    CompanyStockDetail: StockDetails;
    CompanyCreditor: CompanyCreditor;
    unitCode: string;
    shrinkCode: string;
    caseCode: string;
    description: string;
    packdes: string;
    packSize: number;
    dealUnit: number;
    dealShrink: number;
    startDate: string;
    endDate: string;
}

export interface GetSupplierDealResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: SupplierDealDetails[];
    };
}

export async function getSupplierDeals(props: FilterProps): Promise<GetSupplierDealResponse | void> {
    if (props?.isCsv) {
        axiosDownloadCSV({ filters: props, key: 'supplierDeals', label: props?.csvLabel });
    } else {
        return (
            await axiosInstance({
                url: apiUrls.supplierDeals.list.url,
                method: apiUrls.supplierDeals.list.method,
                data: props,
            })
        ).data;
    }
}

export const useGetSupplierDeals = (props: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.supplierDeals), props],
        queryFn: async () => await getSupplierDeals(props),
    });
};

// Supplier Deal Get By Id
export interface GetSupplierDealByIdResponse {
    success: boolean;
    data: SupplierDealDetails;
}

export async function getSupplierDealById(id: string): Promise<GetSupplierDealByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierDeals.get.url,
            method: apiUrls.supplierDeals.get.method,
            data: { id },
        })
    ).data;
}

export const useGetSupplierDealById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.supplierDeals), id],
        queryFn: async () => await getSupplierDealById(id),
    });
};

// Supplier Deal Create

export const supplierDealBaseSchema = z.object({
    companyStockId: z.string().min(1, 'Stock Item is required'),
    companyCreditorId: z.string().min(1, 'Supplier is required'),
    unitCode: z.string().optional(),
    shrinkCode: z.string().optional(),
    caseCode: z.string().optional(),
    description: z.string().optional(),
    packdes: z.string().optional(),
    packSize: z.number().optional(),
    dealUnit: z.number().min(1, 'Deal Price is required'),
    dealShrink: z.number().optional(),
    startDate: z.string().min(1, 'Start Date is required'),
    endDate: z.string().min(1, 'End Date is required'),
});

export const supplierDealCreateSchema = supplierDealBaseSchema
    .extend({
        timezone: z.string(),
    })
    .refine((data) => validTimezones.includes(data.timezone), {
        path: ['timezone'],
        message: 'Invalid timezone',
    });

export type SupplierDealCreateSchema = z.infer<typeof supplierDealCreateSchema>;

export type MutateSupplierDealResponse = {
    success: boolean;
};

export async function createSupplierDeal(data: SupplierDealCreateSchema): Promise<MutateSupplierDealResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierDeals.create.url,
            method: apiUrls.supplierDeals.create.method,
            data,
        })
    ).data;
}

export const useCreateSupplierDeal = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createSupplierDeal,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.supplierDeals)] });
        },
    });
};

// Supplier Deal Update

export const supplierDealUpdateSchema = supplierDealBaseSchema.extend({ supplierDealId: z.string() });

export type SupplierDealUpdateSchema = z.infer<typeof supplierDealUpdateSchema>;

export async function updateSupplierDeal(data: SupplierDealUpdateSchema): Promise<MutateSupplierDealResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierDeals.update.url,
            method: apiUrls.supplierDeals.update.method,
            data,
        })
    ).data;
}

export const useUpdateSupplierDeal = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateSupplierDeal,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.supplierDeals)] });
        },
    });
};

// Supplier Deal Delete

export async function removeSupplierDeal(supplierDealId: string): Promise<MutateSupplierDealResponse> {
    return (
        await axiosInstance({
            url: apiUrls.supplierDeals.delete.url,
            method: apiUrls.supplierDeals.delete.method,
            data: { supplierDealId },
        })
    ).data;
}

export const useRemoveSupplierDeal = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeSupplierDeal,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.supplierDeals)] });
        },
    });
};
