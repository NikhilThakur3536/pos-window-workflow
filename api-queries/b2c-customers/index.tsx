import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';

// --------------------------------------- B2C CUSTOMERS (POS CUSTOMER MASTER) ---------------------------------------

// B2C Customers Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface B2CCustomerDetails {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
}

export interface GetB2CCustomerResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: B2CCustomerDetails[];
    };
}

export async function getB2CCustomers(props: FilterProps): Promise<GetB2CCustomerResponse> {
    return (
        await axiosInstance({
            url: apiUrls.b2cCustomers.list.url,
            method: apiUrls.b2cCustomers.list.method,
            params: props,
        })
    ).data;
}

export const useGetB2CCustomers = (props: FilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.b2cCustomers), props],
        queryFn: async () => await getB2CCustomers(props),
        enabled: options?.enabled ?? true,
    });
};

// Customer Get By Id

export interface GetB2CCustomerByIdResponse {
    success: boolean;
    message?: string;
    data: B2CCustomerDetails;
}

export async function getB2CCustomerById(id: string): Promise<GetB2CCustomerByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.b2cCustomers.get.url,
            method: apiUrls.b2cCustomers.get.method,
            data: { id },
        })
    ).data;
}

export const useGetB2CCustomerById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.b2cCustomers), 'get', id],
        queryFn: async () => await getB2CCustomerById(id),
        enabled: !!id,
    });
};

// Customer Create

// Name and phone identify a POS customer. Email/password are not required: an anonymous
// cash sale must remain possible, and registering a customer is optional.
export const b2cCustomerBaseSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    phone: z.string().min(1, 'Phone is required'),
    email: z.union([z.string().email('Enter a valid email address'), z.literal('')]).optional(),
    address: z.string().optional(),
    status: z.enum(['ACTIVE', 'INACTIVE']).optional(),
});

export const b2cCustomerCreateSchema = b2cCustomerBaseSchema;

export type B2CCustomerCreateSchema = z.infer<typeof b2cCustomerCreateSchema>;

export type MutateB2CCustomerResponse = {
    success: boolean;
    message?: string;
    data?: B2CCustomerDetails;
};

export async function createB2CCustomer(data: B2CCustomerCreateSchema): Promise<MutateB2CCustomerResponse> {
    return (
        await axiosInstance({
            url: apiUrls.b2cCustomers.create.url,
            method: apiUrls.b2cCustomers.create.method,
            data,
        })
    ).data;
}

export const useCreateB2CCustomer = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createB2CCustomer,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.b2cCustomers)] });
        },
    });
};

// Customer Update

export const b2cCustomerUpdateSchema = b2cCustomerBaseSchema.partial().extend({ id: z.string() });

export type B2CCustomerUpdateSchema = z.infer<typeof b2cCustomerUpdateSchema>;

export async function updateB2CCustomer(data: B2CCustomerUpdateSchema): Promise<MutateB2CCustomerResponse> {
    return (
        await axiosInstance({
            url: apiUrls.b2cCustomers.update.url,
            method: apiUrls.b2cCustomers.update.method,
            data,
        })
    ).data;
}

export const useUpdateB2CCustomer = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateB2CCustomer,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.b2cCustomers)] });
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.loyalty.customerLoyaltyCards)] });
        },
    });
};

// Customer Delete

export async function removeB2CCustomer(customerId: string): Promise<MutateB2CCustomerResponse> {
    return (
        await axiosInstance({
            url: apiUrls.b2cCustomers.delete.url,
            method: apiUrls.b2cCustomers.delete.method,
            data: { customerId },
        })
    ).data;
}

export const useRemoveB2CCustomer = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: removeB2CCustomer,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.b2cCustomers)] });
        },
    });
};

// Customer Purchase History

export interface CustomerPurchaseDetails {
    id: string;
    documentNumber?: string;
    invoiceNumber?: string;
    date?: string;
    createdAt?: string;
    totalAmount?: number;
    totalPrice?: number;
    pointsEarned?: number;
    pointsRedeemed?: number;
    loyaltyDiscountAmount?: number;
    status?: string;
    [key: string]: unknown;
}

export interface GetCustomerPurchasesResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: CustomerPurchaseDetails[];
    };
}

export type CustomerPurchaseFilterProps = {
    customerId: string;
    limit?: number;
    offset?: number;
};

export async function getCustomerPurchases(props: CustomerPurchaseFilterProps): Promise<GetCustomerPurchasesResponse> {
    return (
        await axiosInstance({
            url: apiUrls.b2cCustomers.purchases.url,
            method: apiUrls.b2cCustomers.purchases.method,
            data: props,
        })
    ).data;
}

export const useGetCustomerPurchases = (props: CustomerPurchaseFilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.b2cCustomers.purchases), props],
        queryFn: async () => await getCustomerPurchases(props),
        enabled: options?.enabled ?? !!props?.customerId,
    });
};
