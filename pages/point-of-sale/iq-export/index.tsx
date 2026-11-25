import type { NextPageWithLayout } from '@/types/next-page.types';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import IqExportModule from '@/modules/point-of-sale/iq-export';

const IqExportPage: NextPageWithLayout = () => (
    <PermissionGuard module={SYSTEM_MODULES.POINT_OF_SALE.IQ_EXPORT.code} permission={[SYSTEM_PERMISSIONS.READ]}>
        <IqExportModule />
    </PermissionGuard>
);

IqExportPage.layoutType = 'dashboard';

export default IqExportPage;
