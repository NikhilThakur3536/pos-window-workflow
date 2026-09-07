import type { NextPageWithLayout } from '@/types/next-page.types';
import CashUpList from '@/modules/point-of-sale/cash-up';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const CashUpPage: NextPageWithLayout = () => (
    // <PermissionGuard
    //     module={SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.code}
    //     permission={[SYSTEM_PERMISSIONS.READ]}
    // >
        <CashUpList moduleCode={SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.code} />
    // </PermissionGuard>
);

CashUpPage.layoutType = 'dashboard';

export default CashUpPage;
