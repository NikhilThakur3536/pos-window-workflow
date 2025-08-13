import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { creditorListFn, getCreditorFn, updateCreditorFn, createCreditorFn } from './services';
import { creditorKeys } from './queryKeys';
import { CreditorListPayload } from '@/modules/common/creditors/maintenance';

export const useCreditorList = (payload: CreditorListPayload) => {
    return useQuery({
        queryKey: [creditorKeys.CREDITOR_LIST, payload],
        queryFn: () => creditorListFn(payload),
    });
};

export const useCreditor = (id: string, enabled=true) => {
    return useQuery({
        queryKey: [creditorKeys.GET_CREDITOR, id],
        queryFn: () => getCreditorFn(id),
        enabled,
    });
};

export const useUpdateCreditorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
            mutationFn: updateCreditorFn,
            onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: [creditorKeys.CREDITOR_LIST] });
        },
    });
};

export const useCreateCreditorFn = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCreditorFn,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [creditorKeys.CREDITOR_LIST] });
        },
        
    });
};