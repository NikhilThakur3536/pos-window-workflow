import { User } from '@/api-queries/auth';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserStore extends User {
    token: string;
}

interface AuthUser {
    user: UserStore | null;
    isLoggedIn: boolean;
    login: (user: UserStore) => void;
    logout: () => void;
}

export const useAuthUser = create<AuthUser>()(
    persist(
        (set) => ({
            user: null,
            isLoggedIn: false,
            login: (user: UserStore) => set({ user, isLoggedIn: true }),
            logout: () => set({ user: null, isLoggedIn: false }),
        }),
        {
            name: 'retail-pos-auth-store',
        },
    ),
);
