import type { NextPageWithLayout } from '@/types/next-page.types';
import StoreOrders from '@/modules/common/store-orders';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const StoreOrdersPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES.PROCESSING.STORE_ORDERS.code} permission={[SYSTEM_PERMISSIONS.READ]}>
            <StoreOrders initialTab="orders" />
        </PermissionGuard>
    );
};

StoreOrdersPage.layoutType = 'dashboard';

export default StoreOrdersPage;
