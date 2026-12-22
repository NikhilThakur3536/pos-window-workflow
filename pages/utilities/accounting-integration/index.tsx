import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import ViewAccessDenied from '@/components/permission-guards';
import { useCompanyPermissions } from '@/components/permission-guards/useUsersPermissions';
import { PageLoader } from '@/components/custom-components/PageLoader';
import AccountingIntegration from '@/modules/admin/accounting-integration';
import { useAuthUser } from '@/stores/auth-user.store';
import { useNetworkStore } from '@/stores/network.store';

const AccountingIntegrationPage: NextPageWithLayout = () => {
    const online = useNetworkStore((state) => state.online);
    const userType = useAuthUser((state) => state.user?.userType);
    const { isAdministrator, isLoading } = useCompanyPermissions();

    // Offline system mode talks to a local server, which has no Accounting integration.
    const isOfflineMode = typeof window !== 'undefined' && window.localStorage.getItem('systemMode') === 'offline';

    if (!online || isOfflineMode) {
        return (
            <ViewAccessDenied
                options={{
                    title: 'Online Only',
                    description: 'Accounting Integration is not available offline. Please switch to online mode.',
                    showContactAdmin: false,
                }}
            />
        );
    }

    if (isLoading) return <PageLoader isLoading />;

    if (userType !== 'COMPANY-USER' || !isAdministrator) {
        return <ViewAccessDenied options={{ description: 'Only a Company Admin can access this section.' }} />;
    }

    return <AccountingIntegration />;
};

AccountingIntegrationPage.layoutType = 'dashboard';

export default AccountingIntegrationPage;
