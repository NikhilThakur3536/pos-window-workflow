import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import AccountSales from '@/modules/common/point-of-sale/account-sales';

const CashSalePage: NextPageWithLayout = () => {
    return <AccountSales />;
};

CashSalePage.layoutType = 'dashboard';

export default CashSalePage;
