import ViewAccessDenied, { hasPermission, ViewAccessDeniedOptions } from '.';
import { PageLoader } from '../custom-components/PageLoader';
import { useCompanyPermissions } from './useUsersPermissions';

export interface AnyOfPermissionGuardProps {
    modules: string[];
    permission: string[];
    children: React.ReactNode;
    accessDeniedOptions?: ViewAccessDeniedOptions;
}

export default function AnyOfPermissionGuard({
    modules,
    permission,
    children,
    accessDeniedOptions,
}: AnyOfPermissionGuardProps) {
    // Same shared company permission state as PermissionGuard and the menus.
    const { permissions: userModulePermissions, isLoading } = useCompanyPermissions();

    const isAllowed = (modules || []).some((m) => hasPermission(userModulePermissions, m, permission));

    if (isLoading) return <PageLoader isLoading />;
    if (!isAllowed) return <ViewAccessDenied options={accessDeniedOptions} />;

    return <>{children}</>;
}
