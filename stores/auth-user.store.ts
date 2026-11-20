import { EligibleTill, User } from '@/api-queries/auth';
import { Company } from '@/api-queries/company-details';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UserStore extends User {
    token: string;
    terminalId?: string;
    sessionId?: string;
    clientType?: string;
    installationId?: string;
    eligibleTills?: EligibleTill[];
    rosterAssignmentId?: string;
}

type CurrencyDetails = UserStore['currency'];

/**
 * Role state for the *selected* company.
 *
 * `user.companyUserGroups` is captured at login and is only valid for the company
 * the user logged into. After a company switch the role must come from
 * `/api/company/users/company-context` for the selected company; nothing may reuse
 * the login-time group id. `resolvedCompanyId` records which company the active
 * role belongs to so consumers can wait until it matches the selected company.
 */
interface CompanyRoleState {
    homeCompanyId: string | null;
    activeCompanyUserGroupId: string | null;
    resolvedCompanyId: string | null;
    companyAccessDenied: boolean;
    hasSwitchedCompany: boolean;
}

interface AuthUser extends CompanyRoleState {
    user: UserStore | null;
    currency: { code: string; symbol: string } | null;
    isLoggedIn: boolean;
    company: Company | null;
    sessionExpiresAt: string | null;
    login: (user: UserStore, currency: CurrencyDetails, sessionExpiresAt?: string) => void;
    updateSession: (session: Partial<UserStore>) => void;
    setCompany: (company: Company) => void;
    setCompanyRole: (role: { companyId: string; groupId: string | null; denied: boolean }) => void;
    logout: () => void;
}

export const useAuthUser = create<AuthUser>()(
    persist(
        (set) => ({
            user: null,
            currency: null,
            company: null,
            isLoggedIn: false,
            sessionExpiresAt: null,
            homeCompanyId: null,
            activeCompanyUserGroupId: null,
            resolvedCompanyId: null,
            companyAccessDenied: false,
            hasSwitchedCompany: false,
            login: (user: UserStore, currency: CurrencyDetails, sessionExpiresAt) =>
                set({
                    user,
                    isLoggedIn: true,
                    currency,
                    sessionExpiresAt: sessionExpiresAt || null,
                    // The login role is only valid for the login company. It is used
                    // until a company switch forces a fresh company-context lookup.
                    homeCompanyId: user.company?.id ?? null,
                    activeCompanyUserGroupId: user.companyUserGroups?.[0]?.groupId ?? null,
                    resolvedCompanyId: user.company?.id ?? null,
                    companyAccessDenied: false,
                    hasSwitchedCompany: false,
                }),
            updateSession: (session) =>
                set((state) => ({ user: state.user ? { ...state.user, ...session } : null })),
            setCompany: (company: Company) =>
                set((state) => ({
                    company,
                    // Any selection other than the login company means the login-time
                    // group id can never be trusted again, even after a refresh.
                    hasSwitchedCompany:
                        state.hasSwitchedCompany ||
                        (!!company && company.id !== (state.homeCompanyId ?? state.user?.company?.id)),
                    companyAccessDenied: false,
                })),
            setCompanyRole: ({ companyId, groupId, denied }) =>
                set({
                    activeCompanyUserGroupId: groupId,
                    resolvedCompanyId: companyId,
                    companyAccessDenied: denied,
                }),
            logout: () =>
                set({
                    user: null,
                    isLoggedIn: false,
                    currency: null,
                    company: null,
                    sessionExpiresAt: null,
                    homeCompanyId: null,
                    activeCompanyUserGroupId: null,
                    resolvedCompanyId: null,
                    companyAccessDenied: false,
                    hasSwitchedCompany: false,
                }),
        }),
        {
            name: 'pos-auth-store',
        },
    ),
);
