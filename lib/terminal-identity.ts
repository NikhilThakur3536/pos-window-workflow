import type { TerminalIdentity } from '@/stores/terminal.store';
import { useTerminalConfigsState } from '@/stores/terminal.store';

export const TERMINAL_IDENTITY_MISSING_MESSAGE =
    'Terminal setup was not found. Restore the identity backup or contact an administrator to recover this till.';

export type TerminalIdentityStatus = 'valid' | 'missing' | 'corrupt' | 'invalid' | 'write-failed';

export interface TerminalIdentityResult {
    success: boolean;
    status: TerminalIdentityStatus;
    identity?: TerminalIdentity;
    restoredFromBackup?: boolean;
    error?: string;
    path?: string;
}

interface ElectronTerminalIdentityApi {
    getTerminalIdentity?: () => Promise<TerminalIdentityResult>;
    saveTerminalIdentity?: (identity: TerminalIdentity) => Promise<TerminalIdentityResult>;
}

function getElectronIdentityApi(): ElectronTerminalIdentityApi | undefined {
    if (typeof window === 'undefined') return undefined;
    return (window as unknown as { electronAPI?: ElectronTerminalIdentityApi }).electronAPI;
}

export function isElectronIdentityAvailable(): boolean {
    return !!getElectronIdentityApi()?.getTerminalIdentity;
}

export async function readTerminalIdentity(): Promise<TerminalIdentityResult> {
    const api = getElectronIdentityApi();
    if (!api?.getTerminalIdentity) {
        return {
            success: false,
            status: 'missing',
            error: TERMINAL_IDENTITY_MISSING_MESSAGE,
        };
    }
    try {
        return await api.getTerminalIdentity();
    } catch (error) {
        return {
            success: false,
            status: 'corrupt',
            error: error instanceof Error ? error.message : TERMINAL_IDENTITY_MISSING_MESSAGE,
        };
    }
}

export async function writeTerminalIdentity(identity: TerminalIdentity): Promise<TerminalIdentityResult> {
    const api = getElectronIdentityApi();
    if (!api?.saveTerminalIdentity) {
        return {
            success: false,
            status: 'write-failed',
            error: 'Persistent terminal identity is only available in the desktop app.',
        };
    }
    try {
        return await api.saveTerminalIdentity(identity);
    } catch (error) {
        return {
            success: false,
            status: 'write-failed',
            error: error instanceof Error ? error.message : 'Could not save the terminal identity file.',
        };
    }
}

/** Restore the ProgramData file into the in-memory store used for login headers. */
export function hydrateTerminalIdentity(identity: TerminalIdentity): void {
    useTerminalConfigsState.getState().setIdentity(identity);
}
