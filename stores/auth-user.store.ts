import { User } from '@/api-queries/auth';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserStore extends User {
    token: string;
}

type CurrencyDetails = UserStore['currency'];

interface AuthUser {
    user: UserStore | null;
    currency: { code: string; symbol: string } | null;
    isLoggedIn: boolean;
    login: (user: UserStore, currency: CurrencyDetails) => void;
    logout: () => void;
}

export const useAuthUser = create<AuthUser>()(
    persist(
        (set) => ({
            user: null,
            currency: null,
            isLoggedIn: false,
            login: (user: UserStore, currency: CurrencyDetails) => set({ user, isLoggedIn: true, currency }),
            logout: () => set({ user: null, isLoggedIn: false }),
        }),
        {
            name: 'retail-pos-auth-store',
        },
    ),
);
