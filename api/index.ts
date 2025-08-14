import { API_BASE_URL, AUTH_TOKEN_KEY } from '@/lib/constant';
import axios, { AxiosError } from 'axios';
import { toast } from 'sonner';

export const axiosInstance = axios.create({
    baseURL: API_BASE_URL,
});

axiosInstance.interceptors.request.use((config) => {
    const token = localStorage.getItem(AUTH_TOKEN_KEY) || '';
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
    },
} as const;
