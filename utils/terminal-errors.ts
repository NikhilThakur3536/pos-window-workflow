export const NO_TILL_ASSIGNED_MESSAGE = 'No till assigned in this company';

const terminalErrorActions: Record<string, string> = {
    TERMINAL_CLIENT_TYPE_REQUIRED: 'This login is missing its client type header. Update the app and try again.',
    TERMINAL_ID_REQUIRED: 'Open EXE Terminal Setup and register this counter before logging in.',
    TERMINAL_INSTALLATION_REQUIRED: 'Restore or create this EXE installation ID, then try again.',
    TERMINAL_INSTALLATION_CONFLICT: 'This installation belongs to another till. Ask an admin to correct the mapping.',
    TERMINAL_MAPPING_CONFLICT: 'Ask an admin to correct the duplicate or missing till mapping.',
    TERMINAL_ASSIGNMENT_AMBIGUOUS: 'Ask an admin to correct the cashier assignment or current roster.',
    TERMINAL_NOT_ASSIGNED: 'POS access is blocked. Ask an admin to assign this cashier to a till.',
    TERMINAL_NOT_AUTHORISED: "POS access is blocked. Ask an admin to correct this user's till access.",
};

/**
 * These codes are contractual: the backend wording is authoritative and must be shown
 * unchanged. In particular, TERMINAL_ALREADY_REGISTERED and
 * TERMINAL_INSTALLATION_MISMATCH must not be softened by a local phrase.
 */
export const BACKEND_MESSAGE_ERROR_CODES = new Set([
    'COMPANY_ACCESS_DENIED',
    'COUNTER_COMPANY_ACCESS_DENIED',
    'COUNTER_COMPANY_MISMATCH',
    'TILL_COMPANY_MISMATCH',
    'TERMINAL_ALREADY_REGISTERED',
    'TERMINAL_INSTALLATION_MISMATCH',
]);

export function getTerminalErrorMessage(value: unknown, fallback = 'Terminal operation failed.'): string {
    if (typeof value !== 'string' || !value.trim()) return fallback;
    const message = value.trim();
    return terminalErrorActions[message] || message;
}

type ApiErrorLike = {
    response?: { data?: { code?: string; error?: string; message?: unknown } };
    message?: string;
    code?: string;
};

export function getApiErrorCode(error: unknown): string | undefined {
    const apiError = error as ApiErrorLike | undefined;
    const code = apiError?.response?.data?.code || apiError?.code;
    return typeof code === 'string' ? code : undefined;
}

/** Extracts the backend's message without rewriting contractual error codes. */
export function getApiErrorMessage(error: unknown, fallback = 'The request could not be completed.'): string {
    if (typeof error === 'string') return getTerminalErrorMessage(error, fallback);
    const apiError = error as ApiErrorLike | undefined;
    const data = apiError?.response?.data;
    const message = data?.message ?? data?.error ?? apiError?.message;
    if (typeof message === 'string' && message.trim()) return message.trim();
    const code = getApiErrorCode(error);
    return code ? getTerminalErrorMessage(code, fallback) : fallback;
}
