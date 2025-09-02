import { apiUrls, axiosInstance, handleError, queryKeys } from '@/api-queries';
import { CompanyCreditor } from '@/types';
import { getApiKey } from '@/utils/helpers';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface CreditorListResponse {
    count: number;
    rows: CompanyCreditor[];
}

export const debtorListFn = async (payload: FilterProps): Promise<CreditorListResponse> => {
    return (await axiosInstance.post(apiUrls.debtors.list.url, payload)).data;
};

export const useDebtorList = (payload: FilterProps) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.debtors), payload],
        queryFn: async () => await debtorListFn(payload),
    });
};

export const getDebtorFn = async (debtorId: string) => {
    return (await axiosInstance.post(apiUrls.debtors.get.url, { debtorId })).data;
};

export function useDebtor(id: string, enabled = true) {
    return useQuery({
        queryKey: [getApiKey(apiUrls.debtors), id],
        queryFn: async () => await getDebtorFn(id),
        enabled,
    });
}

export const createDebtorFn = async (payload: Partial<CompanyCreditor>) => {
    return (await axiosInstance.post(apiUrls.debtors.create.url, payload)).data;
};

export const useCreateDebtorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createDebtorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtors)] });
        },
        onError: (error) => {
            handleError('Debtor Creation Failed', error);
        },
    });
};

export const updateDebtorFn = async (payload: any) => {
    return (await axiosInstance.post(apiUrls.debtors.update.url, payload)).data;
};

export const useUpdateDebtorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateDebtorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtors)] });
        },
        onError: (error) => {
            handleError('Debtor Updation Failed', error);
        },
    });
};

export const deleteDebtorFn = async (data: { debtorId: string }) => {
    return (await axiosInstance.post(apiUrls.debtors.delete.url, data)).data;
};

export const useDeleteDebtorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteDebtorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.debtors)] });
        },
        onError: (error) => {
            handleError('Debtor Deletion Failed', error);
        },
    });
};
