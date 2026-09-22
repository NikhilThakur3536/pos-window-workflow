import type { NextPageWithLayout } from '@/types/next-page.types';
import ShortcutManagement from '@/modules/common/shortcuts';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const TillShortcutsPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard
            module={SYSTEM_MODULES.UTILITIES.SETUP.MENU_ACCESS_AND_SECURITY.TILL_SHORTCUTS.code}
            permission={[SYSTEM_PERMISSIONS.READ]}
        >
            <ShortcutManagement />
        </PermissionGuard>
    );
};

TillShortcutsPage.layoutType = 'dashboard';

export default TillShortcutsPage;