import type { NextPageWithLayout } from '@/types/next-page.types';
import PlaceholderModule from '@/modules/common/placeholder-module';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const GrvBarcodeReviewPage: NextPageWithLayout = () => (
    <PermissionGuard
        module={SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.GRV_BARCODE_REVIEW.code}
        permission={[SYSTEM_PERMISSIONS.READ]}
    >
        <PlaceholderModule title="GRV Barcode Review" />
    </PermissionGuard>
);

GrvBarcodeReviewPage.layoutType = 'dashboard';

export default GrvBarcodeReviewPage;