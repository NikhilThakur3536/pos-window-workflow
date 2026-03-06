import { NextPageWithLayout } from '@/types';
import PermissionGuard from '@/components/permission-guards/PermissionGuard';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import ImportDetails from '@/modules/common/import-history/details';
import { useRouter } from 'next/router';

const Page: NextPageWithLayout = () => {
    const { query } = useRouter();
    const importBatchId = query['id'] as string;

    return (
        <PermissionGuard
            module={SYSTEM_MODULES?.STOCK.MAINTENANCE.STOCK_INVENTORY.code}
            permission={[SYSTEM_PERMISSIONS?.CREATE, SYSTEM_PERMISSIONS?.READ]}
        >
            <ImportDetails importBatchId={importBatchId} importType="SUPPLIER_MARKUP" />
        </PermissionGuard>
    );
};

Page.layoutType = 'dashboard';

export default Page;
