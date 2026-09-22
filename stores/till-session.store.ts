import { create } from 'zustand';
import type { TillSession } from '@/api-queries/till-session';

interface TillSessionState {
    tillSession: TillSession | null;
    setTillSession: (session: TillSession | null) => void;
    clearTillSession: () => void;
}

export const useTillSessionState = create<TillSessionState>((set) => ({
    tillSession: null,
    setTillSession: (session) => set({ tillSession: session }),
    clearTillSession: () => set({ tillSession: null }),
}));