import type { NextPageWithLayout } from '@/types/next-page.types';
import SyncNodesModule from '@/modules/operations/sync-nodes';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const SYNC_NODES_CODE = SYSTEM_MODULES.OPERATIONS.SYNCHRONIZATION.SYNC_NODES.code;

const SyncNodesPage: NextPageWithLayout = () => (
    <PermissionGuard module={SYNC_NODES_CODE} permission={[SYSTEM_PERMISSIONS.READ]}>
        <SyncNodesModule moduleCode={SYNC_NODES_CODE} />
    </PermissionGuard>
);

SyncNodesPage.layoutType = 'dashboard';

export default SyncNodesPage;
