import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import ViewAccountSales from '@/modules/common/point-of-sale/account-sales/view-account-sales';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const ViewAccountSalesPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard
            module={SYSTEM_MODULES?.POINT_OF_SALE.ACCOUNT_SALES.code}
            permission={[SYSTEM_PERMISSIONS?.READ]}
        >
            <ViewAccountSales />
        </PermissionGuard>
    );
};

ViewAccountSalesPage.layoutType = 'dashboard';
export default ViewAccountSalesPage;
