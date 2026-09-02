import type { NextPageWithLayout } from '@/types/next-page.types';
import PlaceholderModule from '@/modules/common/placeholder-module';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const DiscrepancyReasonsPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.DISCREPANCY_REASONS.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <PlaceholderModule title="Discrepancy Reasons" />
    </PermissionGuard>
);

DiscrepancyReasonsPage.layoutType = 'dashboard';

export default DiscrepancyReasonsPage;