import ViewAccessDenied, { hasPermission, ViewAccessDeniedOptions } from '.';
import { PageLoader } from '../custom-components/PageLoader';
import { useAuthUser } from '@/stores/auth-user.store';
import { useGetUsersPermissions } from '@/api-queries/user';
import { useNetworkStore } from '@/stores/network.store';

export interface PermissionGuardProps {
    module: string | string[];
    permission: string[];
    children: React.ReactNode;
    accessDeniedOptions?: ViewAccessDeniedOptions;
}

export default function PermissionGuard({ module, permission, children, accessDeniedOptions }: PermissionGuardProps) {
    const isOnline = useNetworkStore((state) => state.online);

    const companyUserGroupId = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.groupId);
    const { data, isLoading } = useGetUsersPermissions({ companyUserGroupId }, isOnline);
    const userModulePermissions = data?.data?.rows;

    const isAllowed = Array.isArray(module)
        ? module.every((m) => hasPermission(userModulePermissions, m, permission))
        : hasPermission(userModulePermissions, module, permission);

    if (isLoading) return <PageLoader isLoading />;
    if (!isAllowed) return <ViewAccessDenied options={accessDeniedOptions} />;

    return <>{children}</>;
}
