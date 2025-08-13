import { useQuery } from '@tanstack/react-query';
import { creditorListFn } from './services';
import { creditorKeys } from './queryKeys';
import { CreditorListPayload } from '@/modules/common/creditors/maintenance';

export const useCreditorList = (payload: CreditorListPayload) => {
    return useQuery({
        queryKey: [creditorKeys.CREDITOR_KEYS, payload],
        queryFn: () => creditorListFn(payload),
    });
};
