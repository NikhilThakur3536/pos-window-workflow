import type { NextPageWithLayout } from '@/types/next-page.types';
import CompanyDebtorOrders from '@/modules/common/company-debtor-orders';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const AislePicklistPage: NextPageWithLayout = () => (
    <PermissionGuard module={SYSTEM_MODULES.PROCESSING.AISLE_PICKLIST.code} permission={[SYSTEM_PERMISSIONS.READ]}>
        <CompanyDebtorOrders initialTab="aisle-picklist" />
    </PermissionGuard>
);

AislePicklistPage.layoutType = 'dashboard';

export default AislePicklistPage;