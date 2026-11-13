'use client';

import { useMemo } from 'react';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { useAuthUser } from '@/stores/auth-user.store';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission } from '@/components/permission-guards';

export interface ReportDesignerPermissions {
    canAccess: boolean;
    canCreate: boolean;
    canUpdate: boolean;
    canDelete: boolean;
    canPublish: boolean;
    canExport: boolean;
    isWarehouseUser: boolean;
    isPortalUser: boolean;
}

export function useReportDesignerPermissions(): ReportDesignerPermissions {
    const userGroupPermissions = useUsersPermissions();
    const authUserType = useAuthUser((state) => state.user?.userType);

    return useMemo(() => {
        const isWarehouseUser = authUserType === 'WAREHOUSE-USER';
        // Check portal / customer user type
        const isPortalUser = (authUserType as string) === 'CUSTOMER' || (authUserType as string) === 'PORTAL-USER';

        if (isPortalUser) {
            return {
                canAccess: false,
                canCreate: false,
                canUpdate: false,
                canDelete: false,
                canPublish: false,
                canExport: false,
                isWarehouseUser,
                isPortalUser,
            };
        }

        // If userGroupPermissions is null or undefined (e.g. system superuser or offline bypass)
        if (!userGroupPermissions || userGroupPermissions.length === 0) {
            return {
                canAccess: true,
                canCreate: !isWarehouseUser,
                canUpdate: !isWarehouseUser,
                canDelete: !isWarehouseUser,
                canPublish: !isWarehouseUser,
                canExport: true,
                isWarehouseUser,
                isPortalUser: false,
            };
        }

        const reportModuleCode = SYSTEM_MODULES.REPORTS?.REPORT_DESIGNER?.code ?? '70510';

        // Check if matching module exists in permissions
        const matchingModule = userGroupPermissions.find(
            (p) =>
                p.moduleCode === reportModuleCode ||
                p.moduleCode === 'REPORT_DESIGNER' ||
                p.moduleName?.toLowerCase().includes('report designer'),
        );

        let canAccess = false;
        let canCreate = false;
        let canUpdate = false;
        let canDelete = false;

        if (matchingModule) {
            canAccess = Boolean(matchingModule.canAccess);
            canCreate = Boolean(matchingModule.canCreate);
            canUpdate = Boolean(matchingModule.canUpdate);
            canDelete = Boolean(matchingModule.canDelete);
        } else {
            // Fallback to hasPermission checks
            canAccess = hasPermission(userGroupPermissions, reportModuleCode, [SYSTEM_PERMISSIONS.READ]);
            canCreate = hasPermission(userGroupPermissions, reportModuleCode, [SYSTEM_PERMISSIONS.CREATE]);
            canUpdate = hasPermission(userGroupPermissions, reportModuleCode, [SYSTEM_PERMISSIONS.UPDATE]);
            canDelete = hasPermission(userGroupPermissions, reportModuleCode, [SYSTEM_PERMISSIONS.DELETE]);

            // If no specific report designer entry, check general reports module or default to access
            if (!canAccess) {
                const anyReportPerm = userGroupPermissions.some(
                    (p) => p.moduleName?.toLowerCase().includes('report') && p.canAccess,
                );
                if (anyReportPerm) {
                    canAccess = true;
                }
            }
        }

        // Warehouse users only execute / view permitted location-scoped reports
        if (isWarehouseUser) {
            canCreate = false;
            canUpdate = false;
            canDelete = false;
        }

        const canPublish = canUpdate;
        const canExport = canAccess;

        return {
            canAccess,
            canCreate,
            canUpdate,
            canDelete,
            canPublish,
            canExport,
            isWarehouseUser,
            isPortalUser: false,
        };
    }, [userGroupPermissions, authUserType]);
}
