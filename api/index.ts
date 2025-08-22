import { API_BASE_URL } from '@/lib/constant';
import { useAuthUser } from '@/stores/auth-user.store';
import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';

export const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
});

axiosInstance.interceptors.request.use((config) => {
    const token =
        useAuthUser.getState().user?.token ||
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
        STOCK_LEVEL: 'stock-level',
    },
    DEBTOR: 'debtor',
} as const;

export const apiUrls = {
    debtors: {
        list: {
            url: '/api/company/debtor/all',
            method: 'post',
        },
        get: {
            url: '/api/company/debtor/get',
            method: 'post',
        },
        create: {
            url: '/api/company/debtor/create',
            method: 'post',
        },
        update: {
            url: '/api/company/debtor/update',
            method: 'post',
        },
        delete: {
            url: '/api/company/debtor/delete',
            method: 'post',
        },
    },
    creditors: {
        list: {
            url: '/api/company/creditor/all',
            method: 'post',
        },
        get: {
            url: '/api/company/creditor/get',
            method: 'post',
        },
        create: {
            url: '/api/company/creditor/create',
            method: 'post',
        },
        update: {
            url: '/api/company/creditor/update',
            method: 'post',
        },
        delete: {
            url: '/api/company/creditor/delete',
            method: 'post',
        },
    },
    stocks: {
        list: {
            url: '/api/company/companyStockDetails',
            method: 'get',
        },
        get: {
            url: (stockId: string) => `/api/company/companyStockDetails/${stockId}`,
            method: 'get',
        },
        create: {
            url: '/api/company/companyStockDetails',
            method: 'post',
        },
        update: {
            url: (stockId: string) => `/api/company/companyStockDetails/${stockId}`,
            method: 'put',
        },
        delete: {
            url: (stockId: string) => `/api/company/companyStockDetails/${stockId}`,
            method: 'delete',
        },
    },
    auth: {
        company: {
            users: {
                login: {
                    url: '/api/company/users/login',
                    method: 'post',
                },
            },
        },
    },
} as const;
