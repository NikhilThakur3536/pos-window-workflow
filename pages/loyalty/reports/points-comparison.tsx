import { NextPageWithLayout } from '@/types';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import LoyaltyReportsTab from '@/modules/common/loyalty/reports';
import PointsComparison from '@/modules/common/loyalty/reports/points-comparison';

const PointsComparisonPage: NextPageWithLayout = () => (
    <PermissionGuard module={SYSTEM_MODULES?.POINT_OF_SALE?.LOYALTY_SETUP.code} permission={[SYSTEM_PERMISSIONS?.READ]}>
        <LoyaltyReportsTab>
            <PointsComparison />
        </LoyaltyReportsTab>
    </PermissionGuard>
);

PointsComparisonPage.layoutType = 'dashboard';

export default PointsComparisonPage;
