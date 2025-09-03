import ViewAccessDenied, { hasPermission, ViewAccessDeniedOptions } from '.';
import { useGetUserGroupPermissions } from '@/api-queries/user-groups/user-group-permissions';
import { PageLoader } from '../custom-components/PageLoader';
import { useAuthUser } from '@/stores/auth-user.store';

export interface PermissionGuardProps {
    module: string | string[];
    permission: string[];
    children: React.ReactNode;
    accessDeniedOptions?: ViewAccessDeniedOptions;
}

export default function PermissionGuard({ module, permission, children, accessDeniedOptions }: PermissionGuardProps) {
    const companyUserGroupId = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.groupId);
    const { data, isLoading } = useGetUserGroupPermissions({ companyUserGroupId });
    const userModulePermissions = data?.data?.rows;

    const isAllowed = Array.isArray(module)
        ? module.every((m) => hasPermission(userModulePermissions, m, permission))
        : hasPermission(userModulePermissions, module, permission);

    if (isLoading) return <PageLoader isLoading />;
    if (!isAllowed) return <ViewAccessDenied options={accessDeniedOptions} />;

    return <>{children}</>;
}
