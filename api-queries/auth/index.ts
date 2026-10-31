import { axiosInstance } from '@/api-queries';
import { useMutation } from '@tanstack/react-query';
import { UserDetails } from '../user';
import { Company } from '../company-details';

type LoginFnPayload = {
    // email?: string;
    staffNumber:number;
    password: string;
};

export interface User extends UserDetails {
    company: Company;
    currency: { code: string; symbol: string };
}

export interface UserLoginResponse {
    data: {
        token: string;
        user: User;
        terminalId?: string;
        sessionExpiresAt?: string;
        expiryAt?: string;
    };
    success: boolean;
}

export const userLoginFn = async (data: LoginFnPayload): Promise<UserLoginResponse> => {
    return (await axiosInstance.post('/api/company/users/login', data)).data;
};

export const useUserLogin = () => {
    return useMutation({
        mutationFn: userLoginFn,
    });
};
