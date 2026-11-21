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
    const response = await getCompanyContextFn({ companyId: company.id, token: options.token });
    if (response?.success === false) {
        const code = (response as { code?: string }).code;
        throw new Error(response.message || code || 'Company access was denied.');
    }

    const context = response?.data;
    if (!context) {
        throw new Error('The company context response was empty.');
    }

    const auth = useAuthUser.getState();
    const groups = context.companyUserGroups ?? [];
    const groupId =
        groups.find((group) => !!group?.groupId)?.groupId ??
        context.permissionGroup?.id ??
        context.childPermissionGroupId ??
        options.fallbackGroupId ??
        null;
    const eligibleTills = context.eligibleTills ?? [];

    auth.setCompany(company);
    auth.applyCompanyTerminalContext({
        companyId: company.id,
        terminalId: context.terminalId,
        eligibleTills,
        installationId: context.installationId,
        rosterAssignmentId: context.rosterAssignmentId,
    });
    auth.setCompanyRole({ companyId: company.id, groupId, denied: !groupId });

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
