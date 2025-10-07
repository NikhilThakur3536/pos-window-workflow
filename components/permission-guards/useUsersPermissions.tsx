import { useGetUsersPermissions } from '@/api-queries/user';
import { useNetworkStore } from '@/stores/network.store';

const useUsersPermissions = () => {
    const isOnline = useNetworkStore((state) => state.online);
    const userGroupPermissions = useGetUsersPermissions(isOnline)?.data?.data?.rows;

    return userGroupPermissions;
};

export default useUsersPermissions;
