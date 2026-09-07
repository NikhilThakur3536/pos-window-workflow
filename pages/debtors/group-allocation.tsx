import type { NextPageWithLayout } from '@/types/next-page.types';
import GroupAllocationModule from '@/modules/debtors/group-allocation';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const GroupAllocationPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.DEBTORS.GROUP_ALLOCATION.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <GroupAllocationModule moduleCode={SYSTEM_MODULES.DEBTORS.GROUP_ALLOCATION.code} />
    </PermissionGuard>
);

GroupAllocationPage.layoutType = 'dashboard';

export default GroupAllocationPage;