import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import PointOfSale from '@/modules/common/point-of-sale';
import CashSale from '@/modules/common/point-of-sale/cash-sales';

const CashSalePage: NextPageWithLayout = () => {
    return (
        <PointOfSale>
            <CashSale />
        </PointOfSale>
    );
};

CashSalePage.layoutType = 'dashboard';

export default CashSalePage;
