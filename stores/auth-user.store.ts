import { User } from '@/api/auth';
import { create } from 'zustand';

type UserStore = User & { token: string };

type AuthUser = {
    user: UserStore | null;
    login: (user: UserStore) => void;
    logout: () => void;
};

export const useAuthUser = create<AuthUser>((set) => ({
    user: null,
    login: (user: UserStore) => set({ user }),
    logout: () => set({ user: null }),
}));
