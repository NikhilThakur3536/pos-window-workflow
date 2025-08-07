import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import UtilitySettings from '@/modules/admin/settings/indext';

const POSSetupPage: NextPageWithLayout = () => {
    return <UtilitySettings />;
};

POSSetupPage.layoutType = 'dashboard';

export default POSSetupPage;
