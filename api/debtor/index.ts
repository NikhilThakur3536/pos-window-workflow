import { axiosInstance, handleError, queryKeys } from '@/api';
import { CompanyCreditor } from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface CreditorListResponse {
    count: number;
    rows: CompanyCreditor[];
}

export interface DebtorListPayload {
    limit: number;
    offset: number;
    filters: {  
        status: string;
        search: string;
    };
}

export const debtorListFn = async (payload: DebtorListPayload): Promise<CreditorListResponse> => {
    return (await axiosInstance.post('/api/company/debtor/all', payload)).data;
};

export const useDebtorList = (payload: DebtorListPayload) => {
    return useQuery({
        queryKey: [queryKeys.DEBTOR, payload],
        queryFn: () => debtorListFn(payload),
    });
};

export const getDebtorFn = async (debtorId: string) => {
    return (await axiosInstance.post('/api/company/debtor/get', { debtorId })).data;
};

export function useDebtor(id: string, enabled = true) {
    return useQuery({
        queryKey: [queryKeys.DEBTOR, id],
        queryFn: () => getDebtorFn(id),
        enabled,
    });
}

export const createDebtorFn = async (payload: Partial<CompanyCreditor>) => {
    return (await axiosInstance.post('/api/company/debtor/create', payload)).data;
};

export const useCreateDebtorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createDebtorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.DEBTOR] });
        },
        onError: (error) => {
            handleError('Debtor Creation Failed', error);
        },
    });
};

            export const updateDebtorFn = async (payload: Partial<CompanyCreditor>) => {
    return (await axiosInstance.post('/api/company/debtor/update', payload)).data;
};

export const useUpdateDebtorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateDebtorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.DEBTOR] });
        },
        onError: (error) => {
            handleError('Debtor Updation Failed', error);
        },
    });
};

export const deleteDebtorFn = async (data: { debtorId: string }) => {
    return (await axiosInstance.post('/api/company/debtor/delete', data)).data;
};

export const useDeleteDebtorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteDebtorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.DEBTOR] });
        },
        onError: (error) => {
            handleError('Debtor Deletion Failed', error);
        },
    });
};
