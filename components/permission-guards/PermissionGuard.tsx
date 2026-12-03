import ViewAccessDenied, { hasPermission, ViewAccessDeniedOptions } from '.';
import { PageLoader } from '../custom-components/PageLoader';
import { useCompanyPermissions } from './useUsersPermissions';

export interface PermissionGuardProps {
    module: string | string[];
    permission: string[];
    match?: 'all' | 'any';
    children: React.ReactNode;
    accessDeniedOptions?: ViewAccessDeniedOptions;
}

export default function PermissionGuard({
    module,
    permission,
    match = 'all',
    children,
    accessDeniedOptions,
}: PermissionGuardProps) {
    // Shared company permission state: null for an administrator of the selected company,
    // the group's rows for an ordinary user. A loader shows until the role is resolved.
    const { permissions: userModulePermissions, isLoading } = useCompanyPermissions();

    const modules = Array.isArray(module) ? module : [module];
    const checkPermission = (moduleCode: string) =>
        hasPermission(userModulePermissions, moduleCode, permission);
    const isAllowed = match === 'any' ? modules.some(checkPermission) : modules.every(checkPermission);

    if (isLoading) return <PageLoader isLoading />;
    if (!isAllowed) return <ViewAccessDenied options={accessDeniedOptions} />;

    return <>{children}</>;
}
