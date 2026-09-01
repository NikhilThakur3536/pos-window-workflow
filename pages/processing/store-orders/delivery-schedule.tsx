import type { NextPageWithLayout } from '@/types/next-page.types';
import StoreOrders from '@/modules/common/store-orders';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const DeliverySchedulePage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES.PROCESSING.DELIVERY_SCHEDULE.code} permission={[SYSTEM_PERMISSIONS.READ]}>
            <StoreOrders initialTab="delivery-schedule" />
        </PermissionGuard>
    );
};

DeliverySchedulePage.layoutType = 'dashboard';

export default DeliverySchedulePage;
