import type { NextPageWithLayout } from '@/types/next-page.types';
import PlaceholderModule from '@/modules/common/placeholder-module';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const PhysicalStockCountPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.PHYSICAL_STOCK_COUNT.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <PlaceholderModule title="Physical Stock Count" />
    </PermissionGuard>
);

PhysicalStockCountPage.layoutType = 'dashboard';

export default PhysicalStockCountPage;