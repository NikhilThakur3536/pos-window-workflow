import type { NextPageWithLayout } from '@/types/next-page.types';
import FingerprintModule from '@/modules/common/fingerprint';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const FingerprintPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES.SECURITY.code} permission={[SYSTEM_PERMISSIONS.READ]}>
            <FingerprintModule />
        </PermissionGuard>
    );
};

FingerprintPage.layoutType = 'dashboard';

export default FingerprintPage;