import { useGetUsersPermissions } from '@/api-queries/user';
import { useCompanyRoleStatus } from '@/hooks/use-company-role';
import { useAuthUser } from '@/stores/auth-user.store';
import { useNetworkStore } from '@/stores/network.store';

/**
 * The one permission source for menus, route guards and pages, built from the role
 * company-context resolved for the selected company.
 * - permissions: null = administrator (administrator + canAccessCompany), every module
 *   allowed even with no groups; rows = an ordinary user's group permissions;
 *   undefined = not resolved yet.
 * - isLoading: true until the role and permissions for the selected company are known,
 *   so callers show a loader rather than a temporary "Access Denied".
 */
export const useCompanyPermissions = () => {
    const isOnline = useNetworkStore((state) => state.online);
    const isLoggedIn = useAuthUser((state) => state.isLoggedIn);
    const { isReady, isAdministrator } = useCompanyRoleStatus();

    const query = useGetUsersPermissions(isOnline, isLoggedIn && !isAdministrator);

    if (isReady && isAdministrator) {
        return { permissions: null, isLoading: false, isAdministrator: true };
    }
    return {
        permissions: query.data?.data?.rows,
        isLoading: !isReady || query.isLoading,
        isAdministrator: false,
    };
};

const useUsersPermissions = () => useCompanyPermissions().permissions;

export default useUsersPermissions;
