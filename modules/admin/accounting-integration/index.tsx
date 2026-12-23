import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/page-header';
import { useAuthUser } from '@/stores/auth-user.store';
import { useGetAccountingConnections, useGetAccountingKeys } from '@/api-queries/accounting-integration';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertCircle } from 'lucide-react';
import ApiKeysSection from './api-keys-section';
import ConnectionSection from './connection-section';
import ReturnApiKeysSection from './return-api-keys-section';
import CustomerMappingSection from './customer-mapping-section';
import IncomingTransactionsSection from './incoming-transactions-section';
import DocumentReconciliation from './document-reconciliation';
import OpeningBalances from './opening-balances';
import CustomerReconciliation from './customer-reconciliation';
import DiscrepancyHistory from './discrepancy-history';

const RECONCILIATION_TABS = [
    { value: 'documents', label: 'Document Reconciliation', Screen: DocumentReconciliation },
    { value: 'openings', label: 'Opening Balances', Screen: OpeningBalances },
    { value: 'customers', label: 'Customer Reconciliation', Screen: CustomerReconciliation },
    { value: 'discrepancies', label: 'Discrepancy History', Screen: DiscrepancyHistory },
];

export default function AccountingIntegration() {
    const company = useAuthUser((state) => state.company);
    const [selectedConnectionId, setSelectedConnectionId] = useState('');

    const connectionsQuery = useGetAccountingConnections(company?.id ?? '');
    const connections = connectionsQuery.data?.connections ?? [];

    const companies = useGetAccountingKeys(company?.id ?? '').data?.companies;

    // Accounting IDs stay hidden; connections are named after their companies.
    const connectionOptions = useMemo(
        () =>
            connections.map((c) => {
                const billing = companies?.find((item) => item.id === c.billingCompanyId)?.name;
                const target = [c.targetCompanyName, c.targetBranchName].filter(Boolean).join(', ');
                return {
                    id: c.id,
                    label: `${billing || 'Billing company'}${target ? ` → ${target}` : ''} · ${c.currency}${c.enabled ? '' : ' (paused)'}`,
                };
            }),
        [connections, companies],
    );

    if (!company?.id) return null;

    const effectiveConnectionId = selectedConnectionId || connectionOptions[0]?.id || '';
    const selectedConnection = connections.find((c) => c.id === effectiveConnectionId);

    const connectionSelect = (
        <div className="max-w-md space-y-1">
            <Label>Accounting Connection</Label>
            <Select value={effectiveConnectionId} onValueChange={setSelectedConnectionId}>
                <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a connection" />
                </SelectTrigger>
                <SelectContent>
                    {connectionOptions.map((option) => (
                        <SelectItem key={option.id} value={option.id}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
        </div>
    );

    return (
        // Keyed by company so no form state carries over to another selling company.
        <div key={company.id} className="space-y-4 p-4">
            <PageHeader
                title="Accounting Integration"
                description="Connect this POS company to Accounting and manage the access keys."
            />
            <Tabs defaultValue="setup" className="space-y-4">
                <TabsList className="h-auto flex-wrap justify-start">
                    <TabsTrigger value="setup">Setup &amp; Mapping</TabsTrigger>
                    {RECONCILIATION_TABS.map((tab) => (
                        <TabsTrigger key={tab.value} value={tab.value}>
                            {tab.label}
                        </TabsTrigger>
                    ))}
                </TabsList>

                <TabsContent value="setup" className="space-y-4">
                    <ApiKeysSection companyId={company.id} companyName={company.companyName} />
                    <ConnectionSection companyId={company.id} />

                    <Card>
                        <CardHeader>
                            <CardTitle>Select Connection</CardTitle>
                            <CardDescription>
                                Choose the Accounting connection to use for return keys and customer mapping.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {connectionsQuery.isLoading && (
                                <p className="text-muted-foreground text-sm">Loading connections…</p>
                            )}
                            {connectionsQuery.error && (
                                <Alert variant="destructive">
                                    <AlertCircle />
                                    <AlertDescription>
                                        Could not load connections. Save or refresh a connection above, then try again.
                                    </AlertDescription>
                                </Alert>
                            )}
                            {!connectionsQuery.isLoading && connectionOptions.length === 0 && (
                                <p className="text-muted-foreground text-sm">
                                    No Accounting connections found. Create a connection above first.
                                </p>
                            )}
                            {connectionOptions.length > 0 && connectionSelect}
                        </CardContent>
                    </Card>

                    <ReturnApiKeysSection connectionId={effectiveConnectionId} />
                    <CustomerMappingSection companyId={company.id} connectionId={effectiveConnectionId} />
                    <IncomingTransactionsSection />
                </TabsContent>

                {RECONCILIATION_TABS.map(({ value, Screen }) => (
                    <TabsContent key={value} value={value} className="space-y-4">
                        {selectedConnection ? (
                            <>
                                {connectionSelect}
                                {/* Keyed so that results never carry over to another connection. */}
                                <Screen key={selectedConnection.id} connection={selectedConnection} />
                            </>
                        ) : (
                            <p className="text-muted-foreground text-sm">
                                {connectionsQuery.isLoading
                                    ? 'Loading connections…'
                                    : 'Save an Accounting connection under Setup first.'}
                            </p>
                        )}
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
}
