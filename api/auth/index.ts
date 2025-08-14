import { axiosInstance, handleError } from '@/api';
import { useMutation } from '@tanstack/react-query';

type LoginFnPayload = {
    email: string;
    password: string;
};

export const loginFn = async (data: LoginFnPayload) => {
    return (await axiosInstance.post('/api/auth/login', data)).data;
};

export const useLogin = () => {
    return useMutation({
        mutationFn: loginFn,
        onError: (error) => {
            handleError('Login failed', error);
        },
    });
};
