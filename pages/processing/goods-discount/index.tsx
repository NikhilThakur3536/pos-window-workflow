import { NextPageWithLayout } from '@/types';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import GoodsDiscounts from '@/modules/common/goods-discount';

const GoodsDiscountPage: NextPageWithLayout = () => (
    <PermissionGuard module={SYSTEM_MODULES?.PROCESSING.GOODS_DISCOUNT.code} permission={[SYSTEM_PERMISSIONS?.READ]}>
        <GoodsDiscounts />
    </PermissionGuard>
);

GoodsDiscountPage.layoutType = 'dashboard';
export default GoodsDiscountPage;
