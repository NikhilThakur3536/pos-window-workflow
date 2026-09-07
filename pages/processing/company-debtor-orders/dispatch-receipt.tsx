import type { NextPageWithLayout } from '@/types/next-page.types';
import StoreOrders from '@/modules/common/store-orders';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const DispatchReceiptPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES.PROCESSING.DISPATCH_AND_RECEIPT.code} permission={[SYSTEM_PERMISSIONS.READ]}>
            <StoreOrders initialTab="dispatch-receipt" />
        </PermissionGuard>
    );
};

DispatchReceiptPage.layoutType = 'dashboard';

export default DispatchReceiptPage;
