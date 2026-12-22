import { PageHeader } from '@/components/page-header';
import { useAuthUser } from '@/stores/auth-user.store';
import ApiKeysSection from './api-keys-section';
import ConnectionSection from './connection-section';

export default function AccountingIntegration() {
    const company = useAuthUser((state) => state.company);
    if (!company?.id) return null;

    return (
        // Keyed by company so no form state carries over to another selling company.
        <div key={company.id} className="space-y-4 p-4">
            <PageHeader
                title="Accounting Integration"
                description="Connect this POS company to Accounting and manage the access keys."
            />
            <ApiKeysSection companyId={company.id} companyName={company.companyName} />
            <ConnectionSection companyId={company.id} />
        </div>
    );
}
