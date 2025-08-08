import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import UtilitySettings from '@/modules/admin/settings';

const UtilitySettingsPage: NextPageWithLayout = () => {
    return <UtilitySettings />;
};

UtilitySettingsPage.layoutType = 'dashboard';

export default UtilitySettingsPage;
