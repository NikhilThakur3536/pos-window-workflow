import { User } from '@/api-queries/auth';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserStore extends User {
    token: string;
}

interface AuthUser {
    user: UserStore | null;
    login: (user: UserStore) => void;
    logout: () => void;
}

export const useAuthUser = create<AuthUser>()(
    persist(
        (set) => ({
            user: null,
            login: (user: UserStore) => set({ user }),
            logout: () => set({ user: null }),
        }),
        {
            name: 'retail-pos-auth-store',
        },
    ),
);
