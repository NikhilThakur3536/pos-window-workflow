import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import POSSetUp from '@/modules/common/point-of-sale/pos-set-up';

const UtilitySettingsPage: NextPageWithLayout = () => {
    return <POSSetUp />;
};

UtilitySettingsPage.layoutType = 'dashboard';

export default UtilitySettingsPage;
