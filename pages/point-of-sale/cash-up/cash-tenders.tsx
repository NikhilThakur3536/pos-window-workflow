import type { NextPageWithLayout } from '@/types/next-page.types';
import CashTendersModule from '@/modules/point-of-sale/cash-up/cash-tenders';
import AnyOfPermissionGuard from '@/components/permission-guards/AnyOfPermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

// The child code is checked first; the parent Cash-Up code is the fallback so a group
// that already has Cash-Up access is not locked out of the tender breakdown.
const CashTendersPage: NextPageWithLayout = () => (
    <AnyOfPermissionGuard
        modules={[SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.CASHUP_TENDERS.code, SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.code]}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <CashTendersModule moduleCode={SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.CASHUP_TENDERS.code} />
    </AnyOfPermissionGuard>
);

CashTendersPage.layoutType = 'dashboard';

export default CashTendersPage;
