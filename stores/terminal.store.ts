import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface TerminalConfigs {
    uniqueDeviceId: string;
    setUniqueDeviceId: (state: string) => void;
    configuredTerminalId: string;
    setConfiguredTerminalId: (state: string) => void;
}

export const useTerminalConfigsState = create<TerminalConfigs>()(
    persist(
        (set) => ({
            uniqueDeviceId: '',
            setUniqueDeviceId: (state) => set({ uniqueDeviceId: state }),
            configuredTerminalId: '',
            setConfiguredTerminalId: (state) => set({ configuredTerminalId: state }),
        }),
        {
            name: 'pos-terminal-config',
        },
    ),
);

export function getConfiguredTerminalId(): string {
    const configuredTerminalId = useTerminalConfigsState.getState().configuredTerminalId.trim();
    if (configuredTerminalId) return configuredTerminalId;

    const legacyTerminalId =
        typeof window !== 'undefined' ? window.localStorage.getItem('terminalId')?.trim() || '' : '';
    if (legacyTerminalId) {
        useTerminalConfigsState.getState().setConfiguredTerminalId(legacyTerminalId);
    }

    return legacyTerminalId;
}
