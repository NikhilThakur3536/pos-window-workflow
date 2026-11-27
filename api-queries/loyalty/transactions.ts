import { useQuery } from '@tanstack/react-query';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';
import { CustomerLoyaltyCardDetails } from './customer-cards';
import { DebtorLoyaltyCardDetails } from './debtor-cards';
import { B2CCustomerDetails } from '../b2c-customers';
import { CompanyCreditor } from '@/types';

// --------------------------------------- LOYALTY TRANSACTIONS ---------------------------------------

// Loyalty Transactions Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
    customerId?: string;
    debtorId?: string;
    startDate?: string;
    endDate?: string;
    /** Restricts the list to a single holder type. Omit to include both. */
    holderType?: 'CUSTOMER' | 'DEBTOR' | string;
    /** Restricts the list to one customer loyalty card account. */
    customerLoyaltyCardId?: string;
    /** Restricts the list to one debtor loyalty card account. */
    debtorLoyaltyCardId?: string;
};

export type LoyaltyTransactionType = 'EARN' | 'REDEEM' | 'OTHER' | 'ADJUST' | 'REVERSAL' | string;

export interface LoyaltyTransactionDetails {
    id: string;
    companyId: string;
    domainId: string;
    timezone: string;
    createdAt: string;
    updatedAt: string;
    status: 'ACTIVE' | 'INACTIVE';
    transactionType: LoyaltyTransactionType;
    debtorLoyaltyCardId: string | null;
    debtorLoyaltyCard: DebtorLoyaltyCardDetails;
    customerLoyaltyCardId: string | null;
    customerLoyaltyCard: CustomerLoyaltyCardDetails;
    customerId?: string | null;
    customer?: B2CCustomerDetails;
    debtorId?: string | null;
    debtor?: CompanyCreditor;
    /** Absolute number of points in the transaction. */
    points: string;
    /** Signed number of points; positive increases the balance, negative decreases it. */
    signedPoints?: string | number;
    transactionDate: string;
    referenceType: string;
    referenceId?: string | null;
    referenceTypeLabel?: string;
    referenceDetails?: {
        id?: string;
        type?: string;
        label?: string;
        documentNumber?: string;
        documentDate?: string;
        status?: string;
    };
    remarks: string;
    reversalOfTransactionId?: string | null;
    reversedByTransactionId?: string | null;
    clientDocumentId?: string | null;
    /** Operator who performed the transaction, when the report includes it. */
    createdBy?: string;
    user?: { name?: string; email?: string };
    userDetails?: {
        id?: string;
        firstName?: string;
        surname?: string;
        name?: string;
        staffNumber?: number | string;
    };
}

export interface GetLoyaltyTransactionResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: LoyaltyTransactionDetails[];
    };
}

export async function getLoyaltyTransactions(props: FilterProps): Promise<GetLoyaltyTransactionResponse> {
    return (
        await axiosInstance({
            url: apiUrls.loyalty.transactions.list.url,
            method: apiUrls.loyalty.transactions.list.method,
            params: props,
        })
    ).data;
}

export const useGetLoyaltyTransactions = (props: FilterProps, options?: { enabled?: boolean }) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.transactions), props],
        queryFn: async () => await getLoyaltyTransactions(props),
        enabled: options?.enabled ?? true,
    });
};

// Loyalty Transaction Detail

export interface GetLoyaltyTransactionByIdResponse {
    success: boolean;
    message?: string;
    data: LoyaltyTransactionDetails;
}

export async function getLoyaltyTransactionById(id: string): Promise<GetLoyaltyTransactionByIdResponse> {
    return (
        await axiosInstance({
            url: `${apiUrls.loyalty.transactions.get.url}/${id}`,
            method: apiUrls.loyalty.transactions.get.method,
            data: {},
        })
    ).data;
}

export const useGetLoyaltyTransactionById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.loyalty.transactions), 'get', id],
        queryFn: async () => await getLoyaltyTransactionById(id),
        enabled: !!id,
    });
};

/** Signed value to display, falling back to positive `points` for a legacy EARN row. */
export function getSignedPoints(transaction?: LoyaltyTransactionDetails | null): number {
    if (!transaction) return 0;
    if (transaction.signedPoints !== undefined && transaction.signedPoints !== null) {
        return Number(transaction.signedPoints);
    }
    const points = Math.abs(Number(transaction.points) || 0);
    return transaction.transactionType === 'REDEEM' ? -points : points;
}
