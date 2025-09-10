import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { boolean, z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import moment from 'moment-timezone';
import { getApiKey } from '@/utils/helpers';
import { useNetworkStore } from '@/stores/network.store';

const validTimezones = moment.tz.names();

// --------------------------------------- COMPANIES ---------------------------------------

// Companys Listing

export type FilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    status?: string;
};

export interface Company {
    id: string;
    timezone: string;
    status: string;
    domainId: string;
    companyIdentificationNumber: number;
    companyName: string;
    addressLineOne: string;
    postalCode: string;
    provinceId: string | null;
    telephone: string;
    faxNumber: string;
    emailAddress: string;
    taxNumber: string;
    companyRegistrationNumber: string;
    bankName: string;
    bankBranchCode: string;
    bankAccountType: string;
    characterSetId: string | null;
    languageId: string | null;
    customsCode: string;
    storeId: string;
    storeContactName: string;
    storeRegion: string;
    storeCategory: string;
    storeSize: string;
    createdAt: string;
    updatedAt: string;
}

export interface GetCompanieResponse {
    success: boolean;
    message: string;
    count: number;
    data: Company[];
}

export async function getCompanies(props: FilterProps, token?: string): Promise<GetCompanieResponse> {
    return (
        await axiosInstance({
            url: apiUrls.companies.list.url,
            method: apiUrls.companies.list.method,
            data: props,
            headers: {
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
        })
    ).data;
}

export const useGetCompanies = (props: FilterProps, token?: string, enabled?: boolean) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companies), props, enabled],
        queryFn: async () => await getCompanies(props, token),
        ...(enabled ? { enabled } : {}),
    });
};

// Company Get By Id
export interface GetCompanieByIdResponse {
    success: boolean;
    data: Company;
}

export async function getCompanieById(id: string): Promise<GetCompanieByIdResponse> {
    return (
        await axiosInstance({
            url: apiUrls.companies.get.url(id),
            method: apiUrls.companies.get.method,
        })
    ).data;
}

export const useGetCompanieById = (id: string) => {
    return useQuery({
        queryKey: [getApiKey(apiUrls.companies), id],
        queryFn: async () => await getCompanieById(id),
    });
};
