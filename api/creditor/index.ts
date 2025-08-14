import { axiosInstance, handleError, queryKeys } from '@/api';
import { CompanyCreditor } from '@/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

export interface CreditorListResponse {
    count: number;
    rows: CompanyCreditor[];
}

export interface CreditorListPayload {
    limit?: number;
    offset?: number;
    filters?: {
        status?: string;
        search?: string;
    };
}

export const creditorListFn = async (payload: CreditorListPayload): Promise<CreditorListResponse> => {
    const { limit = 10, offset = 0, filters } = payload;
    return (await axiosInstance.post('/api/company/creditor/all', { limit, offset, filters })).data;
};

export const useCreditorList = (payload: CreditorListPayload) => {
    return useQuery({
        queryKey: [queryKeys.CREDITOR, payload],
        queryFn: async () => await creditorListFn(payload),
    });
};

export const getCreditorFn = async (creditorId: string) => {
    return (await axiosInstance.post('/api/company/creditor/get', { creditorId })).data;
};

export function useCreditor(id: string, enabled = true) {
    return useQuery({
        queryKey: [queryKeys.CREDITOR, id],
        queryFn: async () => await getCreditorFn(id),
        enabled,
    });
}

export const createCreditorFn = async (payload: Partial<CompanyCreditor>) => {
    return (await axiosInstance.post('/api/company/creditor/create', payload)).data;
};

export const useCreateCreditorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCreditorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.CREDITOR] });
        },
        onError: (error) => {
            handleError('Creditor Creation Failed', error);
        },
    });
};

export const updateCreditorFn = async (payload: Partial<CompanyCreditor>) => {
    return (await axiosInstance.post('/api/company/creditor/update', payload)).data;
};

export const useUpdateCreditorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: updateCreditorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.CREDITOR] });
        },
        onError: (error) => {
            handleError('Creditor Updation Failed', error);
        },
    });
};

export const deleteCreditorFn = async (data: { creditorId: string }) => {
    return (await axiosInstance.post('/api/company/creditor/delete', data)).data;
};

export const useDeleteCreditorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: deleteCreditorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.CREDITOR] });
        },
        onError: (error) => {
            handleError('Creditor Deletion Failed', error);
        },
    });
};
