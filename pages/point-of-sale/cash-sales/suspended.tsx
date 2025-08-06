import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import PointOfSale from '@/modules/common/point-of-sale';
import SuspendedCashSales from '@/modules/common/point-of-sale/cash-sales/suspended';

const SuspendedCashSalesPage: NextPageWithLayout = () => {
    return (
        <PointOfSale>
            <SuspendedCashSales />
        </PointOfSale>
    );
};

SuspendedCashSalesPage.layoutType = 'dashboard';

export default SuspendedCashSalesPage;
