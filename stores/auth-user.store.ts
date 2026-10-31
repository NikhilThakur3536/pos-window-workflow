import { User } from '@/api-queries/auth';
import { Company } from '@/api-queries/company-details';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserStore extends User {
    token: string;
    terminalId?: string;
}

type CurrencyDetails = UserStore['currency'];

interface AuthUser {
    user: UserStore | null;
    currency: { code: string; symbol: string } | null;
    isLoggedIn: boolean;
    company: Company | null;
    login: (user: UserStore, currency: CurrencyDetails) => void;
    setCompany: (company: Company) => void;
    logout: () => void;
}

export const useAuthUser = create<AuthUser>()(
    persist(
        (set) => ({
            user: null,
            currency: null,
            company: null,
            isLoggedIn: false,
            login: (user: UserStore, currency: CurrencyDetails) => set({ user, isLoggedIn: true, currency }),
            setCompany: (company: Company) => set({ company }),
            logout: () => set({ user: null, isLoggedIn: false, currency: null, company: null }),
        }),
        {
            name: 'pos-auth-store',
        },
    ),
);
