import { getCompanyContextFn } from '@/api-queries/child-company-context';
import type { CompanyContext } from '@/api-queries/child-company-context';
import { Company, getCompanyById } from '@/api-queries/company-details';
import { cacheCompanyRole } from '@/hooks/use-company-role';
import { COMPANY_CONTEXT_KEY } from '@/lib/constant';
import { useAuthUser } from '@/stores/auth-user.store';
import { useTillSessionState } from '@/stores/till-session.store';

export interface ApplyCompanyContextOptions {
    /** Required only before the login token has been written to the auth store. */
    token?: string;
    /** Login-time role is safe only for the company the user logged into. */
    fallbackGroupId?: string | null;
    cacheRole?: boolean;
}

/**
 * Role for the selected company from a company-context response. administrator +
 * canAccessCompany grants every menu even when companyUserGroups is empty; ordinary
 * users keep their assigned group. The previous company's group id is never used.
 */
export function resolveCompanyRoleFromContext(
    context: CompanyContext | null | undefined,
    fallbackGroupId: string | null = null,
): { groupId: string | null; administrator: boolean; denied: boolean } {
    const groups = context?.companyUserGroups ?? [];
    const groupId =
        groups.find((group) => !!group?.groupId)?.groupId ??
        context?.permissionGroup?.id ??
        context?.childPermissionGroupId ??
        fallbackGroupId ??
        null;
    const administrator = context?.administrator === true && context?.canAccessCompany === true;
    const denied = context?.canAccessCompany === false || (!groupId && !administrator);
    return { groupId, administrator, denied };
}

/** Thrown when a newer company switch started before this company-context call answered. */
export class StaleCompanyContextError extends Error {
    constructor() {
        super('A newer company selection replaced this one.');
        this.name = 'StaleCompanyContextError';
    }
}

// Increments on every applyCompanyContext call so a late answer for a previously
// selected company is ignored instead of overwriting the newer selection.
let latestContextRequest = 0;

export interface AppliedCompanyContext {
    context: CompanyContext;
    groupId: string | null;
    eligibleTills: NonNullable<CompanyContext['eligibleTills']>;
}

/**
 * The backend owns company, terminal and till context. Validate the new company first;
 * only after a successful response do we commit the company and replace the terminal /
 * eligible tills. A denied company therefore never becomes the selected company.
 */
export async function applyCompanyContext(
    company: Company,
    options: ApplyCompanyContextOptions = {},
): Promise<AppliedCompanyContext> {
    const requestId = ++latestContextRequest;
    const response = await getCompanyContextFn({ companyId: company.id, token: options.token });
    if (requestId !== latestContextRequest) throw new StaleCompanyContextError();
    if (response?.success === false) {
        const code = (response as { code?: string }).code;
        throw new Error(response.message || code || 'Company access was denied.');
    }

    const context = response?.data;
    if (!context) {
        throw new Error('The company context response was empty.');
    }

    const auth = useAuthUser.getState();
    const { groupId, administrator, denied } = resolveCompanyRoleFromContext(context, options.fallbackGroupId);
    // Empty eligibleTills only means no assigned counter; it never blocks back-office menus.
    const eligibleTills = context.eligibleTills ?? [];

    auth.setCompany(company);
    auth.applyCompanyTerminalContext({
        companyId: company.id,
        terminalId: context.terminalId,
        eligibleTills,
        installationId: context.installationId,
        rosterAssignmentId: context.rosterAssignmentId,
    });
    auth.setCompanyRole({ companyId: company.id, groupId, denied, administrator });

    // An open till session from the previous company can never be reused.
    useTillSessionState.getState().clearTillSession();

    if (typeof window !== 'undefined') {
        window.localStorage.setItem(COMPANY_CONTEXT_KEY, JSON.stringify(context));
    }
    if (options.cacheRole !== false && groupId && auth.user?.id) {
        cacheCompanyRole(auth.user.id, company.id, groupId);
    }

    return { context, groupId, eligibleTills };
}

/** The EXE company is decided by the terminal registration, never by the user picker. */
export async function resolveLoginCompany(
    companyId: string | undefined,
    company: Company | undefined,
    token: string,
): Promise<Company | undefined> {
    if (!companyId) return company;
    if (company?.id === companyId) return company;

    // The response normally contains the company, but fall back to the backend rather
    // than trusting a partially populated login payload.
    const response = await getCompanyById(companyId, token);
    return response?.data;
}
