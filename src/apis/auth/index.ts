import { useMutation } from '@tanstack/react-query';

type LoginFnPayload = {
    email: string;
    password: string;
};

export const loginFn = async ({ email, password }: LoginFnPayload) => {
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            email,
            password,
        }),
    });
    return response.json();
};

export const useLogin = () => {
    return useMutation({
        mutationFn: loginFn,
    });
};
