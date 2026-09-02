import type { NextPageWithLayout } from '@/types/next-page.types';
import PlaceholderModule from '@/modules/common/placeholder-module';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const CashUpPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <PlaceholderModule title="Cash-Up" />
    </PermissionGuard>
);

CashUpPage.layoutType = 'dashboard';

export default CashUpPage;