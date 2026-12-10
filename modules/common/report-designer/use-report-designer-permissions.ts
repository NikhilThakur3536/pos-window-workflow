'use client';

import { useMemo } from 'react';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { useAuthUser } from '@/stores/auth-user.store';
import { SYSTEM_MODULES } from '@/lib/constant';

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

const FULL_PERMISSIONS = {
    canAccess: true,
    canCreate: true,
    canUpdate: true,
    canDelete: true,
    canPublish: true,
    canExport: true,
};

export function useReportDesignerPermissions(): ReportDesignerPermissions {
    const userGroupPermissions = useUsersPermissions();
    const authUserType = useAuthUser((state) => state.user?.userType);
    const isAdministrator = useAuthUser((state) => state.user?.administrator === true);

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

        // Company administrators always have full designer rights. This is the same
        // `administrator` flag the backend uses to authorise draft design operations,
        // so the UI must not gate Edit/Save/Publish behind the group permission rows.
        if (isAdministrator) {
            return {
                ...FULL_PERMISSIONS,
                isWarehouseUser,
                isPortalUser: false,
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

        // Report Designer may be granted under REPORTS (70500/70510) or under
        // Utilities -> Report (11070/11073). Honour both so the designer keeps its
        // actions regardless of which module tree the backend uses.
        const designerCodes = [
            SYSTEM_MODULES.REPORTS?.REPORT_DESIGNER?.code,
            SYSTEM_MODULES.UTILITIES?.REPORT?.REPORT_DESIGNER?.code,
            'REPORT_DESIGNER',
        ].filter(Boolean) as string[];
        const reportsCodes = [SYSTEM_MODULES.REPORTS?.code, SYSTEM_MODULES.UTILITIES?.REPORT?.code, 'REPORTS'].filter(
            Boolean,
        ) as string[];

        const findModule = (code: string) => userGroupPermissions.find((p) => p.moduleCode === code);
        const findAnyModule = (codes: string[]) => codes.map(findModule).find(Boolean);

        const designerModule = findAnyModule(designerCodes);
        // The reports parent module grants list/run/export access. When a company
        // group only carries the parent module, inherit its create/update/delete flags
        // so the designer actions stay available instead of silently disappearing.
        const reportsModule = findAnyModule(reportsCodes);

        const canAccess =
            Boolean(designerModule?.canAccess || reportsModule?.canAccess) ||
            userGroupPermissions.some(
                (p) => p.moduleName?.toLowerCase().includes('report') && p.canAccess,
            );

        let canCreate = Boolean(designerModule?.canCreate ?? reportsModule?.canCreate);
        let canUpdate = Boolean(designerModule?.canUpdate ?? reportsModule?.canUpdate);
        let canDelete = Boolean(designerModule?.canDelete ?? reportsModule?.canDelete);

        // Warehouse users only execute / view permitted location-scoped reports
        if (isWarehouseUser) {
            canCreate = false;
            canUpdate = false;
            canDelete = false;
        }

        return {
            canAccess,
            canCreate,
            canUpdate,
            canDelete,
            canPublish: canUpdate,
            canExport: canAccess,
            isWarehouseUser,
            isPortalUser: false,
        };
    }, [userGroupPermissions, authUserType, isAdministrator]);
}
