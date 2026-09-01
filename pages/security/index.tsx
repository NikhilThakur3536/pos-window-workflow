import type { NextPageWithLayout } from '@/types/next-page.types';
import Security from '@/modules/common/security';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const SecurityPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES.SECURITY.code} permission={[SYSTEM_PERMISSIONS.READ]}>
            <Security />
        </PermissionGuard>
    );
};

SecurityPage.layoutType = 'dashboard';

export default SecurityPage;
