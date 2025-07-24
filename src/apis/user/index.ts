import { useQuery } from '@tanstack/react-query';

export const userListFn = async () => {
    const response = await fetch('/api/user/list');
    return response.json();
};

export const useUserList = () => {
    return useQuery({
        queryKey: ['user-list'],
        queryFn: userListFn,
    });
};
