import type { NextPageWithLayout } from '@/types/next-page.types';
import StoreOrders from '@/modules/common/store-orders';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const StoreOrderSetupPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES.PROCESSING.STORE_ORDER_SETUP.code} permission={[SYSTEM_PERMISSIONS.READ]}>
            <StoreOrders initialTab="setup" />
        </PermissionGuard>
    );
};

StoreOrderSetupPage.layoutType = 'dashboard';

export default StoreOrderSetupPage;
