import { AUTH_TOKEN_KEY, COMPANY_CONTEXT_KEY, COMPANY_ROLE_CACHE_KEY } from '@/lib/constant';

export const LOGIN_PATH = '/auth/login';

// Clears every piece of client-side auth state:
//   - the persisted auth token,
//   - the signed-in user together with their selected company / group,
//   - the fetched company context (which also caches the user's permissions),
//   - cached permissions / user groups and every other cached API response,
//   - the open till session,
//   - the offline database.
//
// The server session is ended separately by `logoutUser`. Imports are dynamic so this
// module can be pulled in from anywhere (including the api layer's error path) without
// creating a module-initialisation cycle.
export async function clearLocalAuthSession(): Promise<void> {
    const [{ clearDB }, { useTillSessionState }, { useAuthUser }, { queryClient }] = await Promise.all([
        import('@/offline/db'),
        import('@/stores/till-session.store'),
        import('@/stores/auth-user.store'),
        import('@/components/query-client'),
    ]);

    await clearDB().catch((error) => console.error('Failed to clear offline data during logout:', error));

    if (typeof window !== 'undefined') {
        window.localStorage.removeItem(AUTH_TOKEN_KEY);
        window.localStorage.removeItem(COMPANY_CONTEXT_KEY);
        window.localStorage.removeItem(COMPANY_ROLE_CACHE_KEY);
    }

    useTillSessionState.getState().clearTillSession();
    // Drops cached permissions, user groups and every other cached API response.
    queryClient.clear();
    // Clears the persisted user / selected company / group and flips isLoggedIn off.
    useAuthUser.getState().logout();
}

export const MY_SHIFT_PATH = '/point-of-sale/my-shift';

// Issue 393: the backend refuses to log out a login that owns an OPEN till shift
// (HTTP 409, code SHIFT_HANDOVER_REQUIRED). The login must stay signed in so the cashier
// can complete cash-up and handover, so this error is never swallowed or followed by a
// local cleanup.
export class ShiftHandoverRequiredError extends Error {
    readonly shiftId?: string;
    readonly tillId?: string;
    readonly nextAction?: string;

    constructor(message: string, data?: { shiftId?: string; tillId?: string; nextAction?: string }) {
        super(message);
        this.name = 'ShiftHandoverRequiredError';
        this.shiftId = data?.shiftId;
        this.tillId = data?.tillId;
        this.nextAction = data?.nextAction;
    }
}

export const isShiftHandoverRequiredError = (error: unknown): error is ShiftHandoverRequiredError =>
    error instanceof ShiftHandoverRequiredError;

const DEFAULT_HANDOVER_MESSAGE = 'Complete cash-up and handover before logging out of an open till shift.';

function toShiftHandoverRequiredError(error: unknown): ShiftHandoverRequiredError | null {
    const response = (error as { response?: { status?: number; data?: Record<string, any> } })?.response;
    const body = response?.data;
    if (body?.code !== 'SHIFT_HANDOVER_REQUIRED' && !(response?.status === 409 && body?.data?.nextAction)) return null;
    return new ShiftHandoverRequiredError(body?.message || DEFAULT_HANDOVER_MESSAGE, body?.data || undefined);
}

// Best-effort server logout. Bounded by a timeout so a hung backend cannot delay the
// local cleanup; the caller clears local storage regardless of the outcome, except when
// the backend blocks the logout for an open shift (ShiftHandoverRequiredError is thrown).
async function notifyServerLogout(timeoutMs: number): Promise<void> {
    try {
        const { userLogoutFn } = await import('@/api-queries/auth');
        await Promise.race([
            userLogoutFn(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('Logout request timed out')), timeoutMs)),
        ]);
    } catch (error) {
        const blocked = toShiftHandoverRequiredError(error);
        if (blocked) throw blocked;
        console.error('Server logout request failed; local session data was still cleared:', error);
    }
}

function redirectToLogin(): void {
    if (typeof window === 'undefined') return;
    if (window.location.pathname !== LOGIN_PATH) {
        window.location.replace(LOGIN_PATH);
    }
}

// Ends the session end to end: best-effort server logout (so the backend session is
// revoked), then local cleanup and a redirect to the login screen. When the backend blocks
// the logout for an open shift, nothing is cleared and ShiftHandoverRequiredError is thrown
// so the caller can show the message and open My Shift / Cash-Up.
export async function logoutUser(options?: {
    /** When false, skip the server call (the session already ended server-side). */
    notifyServer?: boolean;
    /** When false, the caller handles navigation instead of redirecting here. */
    redirect?: boolean;
    serverTimeoutMs?: number;
}): Promise<void> {
    if (options?.notifyServer !== false) {
        await notifyServerLogout(options?.serverTimeoutMs ?? 10_000);
    }
    await clearLocalAuthSession();
    if (options?.redirect !== false) redirectToLogin();
}
