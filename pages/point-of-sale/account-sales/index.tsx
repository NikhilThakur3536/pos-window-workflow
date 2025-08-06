import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import PointOfSale from '@/modules/common/point-of-sale';
import AccountSales from '@/modules/common/point-of-sale/account-sales';

const CashSalePage: NextPageWithLayout = () => {
    return (
        <PointOfSale>
            <AccountSales />
        </PointOfSale>
    );
};

CashSalePage.layoutType = 'dashboard';

export default CashSalePage;
