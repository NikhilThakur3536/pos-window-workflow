'use client';

import { useEffect, useRef } from 'react';
import { getCompanyContextFn } from '@/api-queries/child-company-context';
import { resolveCompanyRoleFromContext } from '@/lib/company-context';
import { COMPANY_CONTEXT_KEY, COMPANY_ROLE_CACHE_KEY } from '@/lib/constant';
import { useAuthUser } from '@/stores/auth-user.store';
import { useSelectedCompanyId } from './use-selected-company';

/** Cache entries are scoped by user so one user's roles never leak to another. */
const getCacheKey = (userId: string, companyId: string) => `${userId}:${companyId}`;

/** Roles previously resolved from company-context for this user + company. */
const readCachedCompanyRole = (userId: string, companyId: string): string | null => {
    try {
        const raw = localStorage.getItem(COMPANY_ROLE_CACHE_KEY);
        if (!raw) return null;
        const roles = JSON.parse(raw) as Record<string, string>;
        return roles[getCacheKey(userId, companyId)] ?? null;
    } catch {
        return null;
    }
};

export const cacheCompanyRole = (userId: string, companyId: string, groupId: string) => {
    try {
        const raw = localStorage.getItem(COMPANY_ROLE_CACHE_KEY);
        const roles = (raw ? JSON.parse(raw) : {}) as Record<string, string>;
        roles[getCacheKey(userId, companyId)] = groupId;
        localStorage.setItem(COMPANY_ROLE_CACHE_KEY, JSON.stringify(roles));
    } catch {
        // A cache failure must never block a successful online resolution.
    }
};

/**
 * Resolves the logged-in user's role for the currently selected company.
 *
 * The user object persisted at login keeps `companyUserGroups` from the login
 * company forever. That group id is only safe for that company. Once the user
 * picks another company (or a page is refreshed with another company selected),
 * the role must be read from `/api/company/users/company-context` using the new
 * `Company-Id` header. Nothing here ever falls back to the login-time group id.
 *
 * `resolvedCompanyId` is the handshake with consumers: they must not call
 * `companyUserGroupPermissions` until it matches the selected company.
 */
export const useResolveCompanyRole = () => {
    const isLoggedIn = useAuthUser((state) => state.isLoggedIn);
    const selectedCompanyId = useSelectedCompanyId();
    const homeCompanyId = useAuthUser((state) => state.homeCompanyId ?? state.user?.company?.id ?? null);
    const hasSwitchedCompany = useAuthUser((state) => state.hasSwitchedCompany);
    const setCompanyRole = useAuthUser((state) => state.setCompanyRole);
    const attemptedCompany = useRef<string | null>(null);

    useEffect(() => {
        if (!isLoggedIn || !selectedCompanyId) return;

        const userId = useAuthUser.getState().user?.id ?? '';

        // No switch yet: the login role belongs to the login company and is valid.
        if (!hasSwitchedCompany && selectedCompanyId === homeCompanyId) {
            const state = useAuthUser.getState();
            // company-context already resolved this company (at login): never overwrite it
            // with the login response's groups during navigation or a session refresh.
            if (
                state.resolvedCompanyId === selectedCompanyId &&
                (state.isCompanyAdministrator || state.activeCompanyUserGroupId)
            ) {
                return;
            }
            const groupId = state.user?.companyUserGroups?.[0]?.groupId ?? null;
            // Keep the administrator flag company-context already resolved for this company.
            const administrator = state.resolvedCompanyId === selectedCompanyId && state.isCompanyAdministrator;
            setCompanyRole({ companyId: selectedCompanyId, groupId, denied: !groupId && !administrator, administrator });
            return;
        }

        // After a switch (including a refresh with a non-home company selected),
        // always fetch the roles for the selected company.
        if (attemptedCompany.current === selectedCompanyId) return;
        attemptedCompany.current = selectedCompanyId;

        let cancelled = false;
        (async () => {
            try {
                // `setCompany` already updated the store, so the axios interceptor
                // sends the new company's Company-Id on this call.
                const response = await getCompanyContextFn({ companyId: selectedCompanyId });
                // Ignore a late answer for a company that is no longer selected.
                if (cancelled || useAuthUser.getState().company?.id !== selectedCompanyId) return;

                if (response?.data) {
                    localStorage.setItem(COMPANY_CONTEXT_KEY, JSON.stringify(response.data));
                }
                const { groupId, administrator, denied } = resolveCompanyRoleFromContext(response?.data);
                if (groupId && userId) cacheCompanyRole(userId, selectedCompanyId, groupId);
                // The same context response is the source of truth for terminal / till
                // state after a switch or refresh, not the original login session.
                useAuthUser.getState().applyCompanyTerminalContext({
                    companyId: selectedCompanyId,
                    terminalId: response?.data?.terminalId,
                    eligibleTills: response?.data?.eligibleTills,
                    installationId: response?.data?.installationId,
                    rosterAssignmentId: response?.data?.rosterAssignmentId,
                });
                setCompanyRole({ companyId: selectedCompanyId, groupId, denied, administrator });
            } catch (error) {
                if (cancelled || useAuthUser.getState().company?.id !== selectedCompanyId) return;
                // A genuine 403 from the backend is respected: no cached role is reused.
                // @ts-ignore
                if (error?.response?.status === 403) {
                    setCompanyRole({ companyId: selectedCompanyId, groupId: null, denied: true });
                    return;
                }
                // On a transient failure, reuse a role previously resolved from
                // company-context for THIS user + company (never the login role).
                const cachedGroupId = userId ? readCachedCompanyRole(userId, selectedCompanyId) : null;
                setCompanyRole({
                    companyId: selectedCompanyId,
                    groupId: cachedGroupId,
                    denied: !cachedGroupId,
                });
            }
        })();

        return () => {
            cancelled = true;
            // Allow a fresh lookup when the user switches back to this company.
            attemptedCompany.current = null;
        };
    }, [isLoggedIn, selectedCompanyId, homeCompanyId, hasSwitchedCompany, setCompanyRole]);
};

/** Whether the active role belongs to the selected company, and its access state. */
export const useCompanyRoleStatus = () => {
    const selectedCompanyId = useSelectedCompanyId();
    const resolvedCompanyId = useAuthUser((state) => state.resolvedCompanyId);
    const denied = useAuthUser((state) => state.companyAccessDenied);
    const groupId = useAuthUser((state) => state.activeCompanyUserGroupId);
    const isCompanyAdministrator = useAuthUser((state) => state.isCompanyAdministrator);

    const isReady = !!selectedCompanyId && resolvedCompanyId === selectedCompanyId;
    return {
        isReady,
        isDenied: isReady && denied,
        groupId,
        /** company-context returned administrator + canAccessCompany for the selected company. */
        isAdministrator: isReady && isCompanyAdministrator,
    };
};
