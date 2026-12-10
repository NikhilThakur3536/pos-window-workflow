import { NextPageWithLayout } from '@/types';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import Customers from '@/modules/common/loyalty/customers';

const LoyaltyCustomersPage: NextPageWithLayout = () => (
    <PermissionGuard module={SYSTEM_MODULES?.POINT_OF_SALE?.LOYALTY_SETUP.code} permission={[SYSTEM_PERMISSIONS?.READ]}>
        <Customers />
    </PermissionGuard>
);

LoyaltyCustomersPage.layoutType = 'dashboard';

export default LoyaltyCustomersPage;
