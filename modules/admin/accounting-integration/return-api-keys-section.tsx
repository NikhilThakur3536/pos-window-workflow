import { useState } from 'react';
import { toast } from 'sonner';
import { Copy, KeyRound } from 'lucide-react';
import {
    AccountingReturnApiKey,
    RETURN_KEY_TYPES,
    ReturnKeyType,
    getAccountingError,
    useGenerateAccountingReturnKey,
    useGetAccountingReturnKeys,
    useRegenerateAccountingReturnKey,
    useRevokeAccountingReturnKey,
} from '@/api-queries/accounting-integration';
import ConfirmDialog from '@/components/confirm-dialog';
import Loader from '@/components/loader';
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
import { LoadError, Warning, formatDateTime } from './shared';

const DEFAULT_EXPIRY_DAYS = '90';
const PAGE_SIZE = 25;

const STATUS_STYLES: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-800',
    EXPIRED: 'bg-amber-100 text-amber-800',
    REVOKED: 'bg-red-100 text-red-800',
};

const isValidExpiry = (value: string) => Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 365;

function normalizeKeys(data: unknown): { rows: AccountingReturnApiKey[]; count: number } {
    if (Array.isArray(data)) return { rows: data as AccountingReturnApiKey[], count: data.length };
    const d = (data ?? {}) as { rows?: AccountingReturnApiKey[]; keys?: AccountingReturnApiKey[]; count?: number };
    const rows = d.rows ?? d.keys ?? [];
    return { rows, count: d.count ?? rows.length };
}

export default function ReturnApiKeysSection({ connectionId }: { connectionId: string }) {
    const [offset, setOffset] = useState(0);
    const { data, isLoading, error, refetch } = useGetAccountingReturnKeys(connectionId, PAGE_SIZE, offset);
    const generate = useGenerateAccountingReturnKey();
    const regenerate = useRegenerateAccountingReturnKey();
    const revoke = useRevokeAccountingReturnKey();

    const [types, setTypes] = useState<ReturnKeyType[]>([...RETURN_KEY_TYPES]);
    const [expiresInDays, setExpiresInDays] = useState(DEFAULT_EXPIRY_DAYS);
    const [newKey, setNewKey] = useState('');
    const [regenerateId, setRegenerateId] = useState<string | null>(null);
    const [regenerateDays, setRegenerateDays] = useState(DEFAULT_EXPIRY_DAYS);
    const [revokeId, setRevokeId] = useState<string | null>(null);

    const isBusy = generate.isPending || regenerate.isPending || revoke.isPending;
    const canGenerate = !!connectionId && types.length > 0 && isValidExpiry(expiresInDays) && !isBusy;

    const showError = (err: unknown) => toast.error(getAccountingError(err));
    const showNewKey = (apiKey: string) => {
        setNewKey(apiKey);
        generate.reset();
        regenerate.reset();
    };

    const handleGenerate = () => {
        if (!canGenerate) return;
        generate.mutate(
            { connectionId, types, expiresInDays: Number(expiresInDays) },
            {
                onSuccess: (result) => {
                    showNewKey((result as { apiKey?: string })?.apiKey ?? '');
                    setExpiresInDays(DEFAULT_EXPIRY_DAYS);
                },
                onError: showError,
            },
        );
    };

    const handleRegenerate = () => {
        if (!regenerateId) return;
        regenerate.mutate(
            { connectionId, id: regenerateId, expiresInDays: Number(regenerateDays) },
            { onSuccess: (result) => showNewKey((result as { apiKey?: string })?.apiKey ?? ''), onError: showError },
        );
        setRegenerateId(null);
    };

    const handleRevoke = () => {
        if (!revokeId) return;
        revoke.mutate(
            { connectionId, id: revokeId },
            { onSuccess: () => toast.success('Return API key revoked'), onError: showError },
        );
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

    const toggleType = (type: ReturnKeyType, checked: boolean) =>
        setTypes((prev) => (checked ? [...prev, type] : prev.filter((t) => t !== type)));

    const { rows, count } = normalizeKeys(data);
    const canPrev = offset > 0;
    const canNext = offset + PAGE_SIZE < count;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4" /> Return API Keys
                </CardTitle>
                <CardDescription>
                    Generate keys for Accounting to send return/receipt transactions into POS. Share securely with the
                    Accounting admin.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!connectionId && <p className="text-muted-foreground text-sm">Select a connection above to manage return keys.</p>}

                {connectionId && (
                    <>
                        <div className="space-y-3">
                            <div className="flex flex-wrap gap-4">
                                {RETURN_KEY_TYPES.map((type) => (
                                    <Label key={type} className="font-normal">
                                        <Checkbox
                                            checked={types.includes(type)}
                                            onCheckedChange={(checked) => toggleType(type, checked === true)}
                                            disabled={isBusy}
                                        />
                                        {type.replace(/_/g, ' ')}
                                    </Label>
                                ))}
                            </div>
                            <div className="flex flex-wrap items-end gap-3">
                                <div className="space-y-1">
                                    <Label htmlFor="return-expiry-days">Expiry in Days</Label>
                                    <Input
                                        id="return-expiry-days"
                                        type="number"
                                        min={1}
                                        max={365}
                                        value={expiresInDays}
                                        onChange={(e) => setExpiresInDays(e.target.value)}
                                        className="w-40"
                                    />
                                    {!isValidExpiry(expiresInDays) && (
                                        <p className="text-xs text-red-600">Enter a whole number from 1 to 365.</p>
                                    )}
                                </div>
                                <Button disabled={!canGenerate} onClick={handleGenerate}>
                                    {generate.isPending ? 'Generating…' : 'Generate Return API Key'}
                                </Button>
                            </div>
                        </div>

                        {isLoading && <Loader />}
                        {error && <LoadError message={getAccountingError(error)} onRetry={() => refetch()} />}

                        {!isLoading && !error && (
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Permissions</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead>Expiry Date</TableHead>
                                            <TableHead>Created</TableHead>
                                            <TableHead>Last Used</TableHead>
                                            <TableHead className="text-center">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rows.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={6} className="text-muted-foreground text-center">
                                                    No return API keys generated yet.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {rows.map((key) => {
                                            const perms = key.types ?? key.permissions ?? [];
                                            const status = String(key.status ?? '');
                                            return (
                                                <TableRow key={key.id}>
                                                    <TableCell className="whitespace-normal">
                                                        {perms.length ? perms.join(', ') : '—'}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="secondary" className={STATUS_STYLES[status]}>
                                                            {status || '—'}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>{formatDateTime(key.expiresAt)}</TableCell>
                                                    <TableCell>{formatDateTime(key.createdAt)}</TableCell>
                                                    <TableCell>{formatDateTime(key.lastUsedAt)}</TableCell>
                                                    <TableCell className="text-center">
                                                        {status !== 'REVOKED' && (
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
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </div>
                        )}

                        {count > PAGE_SIZE && (
                            <div className="flex items-center justify-end gap-2">
                                <Button variant="outline" size="sm" disabled={!canPrev} onClick={() => setOffset((o) => Math.max(0, o - PAGE_SIZE))}>
                                    Previous
                                </Button>
                                <span className="text-muted-foreground text-sm">
                                    {offset + 1}-{Math.min(offset + PAGE_SIZE, count)} of {count}
                                </span>
                                <Button variant="outline" size="sm" disabled={!canNext} onClick={() => setOffset((o) => o + PAGE_SIZE)}>
                                    Next
                                </Button>
                            </div>
                        )}
                    </>
                )}
            </CardContent>

            <Dialog open={!!regenerateId} onOpenChange={(open) => !open && setRegenerateId(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Regenerate return API key?</DialogTitle>
                        <DialogDescription>
                            The old key becomes invalid immediately. Update the new key in Accounting before they send
                            more transactions.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-1">
                        <Label htmlFor="regenerate-return-days">Expiry in Days (1–365)</Label>
                        <Input
                            id="regenerate-return-days"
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
                title="Revoke return API key?"
                description="Accounting will immediately lose access using this key. This cannot be undone."
                onConfirm={handleRevoke}
                confirmBtnTitle="Revoke"
                variant="destructive"
            />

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
                        <DialogTitle>Your new return API key</DialogTitle>
                        <DialogDescription>
                            Copy this key now and share it securely with the Accounting admin. For security, it will not
                            be shown again.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-2">
                        <Input readOnly value={newKey} className="font-mono text-xs" />
                        <Button variant="outline" size="sm" onClick={copyKey}>
                            <Copy className="h-4 w-4" /> Copy
                        </Button>
                        <Warning>This key will not be shown again. Save it before closing.</Warning>
                    </div>
                    <DialogFooter>
                        <Button onClick={() => setNewKey('')}>Close</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </Card>
    );
}
