import type { NextPageWithLayout } from '@/types/next-page.types';
import Security from '@/modules/common/security';

const SecurityPage: NextPageWithLayout = () => {
    return <Security />;
};

SecurityPage.layoutType = 'dashboard';

export default SecurityPage;