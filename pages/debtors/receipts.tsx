import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import DebtorReceipt from '@/modules/common/debtors/receipts';

const DebtorReceipts: NextPageWithLayout = () => {
    return <DebtorReceipt />;
};

DebtorReceipts.layoutType = 'dashboard';

export default DebtorReceipts;
