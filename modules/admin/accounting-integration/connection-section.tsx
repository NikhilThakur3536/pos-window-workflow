import { useState } from 'react';
import { useIsMutating } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Link2, XCircle } from 'lucide-react';
import {
    AccountingConnection,
    AccountingConnectionsData,
    CONNECTION_MUTATION,
    ConnectionPayload,
    ConnectionTestResult,
    getAccountingError,
    useDisableAccountingConnection,
    useGetAccountingConnections,
    useGetAccountingKeys,
    useSaveAccountingConnection,
    useTestAccountingConnection,
} from '@/api-queries/accounting-integration';
import ConfirmDialog from '@/components/confirm-dialog';
import Loader from '@/components/loader';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadError, Warning, formatDateTime } from './shared';

const TEXT_FIELDS = [
    { name: 'targetDomainId', label: 'Accounting Domain ID', placeholder: 'Provided by Accounting' },
    { name: 'targetCompanyId', label: 'Accounting Company ID', placeholder: 'Provided by Accounting' },
    { name: 'targetBranchId', label: 'Accounting Branch ID', placeholder: 'Provided by Accounting' },
    { name: 'currency', label: 'Currency', placeholder: 'e.g. ZAR' },
    { name: 'timeZone', label: 'Time Zone', placeholder: 'e.g. Africa/Johannesburg' },
    { name: 'cutoverDate', label: 'Start Date', placeholder: '' },
] as const;

const PERMISSION_FIELDS = [
    { name: 'allowCredits', label: 'Credit Notes' },
    { name: 'allowReceipts', label: 'Receipts' },
    { name: 'allowAllocations', label: 'Allocations' },
    { name: 'allowZReports', label: 'Z-Reports' },
    { name: 'allowManualPackages', label: 'Manual Transfer' },
] as const;

const toFormValues = (billingCompanyId: string, connection?: AccountingConnection) => ({
    billingCompanyId,
    targetDomainId: connection?.targetDomainId ?? '',
    targetCompanyId: connection?.targetCompanyId ?? '',
    targetBranchId: connection?.targetBranchId ?? '',
    currency: connection?.currency ?? '',
    timeZone: connection?.timeZone ?? '',
    // The date input only accepts YYYY-MM-DD.
    cutoverDate: connection?.cutoverDate?.slice(0, 10) ?? '',
    apiKey: '',
    enabled: connection?.enabled ?? false,
    allowCredits: connection?.allowCredits ?? false,
    allowReceipts: connection?.allowReceipts ?? false,
    allowAllocations: connection?.allowAllocations ?? false,
    allowZReports: connection?.allowZReports ?? false,
    allowManualPackages: connection?.allowManualPackages ?? false,
});

type FormValues = ReturnType<typeof toFormValues>;

interface ConnectionFormProps {
    billingCompanyId: string;
    connection?: AccountingConnection;
    settings: AccountingConnectionsData;
}

function ConnectionForm({ billingCompanyId, connection, settings }: ConnectionFormProps) {
    const [values, setValues] = useState<FormValues>(() => toFormValues(billingCompanyId, connection));
    const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
    const [isDisableOpen, setIsDisableOpen] = useState(false);

    const test = useTestAccountingConnection();
    const save = useSaveAccountingConnection();
    const disable = useDisableAccountingConnection();

    const isBusy = test.isPending || save.isPending || disable.isPending;
    const isFileManaged = settings.fileIssuers.includes(billingCompanyId);
    const isReadOnly = isFileManaged || !!connection?.unavailable;
    const canSubmit = settings.configured && !isReadOnly && !isBusy;

    const update = (changes: Partial<FormValues>) => {
        setValues((prev) => ({ ...prev, ...changes }));
        setTestResult(null);
    };

    // Returns null (after telling the user) when a mandatory field is empty.
    const buildPayload = (): ConnectionPayload | null => {
        const missing: string[] = TEXT_FIELDS.filter((f) => !values[f.name].trim()).map((f) => f.label);
        if (!connection && !values.apiKey.trim()) missing.push('Accounting Financial API Key');
        if (missing.length) {
            toast.error(`Please fill in: ${missing.join(', ')}`);
            return null;
        }

        const { apiKey, ...rest } = values;
        return {
            ...rest,
            targetDomainId: rest.targetDomainId.trim(),
            targetCompanyId: rest.targetCompanyId.trim(),
            targetBranchId: rest.targetBranchId.trim(),
            currency: rest.currency.trim(),
            timeZone: rest.timeZone.trim(),
            ...(connection ? { id: connection.id } : {}),
            ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        };
    };

    const handleTest = () => {
        const payload = buildPayload();
        if (!payload) return;
        setTestResult(null);
        test.mutate(payload, {
            onSuccess: setTestResult,
            onError: (error) => toast.error(getAccountingError(error)),
        });
    };

    const handleSave = () => {
        const payload = buildPayload();
        if (!payload) return;
        save.mutate(payload, {
            onSuccess: () => setValues((prev) => ({ ...prev, apiKey: '' })),
            onError: (error) => toast.error(getAccountingError(error)),
        });
    };

    const handleDisable = () => {
        if (!connection) return;
        disable.mutate(
            { id: connection.id },
            {
                onSuccess: () => {
                    update({ enabled: false });
                    toast.success('Connection disabled');
                },
                onError: (error) => toast.error(getAccountingError(error)),
            },
        );
    };

    return (
        <div className="space-y-4">
            {isFileManaged && <Warning>This connection is managed by a server configuration file (read-only).</Warning>}
            {connection?.unavailable && (
                <Warning>This connection is currently unavailable and cannot be edited.</Warning>
            )}

            {connection && (
                <div className="flex items-center gap-2 text-sm">
                    <Badge
                        variant="secondary"
                        className={connection.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'}
                    >
                        {connection.enabled ? 'Sync enabled' : 'Sync paused'}
                    </Badge>
                </div>
            )}

            <fieldset disabled={isReadOnly || isBusy} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                    {TEXT_FIELDS.map((field) => (
                        <div key={field.name} className="space-y-1">
                            <Label htmlFor={field.name}>{field.label}</Label>
                            <Input
                                id={field.name}
                                type={field.name === 'cutoverDate' ? 'date' : 'text'}
                                placeholder={field.placeholder}
                                // Destination and start settings are locked once the connection exists.
                                readOnly={!!connection}
                                className={connection ? 'bg-gray-100' : ''}
                                value={values[field.name]}
                                onChange={(e) => update({ [field.name]: e.target.value })}
                            />
                        </div>
                    ))}
                    {!isFileManaged && (
                        <div className="space-y-1">
                            <Label htmlFor="financial-api-key">Accounting Financial API Key</Label>
                            <Input
                                id="financial-api-key"
                                type="password"
                                autoComplete="new-password"
                                placeholder={
                                    connection ? 'Leave blank to keep the saved key' : 'Provided by Accounting'
                                }
                                value={values.apiKey}
                                onChange={(e) => update({ apiKey: e.target.value })}
                            />
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-5">
                    <Label className="font-semibold">
                        <Checkbox
                            checked={values.enabled}
                            disabled={isReadOnly || isBusy}
                            onCheckedChange={(checked) => update({ enabled: checked === true })}
                        />
                        Enable Sync
                    </Label>
                    {PERMISSION_FIELDS.map((field) => (
                        <Label key={field.name}>
                            <Checkbox
                                checked={values[field.name]}
                                disabled={isReadOnly || isBusy}
                                onCheckedChange={(checked) => update({ [field.name]: checked === true })}
                            />
                            {field.label}
                        </Label>
                    ))}
                </div>
            </fieldset>

            {testResult &&
                (testResult.ready ? (
                    <Alert className="border-green-300 bg-green-50 text-green-800">
                        <CheckCircle2 />
                        <AlertTitle>Connection successful</AlertTitle>
                    </Alert>
                ) : (
                    <Alert variant="destructive">
                        <XCircle />
                        <AlertTitle>Connection check failed</AlertTitle>
                        <AlertDescription>
                            <ul className="list-disc pl-4">
                                {testResult.errors?.map((error) => (
                                    <li key={error}>{error.replace(/_/g, ' ')}</li>
                                ))}
                            </ul>
                        </AlertDescription>
                    </Alert>
                ))}

            {testResult?.warningDays != null && testResult.expiresAt && (
                <Warning>
                    Accounting API key{' '}
                    {testResult.daysRemaining != null
                        ? `expires in ${testResult.daysRemaining} day(s)`
                        : 'is expiring soon'}{' '}
                    ({formatDateTime(testResult.expiresAt)}). Please replace it.
                </Warning>
            )}

            {!isFileManaged && (
                <div className="flex flex-wrap justify-end gap-2">
                    {connection?.enabled && (
                        <Button
                            variant="destructive"
                            className="mr-auto"
                            disabled={isBusy}
                            onClick={() => setIsDisableOpen(true)}
                        >
                            Disable Connection
                        </Button>
                    )}
                    <Button variant="outline" disabled={!canSubmit} onClick={handleTest}>
                        {test.isPending ? 'Testing…' : 'Test Connection'}
                    </Button>
                    <Button disabled={!canSubmit} onClick={handleSave}>
                        {save.isPending ? 'Saving…' : 'Save Connection'}
                    </Button>
                </div>
            )}

            <ConfirmDialog
                open={isDisableOpen}
                setOpen={setIsDisableOpen}
                title="Disable connection?"
                description="Future transaction delivery for this billing company will be paused."
                onConfirm={handleDisable}
                confirmBtnTitle="Disable"
                variant="destructive"
            />
        </div>
    );
}

export default function ConnectionSection({ companyId }: { companyId: string }) {
    const keys = useGetAccountingKeys(companyId);
    const connections = useGetAccountingConnections(companyId);
    const isSubmitting = useIsMutating({ mutationKey: [CONNECTION_MUTATION] }) > 0;
    const [selectedId, setSelectedId] = useState('');

    const companies = keys.data?.companies ?? [];
    const settings = connections.data;

    // Saved connections whose billing company is no longer listed must stay reachable, so they can be disabled.
    const options = [
        ...companies,
        ...(settings?.connections ?? [])
            .filter((c) => !companies.some((company) => company.id === c.billingCompanyId))
            .map((c) => ({ id: c.billingCompanyId, name: `Previous company (${c.billingCompanyId.slice(0, 8)})` })),
    ];
    const billingCompanyId = selectedId || options[0]?.id || '';
    const connection = settings?.connections.find((c) => c.billingCompanyId === billingCompanyId);
    const error = keys.error || connections.error;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Link2 className="h-4 w-4" /> Accounting Connection Setup
                </CardTitle>
                <CardDescription>
                    Enter the details and financial API key provided by the Accounting administrator.
                    {settings?.host && ` Accounting server: ${settings.host}`}
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {(keys.isLoading || connections.isLoading) && <Loader />}
                {error && (
                    <LoadError
                        message={getAccountingError(error)}
                        onRetry={() => {
                            keys.refetch();
                            connections.refetch();
                        }}
                    />
                )}

                {keys.data && settings && (
                    <>
                        {!settings.configured && (
                            <Warning>
                                The server is not configured for Accounting yet. Ask the server administrator to set up
                                the Accounting host and encryption key.
                            </Warning>
                        )}
                        {!settings.automatic && (
                            <Warning>Automatic synchronization is currently disabled on the server.</Warning>
                        )}

                        <div className="max-w-sm space-y-1">
                            <Label>Billing Company</Label>
                            <Select value={billingCompanyId} onValueChange={setSelectedId} disabled={isSubmitting}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Select billing company" />
                                </SelectTrigger>
                                <SelectContent>
                                    {options.map((option) => (
                                        <SelectItem key={option.id} value={option.id}>
                                            {option.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {billingCompanyId && (
                            <ConnectionForm
                                // Remounting resets the form (including the typed key) for another connection.
                                key={`${billingCompanyId}:${connection?.id ?? 'new'}`}
                                billingCompanyId={billingCompanyId}
                                connection={connection}
                                settings={settings}
                            />
                        )}
                    </>
                )}
            </CardContent>
        </Card>
    );
}
