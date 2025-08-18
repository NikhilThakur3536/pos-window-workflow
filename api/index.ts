import { API_BASE_URL, AUTH_TOKEN_KEY } from '@/lib/constant';
import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';

export const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
});

axiosInstance.interceptors.request.use((config) => {
    const token =
        localStorage.getItem(AUTH_TOKEN_KEY) ||
        'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjZlMjNiNDBiLTA2NzktNDJiZS1hY2Q1LTI2NzgyMGZlYjNiZiIsImRvbWFpbklkIjoiZTU4Y2RiOGMtZGQ0Mi00YmY5LWEyNWUtYmE5NjVjMzZkYjIyIiwiY29tcGFueUlkIjoiNjE2NmM4MmMtMWI1OC00OTZkLWJkNDktNGI4MjNiODRkMjliIiwiaWF0IjoxNzU1NDg4NjY3fQ.Lntgr1grCRCVtjyBStXZaaOxXOOjj8123z2YJhbtlso';
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const handleError = (message: string, error: unknown) => {
    if (error instanceof Error) toast.error(message, { description: error.message });
    else if (error instanceof AxiosError) toast.error(message, { description: error.response?.data?.error });
    else toast.error(message, { description: 'An unknown error occurred' });
};

export const queryKeys = {
    CREDITOR: 'creditor',
    COMPANY: {
        STOCK_DETAILS: 'stock-details',
        STOCK_PRICING: 'stock-pricing',
        STOCK_PRICING_TYPE: 'stock-pricing-type',
    },
    DEBTOR: 'debtor',
} as const;
