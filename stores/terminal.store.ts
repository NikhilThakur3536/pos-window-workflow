import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface TerminalIdentity {
    companyId: string;
    tillId: string;
    terminalId: string;
    installationId: string;
}

interface TerminalConfigs {
    uniqueDeviceId: string;
    setUniqueDeviceId: (state: string) => void;
    /** Confirmed company binding from terminal-identity.json. */
    companyId: string;
    setCompanyId: (state: string) => void;
    /** Existing till binding from terminal-identity.json. Recovery must reuse it. */
    tillId: string;
    setTillId: (state: string) => void;
    configuredTerminalId: string;
    setConfiguredTerminalId: (state: string) => void;
    installationId: string;
    setInstallationId: (state: string) => void;
    setIdentity: (identity: TerminalIdentity) => void;
    /**
     * Explicit registration flag. Older installations only had configuredTerminalId,
     * so `undefined` means "infer from a valid saved id" for backwards compatibility.
     * `false` is set when the backend rejects this PC's registration.
     */
    registered?: boolean;
    setRegistered: (registered: boolean) => void;
    clearTerminalRegistration: () => void;
}

// Main tills used to share this placeholder. A PC that saved it but never completed
// registration must run Terminal Setup again with the company's real terminal id.
export const LEGACY_UNREGISTERED_TERMINAL_ID = 'UNASSIGNED-TILL-01';

export const isLegacyUnregisteredTerminalId = (terminalId?: string | null): boolean =>
    (terminalId || '').trim().toUpperCase() === LEGACY_UNREGISTERED_TERMINAL_ID;

export const useTerminalConfigsState = create<TerminalConfigs>()(
    persist(
        (set) => ({
            uniqueDeviceId: '',
            setUniqueDeviceId: (state) => set({ uniqueDeviceId: state }),
            companyId: '',
            setCompanyId: (state) => set({ companyId: state }),
            tillId: '',
            setTillId: (state) => set({ tillId: state }),
            configuredTerminalId: '',
            setConfiguredTerminalId: (state) =>
                set({
                    configuredTerminalId: state,
                    registered: !!state && !isLegacyUnregisteredTerminalId(state),
                }),
            installationId: '',
            setInstallationId: (state) => set({ installationId: state }),
            setIdentity: (identity) =>
                set({
                    companyId: identity.companyId,
                    tillId: identity.tillId,
                    configuredTerminalId: identity.terminalId,
                    installationId: identity.installationId,
                    registered: true,
                }),
            registered: undefined,
            setRegistered: (registered) => set({ registered }),
            clearTerminalRegistration: () =>
                set({ companyId: '', tillId: '', configuredTerminalId: '', registered: false }),
        }),
        {
            name: 'pos-terminal-config',
        },
    ),
);

export function getConfiguredTerminalId(): string {
    const terminalId = useTerminalConfigsState.getState().configuredTerminalId.trim();
    return isLegacyUnregisteredTerminalId(terminalId) ? '' : terminalId;
}

/** Read-only so login/header code never creates a new identity as a side effect. */
export function getSavedInstallationId(): string {
    return useTerminalConfigsState.getState().installationId?.trim() || '';
}

export function clearTerminalRegistration(): void {
    useTerminalConfigsState.getState().clearTerminalRegistration();
}

/**
 * Step 1 of the EXE flow: terminalId, installationId and registered are all local.
 * A legacy placeholder never counts as a registered terminal.
 */
export function isTerminalRegistered(): boolean {
    const state = useTerminalConfigsState.getState();
    const terminalId = getConfiguredTerminalId();
    if (!terminalId || !state.installationId?.trim()) return false;
    if (state.registered === false) return false;
    // Older persisted installs may not have the explicit flag. A real terminal id
    // saved by the old setup flow means registration already succeeded.
    return state.registered === true || state.registered === undefined;
}

/** Generate an Installation ID only after recovery/reset explicitly authorises it. */
export function createInstallationId(): string {
    return typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `installation-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function getOrCreateInstallationId(): string {
    const existing = getSavedInstallationId();
    if (existing) return existing;

    const installationId = createInstallationId();
    useTerminalConfigsState.getState().setInstallationId(installationId);
    return installationId;
}
