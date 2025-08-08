import React, { useState } from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import POSSetUp from '@/modules/common/point-of-sale/pos-set-up';

const POSSetUpPage: NextPageWithLayout = () => {
    return <POSSetUp />;
};

POSSetUpPage.layoutType = 'dashboard';

export default POSSetUpPage;
