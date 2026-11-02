import { useEffect } from 'react';
import { AUTH_TOKEN_KEY } from '@/lib/constant';
import { useAuthUser } from '@/stores/auth-user.store';
import { useTillSessionState } from '@/stores/till-session.store';
import { getActiveTillSession, getCurrentUserSession, isTillSessionActive } from '@/api-queries/till-session';
import { queryClient } from '@/components/query-client';
import { toast } from 'sonner';

const MAX_TIMEOUT = 2_147_000_000;

export default function AuthSessionExpiry() {
    const token = useAuthUser((state) => state.user?.token);
    const sessionExpiresAt = useAuthUser((state) => state.sessionExpiresAt);
    const logout = useAuthUser((state) => state.logout);

    useEffect(() => {
        if (!token) return;
        let cancelled = false;

        const restoreSession = async () => {
            let mustEndSession = false;
            try {
                const response = await getCurrentUserSession();
                if (cancelled) return;
                const current = response.data;
                const storedUser = useAuthUser.getState().user;
                if (
                    current?.terminalId &&
                    storedUser?.terminalId &&
                    current.terminalId !== storedUser.terminalId
                ) {
                    mustEndSession = true;
                    throw new Error('TERMINAL_INSTALLATION_MISMATCH: Sign in again using the registered terminal.');
                }
                if (current) {
                    useAuthUser.getState().updateSession({
                        sessionId: current.sessionId || storedUser?.sessionId,
                        clientType: current.clientType || storedUser?.clientType,
                        terminalId: current.terminalId || storedUser?.terminalId,
                        installationId: current.installationId || storedUser?.installationId,
                        eligibleTills: current.eligibleTills || storedUser?.eligibleTills,
                    });
                }

                if (!current?.terminalId && !storedUser?.terminalId) {
                    throw new Error('This login has no terminal assignment. Ask an admin to configure it and sign in again.');
                }
            } catch (error) {
                if (cancelled) return;
                console.error('Failed to restore current login session:', error);
                const storedUser = useAuthUser.getState().user;
                if (mustEndSession || !storedUser?.terminalId) {
                    window.localStorage.removeItem(AUTH_TOKEN_KEY);
                    useTillSessionState.getState().clearTillSession();
                    useAuthUser.getState().logout();
                    queryClient.clear();
                    toast.error(error instanceof Error ? error.message : 'Session has no terminal assignment.');
                    if (window.location.pathname !== '/auth/login') {
                        window.location.replace('/auth/login');
                    }
                    return;
                }
            }

            try {
                const response = await getActiveTillSession();
                if (cancelled) return;
                if (isTillSessionActive(response.data)) {
                    useTillSessionState.getState().setTillSession(response.data);
                } else {
                    useTillSessionState.getState().clearTillSession();
                }
            } catch (error) {
                if (!cancelled) console.error('Failed to restore active till session:', error);
            }
        };

        void restoreSession();
        return () => {
            cancelled = true;
        };
    }, [token]);

    useEffect(() => {
        if (!token || !sessionExpiresAt) return;

        const expiresAt = Date.parse(sessionExpiresAt);
        if (!Number.isFinite(expiresAt)) return;

        let timeout: ReturnType<typeof setTimeout> | undefined;
        let sessionEnded = false;
        const checkExpiry = () => {
            if (sessionEnded) return;

            const remaining = expiresAt - Date.now();
            if (remaining > 0) {
                if (timeout) clearTimeout(timeout);
                timeout = setTimeout(checkExpiry, Math.min(remaining, MAX_TIMEOUT));
                return;
            }

            sessionEnded = true;
            window.localStorage.removeItem(AUTH_TOKEN_KEY);
            window.localStorage.removeItem('companyContext');
            useTillSessionState.getState().clearTillSession();
            logout();
            queryClient.clear();

            if (window.location.pathname !== '/auth/login') {
                window.location.replace('/auth/login');
            }
        };
        const checkWhenActive = () => {
            if (document.visibilityState === 'visible') checkExpiry();
        };

        checkExpiry();
        window.addEventListener('focus', checkWhenActive);
        document.addEventListener('visibilitychange', checkWhenActive);

        return () => {
            if (timeout) clearTimeout(timeout);
            window.removeEventListener('focus', checkWhenActive);
            document.removeEventListener('visibilitychange', checkWhenActive);
        };
    }, [token, sessionExpiresAt, logout]);

    return null;
}
