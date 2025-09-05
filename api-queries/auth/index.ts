import { axiosInstance, handleError } from '@/api-queries';
import { useMutation } from '@tanstack/react-query';
import { UserGroupDetails } from '../user-groups';
import { Company } from '../company/stock-details';

type LoginFnPayload = {
    email: string;
    password: string;
};

export interface User {
    id: string;
    timezone: string;
    staffNumber: number;
    firstName: string;
    surname: string;
    initials: string;
    idNumber: string;
    addressOne: string;
    addressTwo: string;
    addressThree: string;
    postCode: string;
    telephone: string;
    cellPHone: string;
    email: string;
    company: Company;
    reportAccessLevelId: string;
    administrator: boolean;
    currency: { code: string; symbol: string };
    pinNumber: string;
    forcePasswordChange: string;
    forcePasswordChangeEveryXDays: number;
    useClassicMenu: boolean;
    askForPinContinuously: boolean;
    enableSystemNotifications: boolean;
    systemLanguageId: string;
    systemCharacterSetId: string;
    status: string;
    domainId: string;
    companyId: string;
    createdAt: string;
    updatedAt: string;
    companyUserGroups: { groupId: string; group: UserGroupDetails }[];
}

export interface UserLoginResponse {
    data: {
        token: string;
        user: User;
    };
    success: boolean;
}

export const userLoginFn = async (data: LoginFnPayload): Promise<UserLoginResponse> => {
    return (await axiosInstance.post('/api/company/users/login', data)).data;
};

export const useUserLogin = () => {
    return useMutation({
        mutationFn: userLoginFn,
        onError: (error) => {
            handleError('Login failed', error);
        },
    });
};
