import type { NextPageWithLayout } from '@/types/next-page.types';
import CashUpSalesModule from '@/modules/point-of-sale/cash-up-sales';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const CashUpSalesPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.POINT_OF_SALE.CASH_UP_SALES_NON_BANKABLE.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <CashUpSalesModule moduleCode={SYSTEM_MODULES.POINT_OF_SALE.CASH_UP_SALES_NON_BANKABLE.code} />
    </PermissionGuard>
);

CashUpSalesPage.layoutType = 'dashboard';

export default CashUpSalesPage;
