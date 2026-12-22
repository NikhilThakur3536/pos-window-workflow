import { useState } from 'react';
import { toast } from 'sonner';
import { Copy, KeyRound } from 'lucide-react';
import {
    AccountingApiKey,
    KeyPermission,
    getAccountingError,
    useGenerateAccountingKey,
    useGetAccountingKeys,
    useRegenerateAccountingKey,
    useRevokeAccountingKey,
} from '@/api-queries/accounting-integration';
import ConfirmDialog from '@/components/confirm-dialog';
import Loader from '@/components/loader';
import MultiSelectFormElement from '@/components/multi-select-form-element';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadError, formatDateTime } from './shared';

const DEFAULT_EXPIRY_DAYS = '90';

const PERMISSION_OPTIONS: { value: KeyPermission; label: string }[] = [
    { value: 'products', label: 'Product Lookup' },
    { value: 'customerChanges', label: 'Customer Changes' },
];

const STATUS_STYLES: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-800',
    EXPIRED: 'bg-amber-100 text-amber-800',
    REVOKED: 'bg-red-100 text-red-800',
};

const isValidExpiry = (value: string) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 365;

export default function ApiKeysSection({ companyId, companyName }: { companyId: string; companyName: string }) {
    const { data, isLoading, error, refetch } = useGetAccountingKeys(companyId);
    const generate = useGenerateAccountingKey();
    const regenerate = useRegenerateAccountingKey();
    const revoke = useRevokeAccountingKey();

    const [billingCompanyIds, setBillingCompanyIds] = useState<string[]>([]);
    const [permissions, setPermissions] = useState<KeyPermission[]>([]);
    const [expiresInDays, setExpiresInDays] = useState(DEFAULT_EXPIRY_DAYS);

    const [newKey, setNewKey] = useState('');
    const [regenerateId, setRegenerateId] = useState<string | null>(null);
    const [regenerateDays, setRegenerateDays] = useState(DEFAULT_EXPIRY_DAYS);
    const [revokeId, setRevokeId] = useState<string | null>(null);

    const isBusy = generate.isPending || regenerate.isPending || revoke.isPending;
    const canGenerate = billingCompanyIds.length > 0 && isValidExpiry(expiresInDays) && !isBusy;

    const companyLabel = (id: string) => data?.companies.find((c) => c.id === id)?.name || 'Unknown company';

    const showError = (err: unknown) => toast.error(getAccountingError(err));

    const showNewKey = (apiKey: string) => {
        setNewKey(apiKey);
        // Drop the mutation result so the key only lives in this component while the popup is open.
        generate.reset();
        regenerate.reset();
    };

    const handleGenerate = () => {
        if (!canGenerate) return;
        generate.mutate(
            { billingCompanyIds, permissions, expiresInDays: Number(expiresInDays) },
            {
                onSuccess: (result) => {
                    showNewKey(result.apiKey);
                    setBillingCompanyIds([]);
                    setPermissions([]);
                    setExpiresInDays(DEFAULT_EXPIRY_DAYS);
                },
                onError: showError,
            },
        );
    };

    const handleRegenerate = () => {
        if (!regenerateId) return;
        regenerate.mutate(
            { id: regenerateId, expiresInDays: Number(regenerateDays) },
            { onSuccess: (result) => showNewKey(result.apiKey), onError: showError },
        );
        setRegenerateId(null);
    };

    const handleRevoke = () => {
        if (!revokeId) return;
        revoke.mutate({ id: revokeId }, { onSuccess: () => toast.success('API key revoked'), onError: showError });
        setRevokeId(null);
    };

    const copyKey = async () => {
        try {
            await navigator.clipboard.writeText(newKey);
            toast.success('API key copied');
        } catch {
            toast.error('Could not copy. Select the key and copy it manually.');
        }
    };

    const togglePermission = (permission: KeyPermission, checked: boolean) =>
        setPermissions((prev) => (checked ? [...prev, permission] : prev.filter((p) => p !== permission)));

    const permissionLabels = (key: AccountingApiKey) => [
        'Company Lookup',
        ...PERMISSION_OPTIONS.filter((p) => key.permissions.includes(p.value)).map((p) => p.label),
    ];

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4" /> POS API Key Management
                </CardTitle>
                <CardDescription>
                    Generate the key Accounting uses to fetch permitted POS company and master details.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLoading && <Loader />}
                {error && <LoadError message={getAccountingError(error)} onRetry={() => refetch()} />}

                {data && (
                    <>
                        <div className="grid gap-4 md:grid-cols-3">
                            <div className="space-y-1">
                                <Label htmlFor="selling-company">Selling Company</Label>
                                <Input
                                    id="selling-company"
                                    readOnly
                                    className="bg-gray-100"
                                    value={data.companies.find((c) => c.id === data.companyId)?.name || companyName}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label>Billing Companies *</Label>
                                <MultiSelectFormElement
                                    title="Select billing companies"
                                    options={data.companies.map((c) => ({ value: c.id, label: c.name }))}
                                    selectedValue={billingCompanyIds}
                                    onSelect={setBillingCompanyIds}
                                    showSelectAll
                                    disabled={isBusy}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="expiry-days">Expiry in Days</Label>
                                <Input
                                    id="expiry-days"
                                    type="number"
                                    min={1}
                                    max={365}
                                    value={expiresInDays}
                                    onChange={(e) => setExpiresInDays(e.target.value)}
                                />
                                {!isValidExpiry(expiresInDays) && (
                                    <p className="text-xs text-red-600">Enter a whole number from 1 to 365.</p>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-5">
                                <Label className="text-muted-foreground">
                                    <Checkbox checked disabled /> Company Lookup (default)
                                </Label>
                                {PERMISSION_OPTIONS.map((option) => (
                                    <Label key={option.value}>
                                        <Checkbox
                                            checked={permissions.includes(option.value)}
                                            onCheckedChange={(checked) =>
                                                togglePermission(option.value, checked === true)
                                            }
                                        />
                                        {option.label}
                                    </Label>
                                ))}
                            </div>
                            <Button disabled={!canGenerate} onClick={handleGenerate}>
                                {generate.isPending ? 'Generating…' : 'Generate API Key'}
                            </Button>
                        </div>

                        <div className="rounded-md border">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Billing Companies</TableHead>
                                        <TableHead>Permissions</TableHead>
                                        <TableHead>Expiry Date</TableHead>
                                        <TableHead>Last Used</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-center">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.keys.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-muted-foreground text-center">
                                                No API keys generated yet.
                                            </TableCell>
                                        </TableRow>
                                    )}
                                    {data.keys.map((key) => (
                                        <TableRow key={key.id}>
                                            <TableCell className="whitespace-normal">
                                                {key.billingCompanyIds.map(companyLabel).join(', ')}
                                            </TableCell>
                                            <TableCell className="whitespace-normal">
                                                {permissionLabels(key).join(', ')}
                                            </TableCell>
                                            <TableCell>{formatDateTime(key.expiresAt)}</TableCell>
                                            <TableCell>{formatDateTime(key.lastUsedAt)}</TableCell>
                                            <TableCell>
                                                <Badge variant="secondary" className={STATUS_STYLES[key.status]}>
                                                    {key.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-center">
                                                {key.status !== 'REVOKED' && (
                                                    <div className="flex justify-center gap-2">
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={isBusy}
                                                            onClick={() => {
                                                                setRegenerateDays(DEFAULT_EXPIRY_DAYS);
                                                                setRegenerateId(key.id);
                                                            }}
                                                        >
                                                            Regenerate
                                                        </Button>
                                                        <Button
                                                            variant="destructive"
                                                            size="sm"
                                                            disabled={isBusy}
                                                            onClick={() => setRevokeId(key.id)}
                                                        >
                                                            Revoke
                                                        </Button>
                                                    </div>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    </>
                )}
            </CardContent>

            <Dialog open={!!regenerateId} onOpenChange={(open) => !open && setRegenerateId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Regenerate API key?</DialogTitle>
                        <DialogDescription>
                            The old key becomes invalid immediately, and the new key must be updated in Accounting.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-1">
                        <Label htmlFor="regenerate-days">Expiry in Days (1–365)</Label>
                        <Input
                            id="regenerate-days"
                            type="number"
                            min={1}
                            max={365}
                            value={regenerateDays}
                            onChange={(e) => setRegenerateDays(e.target.value)}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setRegenerateId(null)}>
                            Cancel
                        </Button>
                        <Button disabled={!isValidExpiry(regenerateDays)} onClick={handleRegenerate}>
                            Regenerate
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={!!revokeId}
                setOpen={() => setRevokeId(null)}
                title="Revoke API key?"
                description="Accounting will immediately lose access using this key. This cannot be undone."
                onConfirm={handleRevoke}
                confirmBtnTitle="Revoke"
                variant="destructive"
            />

            {/* Closes only through the Close button, so the one-time key is not lost by an outside click or Escape. */}
            <Dialog open={!!newKey}>
                <DialogContent
                    showCloseButton={false}
                    onInteractOutside={(e) => e.preventDefault()}
                    onEscapeKeyDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                    }}
                >
                    <DialogHeader>
                        <DialogTitle>Your new API key</DialogTitle>
                        <DialogDescription>
                            Copy and save this key securely now. It will not be shown again.
                        </DialogDescription>
                    </DialogHeader>
                    <Input
                        readOnly
                        aria-label="New API key"
                        className="font-mono"
                        value={newKey}
                        onFocus={(e) => e.target.select()}
                    />
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setNewKey('')}>
                            Close
                        </Button>
                        <Button onClick={copyKey}>
                            <Copy /> Copy Key
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
}
