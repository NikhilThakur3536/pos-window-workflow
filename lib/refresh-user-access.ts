import type { QueryClient } from '@tanstack/react-query';
import { getCompanyContextFn } from '@/api-queries/child-company-context';
import { apiUrls } from '@/api-queries';
import { cacheCompanyRole } from '@/hooks/use-company-role';
import { resolveCompanyRoleFromContext } from '@/lib/company-context';
import { COMPANY_CONTEXT_KEY } from '@/lib/constant';
import { setDBData } from '@/offline/db';
import { useAuthUser } from '@/stores/auth-user.store';
import { getApiKey, getIDBKey } from '@/utils/helpers';

/**
 * Re-reads the logged-in user's groups, permissions and menus after their group changed.
 * Everything cached is replaced, never merged: company-context decides the new group, the
 * old permission rows are dropped from memory and the offline copy, and the permissions
 * query then fetches the new group's rows (which is what the menus are built from).
 * Terminal and till state is left alone, so an open till session is not disturbed.
 */
export async function refreshLoggedInUserAccess(queryClient: QueryClient): Promise<void> {
    const auth = useAuthUser.getState();
    const company = auth.company;
    if (!auth.isLoggedIn || !company) return;

    const response = await getCompanyContextFn({ companyId: company.id });
    // The user switched company while this was in flight.
    if (useAuthUser.getState().company?.id !== company.id) return;
    const context = response?.data;
    if (response?.success === false || !context) {
        throw new Error(response?.message || 'Could not refresh the company access.');
    }

    const { groupId, administrator, denied } = resolveCompanyRoleFromContext(context);

    if (typeof window !== 'undefined') {
        window.localStorage.setItem(COMPANY_CONTEXT_KEY, JSON.stringify(context));
    }
    if (groupId && auth.user?.id) cacheCompanyRole(auth.user.id, company.id, groupId);

    // Offline copies of the old group's permissions must not be served again.
    const legacyKey = getIDBKey(apiUrls.userGroupPermissions);
    await setDBData(`${legacyKey}_${company.id}`, null);
    await setDBData(legacyKey, null);

    // Replace the old group list on the stored user, and the active role used for permissions.
    useAuthUser.setState((state) => ({
        user: state.user ? { ...state.user, companyUserGroups: (context.companyUserGroups ?? []) as never } : state.user,
    }));
    useAuthUser.getState().setCompanyRole({ companyId: company.id, groupId, denied, administrator });

    queryClient.removeQueries({ queryKey: [getApiKey(apiUrls.userGroupPermissions)] });
}
