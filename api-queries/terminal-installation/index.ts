import axios from 'axios';
import { getApiBaseUrl } from '@/lib/constant';
import { getApiErrorCode, getApiErrorMessage } from '@/utils/terminal-errors';

const REQUEST_TIMEOUT_MS = 15000;
const WEB_CLIENT_TYPE = 'WEB';

export interface AdminSession {
    token: string;
    companyId?: string;
}

export interface CompanyOption {
    id: string;
    companyName?: string;
    status?: string;
}

export interface RecoveryTill {
    id: string;
    companyId?: string;
    name?: string;
    tillNumber?: string;
    terminalId?: string;
    installationId?: string | null;
    installationRegisteredAt?: string | null;
    status?: string;
    currentShift?: unknown;
    openShifts?: unknown[];
    currentRosters?: unknown[];
}

export interface TerminalRegistrationResult {
    success: boolean;
    terminalId?: string;
    installationId?: string;
    companyId?: string;
    tillId?: string;
    duplicate?: boolean;
    registered?: boolean;
    message?: string;
}

export interface TerminalResetResult {
    success: boolean;
    message?: string;
}

const adminHeaders = (admin: AdminSession, companyId?: string): Record<string, string> => ({
    Authorization: `Bearer ${admin.token}`,
    ...(companyId ? { 'Company-Id': companyId } : {}),
    'X-Client-Type': WEB_CLIENT_TYPE,
    'Content-Type': 'application/json',
});

export async function adminLoginForTerminalSetup(payload: {
    staffNumber: number;
    password: string;
    domainId: string;
    deviceType?: string;
}): Promise<AdminSession> {
    const response = await axios.post(
        `${getApiBaseUrl()}/api/company/users/login`,
        {
            staffNumber: payload.staffNumber,
            password: payload.password,
            domainId: payload.domainId,
            posLogin: false,
            ...(payload.deviceType ? { deviceType: payload.deviceType } : {}),
        },
        { headers: { 'X-Client-Type': WEB_CLIENT_TYPE, 'Content-Type': 'application/json' }, timeout: REQUEST_TIMEOUT_MS },
    );
    const body = response.data?.data ?? response.data;
    const token = body?.token;
    if (!token) throw new Error('Admin login did not return a token.');
    return {
        token,
        companyId: body?.user?.companyId || body?.user?.company?.id || undefined,
    };
}

export async function fetchCompaniesForTerminalSetup(admin: AdminSession): Promise<CompanyOption[]> {
    const response = await axios.get(`${getApiBaseUrl()}/api/domain/company/all`, {
        params: { limit: 1000, offset: 0 },
        headers: adminHeaders(admin),
        timeout: REQUEST_TIMEOUT_MS,
    });
    const data = response.data?.data ?? response.data;
    const rows = Array.isArray(data?.rows) ? data.rows : Array.isArray(data) ? data : [];
    return rows.filter((company: CompanyOption | null): company is CompanyOption => !!company?.id);
}

export async function fetchTillsForTerminalSetup(
    admin: AdminSession,
    companyId: string,
    search: string,
): Promise<RecoveryTill[]> {
    // Admin recovery contract: POST /api/company/till/list with Company-Id and a
    // 10-row page filtered by the exact existing Terminal ID.
    const response = await axios.post(
        `${getApiBaseUrl()}/api/company/till/list`,
        { limit: 10, offset: 0, search },
        { headers: adminHeaders(admin, companyId), timeout: REQUEST_TIMEOUT_MS },
    );
    const data = response.data?.data ?? response.data;
    const rows = Array.isArray(data?.rows) ? data.rows : Array.isArray(data) ? data : [];
    return rows.filter((till: RecoveryTill | null): till is RecoveryTill => !!till?.id);
}

export async function registerTerminalInstallation(payload: {
    admin: AdminSession;
    companyId: string;
    terminalId: string;
    installationId: string;
}): Promise<TerminalRegistrationResult> {
    const response = await axios.post(
        `${getApiBaseUrl()}/api/company/till/installation/register`,
        { terminalId: payload.terminalId, installationId: payload.installationId },
        {
            headers: adminHeaders(payload.admin, payload.companyId),
            timeout: REQUEST_TIMEOUT_MS,
        },
    );
    const data = response.data?.data ?? response.data;
    return {
        success:
            response.data?.success === true || data?.registered === true || data?.duplicate === true,
        terminalId: data?.terminalId,
        installationId: data?.installationId,
        companyId: data?.companyId || payload.companyId,
        tillId: data?.tillId,
        duplicate: data?.duplicate === true,
        registered: data?.registered === true,
        message: response.data?.message || data?.message,
    };
}

export async function resetTerminalInstallation(payload: {
    admin: AdminSession;
    companyId: string;
    terminalId: string;
    installationId: string;
}): Promise<TerminalResetResult> {
    const response = await axios.post(
        `${getApiBaseUrl()}/api/company/till/installation/reset`,
        {
            terminalId: payload.terminalId,
            installationId: payload.installationId,
            reason: 'EXE reinstalled and local terminal identity was lost',
        },
        {
            headers: adminHeaders(payload.admin, payload.companyId),
            timeout: REQUEST_TIMEOUT_MS,
        },
    );
    const data = response.data?.data ?? response.data;
    return {
        success: response.data?.success !== false,
        message: response.data?.message || data?.message,
    };
}

export function isNetworkTimeout(error: unknown): boolean {
    const code = getApiErrorCode(error)?.toUpperCase();
    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT' || code === 'ERR_NETWORK') return true;
    const axiosError = error as { isAxiosError?: boolean; response?: unknown } | undefined;
    return axiosError?.isAxiosError === true && !axiosError.response;
}

export function isAlreadyRegisteredError(error: unknown): boolean {
    return getApiErrorCode(error) === 'TERMINAL_ALREADY_REGISTERED';
}

export function isInstallationConflictError(error: unknown): boolean {
    return getApiErrorCode(error) === 'TERMINAL_INSTALLATION_CONFLICT';
}

export function isScopeCorrectionError(error: unknown): boolean {
    const code = getApiErrorCode(error);
    return (
        code === 'COUNTER_COMPANY_MISMATCH' ||
        code === 'COUNTER_COMPANY_ACCESS_DENIED' ||
        code === 'TILL_COMPANY_MISMATCH' ||
        code === 'COMPANY_ACCESS_DENIED' ||
        code === 'STORE_MISMATCH'
    );
}

export function terminalSetupErrorMessage(error: unknown, fallback: string): string {
    return getApiErrorMessage(error, fallback);
}
