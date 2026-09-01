import React from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import DebtorStatements from '@/modules/common/debtors/statements';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';

const DebtorStatementsPage: NextPageWithLayout = () => {
    return (
        <PermissionGuard module={SYSTEM_MODULES?.DEBTORS.STATEMENTS.code} permission={[SYSTEM_PERMISSIONS?.READ]}>
            <DebtorStatements />
        </PermissionGuard>
    );
};

DebtorStatementsPage.layoutType = 'dashboard';

export default DebtorStatementsPage;