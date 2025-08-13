import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import CashSale from '@/modules/common/point-of-sale/cash-sales';

const CashSalePage: NextPageWithLayout = () => {
    return <CashSale />;
};

CashSalePage.layoutType = 'dashboard';

export default CashSalePage;
