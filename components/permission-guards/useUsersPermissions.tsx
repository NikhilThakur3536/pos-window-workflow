import { useGetUsersPermissions } from '@/api-queries/user';
import { useAuthUser } from '@/stores/auth-user.store';
import { useNetworkStore } from '@/stores/network.store';

const useUsersPermissions = () => {
    const isOnline = useNetworkStore((state) => state.online);
    const { isLoggedIn } = useAuthUser();

    const userGroupPermissions = useGetUsersPermissions(isOnline, isLoggedIn)?.data?.data?.rows;
    const selectedCompanyId = useAuthUser((state) => state.company?.id);
    const resolvedCompanyId = useAuthUser((state) => state.resolvedCompanyId);
    const isCompanyAdministrator = useAuthUser((state) => state.isCompanyAdministrator);
    const groupId = useAuthUser((state) => state.activeCompanyUserGroupId);

    // An administrator of the selected company with no assigned group sees every menu.
    // null is the existing "allow all" value understood by hasPermission.
    if (isCompanyAdministrator && !groupId && !!selectedCompanyId && resolvedCompanyId === selectedCompanyId) {
        return null;
    }

    return userGroupPermissions;
};

export default useUsersPermissions;
