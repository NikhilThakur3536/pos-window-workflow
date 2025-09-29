import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TerminalConfigs {
    uniqueDeviceId: string;
    setUniqueDeviceId: (state: string) => void;
}

export const useTerminalConfigsState = create<TerminalConfigs>()(
    persist(
        (set) => ({
            uniqueDeviceId: '',
            setUniqueDeviceId: (state) => set({ uniqueDeviceId: state }),
        }),
        {
            name: 'retail-pos-terminal-config',
        },
    ),
);
