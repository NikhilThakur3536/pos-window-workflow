import { useEffect } from 'react';
import { AUTH_TOKEN_KEY } from '@/lib/constant';
import { useAuthUser } from '@/stores/auth-user.store';
import { useTillSessionState } from '@/stores/till-session.store';

const MAX_TIMEOUT = 2_147_000_000;

export default function AuthSessionExpiry() {
    const token = useAuthUser((state) => state.user?.token);
    const sessionExpiresAt = useAuthUser((state) => state.sessionExpiresAt);
    const logout = useAuthUser((state) => state.logout);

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
