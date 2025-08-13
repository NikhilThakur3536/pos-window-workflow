import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import Maintenance from '@/modules/common/creditors/maintenance';


const MaintenancePage: NextPageWithLayout = () => {
    return <Maintenance  />;
};

MaintenancePage.layoutType = 'dashboard';

export default MaintenancePage;
