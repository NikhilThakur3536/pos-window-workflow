import type { NextPageWithLayout } from '@/types/next-page.types';
import SyncMonitoringModule from '@/modules/operations/sync-monitoring';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const SyncMonitoringPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.OPERATIONS.SYNC_MONITORING.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <SyncMonitoringModule moduleCode={SYSTEM_MODULES.OPERATIONS.SYNC_MONITORING.code} />
    </PermissionGuard>
);

SyncMonitoringPage.layoutType = 'dashboard';

export default SyncMonitoringPage;