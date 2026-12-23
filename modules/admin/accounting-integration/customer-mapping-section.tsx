import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Plus, Trash2, Users } from 'lucide-react';
import {
    AccountingCustomerMapping,
    getAccountingError,
    useDisableAccountingCustomerMapping,
    useGetAccountingCustomerMappings,
    useSaveAccountingCustomerMapping,
} from '@/api-queries/accounting-integration';
import { useDebtorList } from '@/api-queries/debtor';
import ConfirmDialog from '@/components/confirm-dialog';
import Loader from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadError, Warning } from './shared';

const PAGE_SIZE = 25;
const MAX_MAPPINGS_PER_REQUEST = 100;

type DraftMapping = { companyDebtorId: string; accountingCustomerId: string };

function normalizeMappings(data: unknown): { rows: AccountingCustomerMapping[]; count: number } {
    if (Array.isArray(data)) return { rows: data as AccountingCustomerMapping[], count: data.length };
    const d = (data ?? {}) as {
        rows?: AccountingCustomerMapping[];
        mappings?: AccountingCustomerMapping[];
        count?: number;
    };
    const rows = d.rows ?? d.mappings ?? [];
    return { rows, count: d.count ?? rows.length };
}

export default function CustomerMappingSection({
    companyId,
    connectionId,
}: {
    companyId: string;
    connectionId: string;
}) {
    const [offset, setOffset] = useState(0);
    const [debtorSearch, setDebtorSearch] = useState('');
    const [drafts, setDrafts] = useState<DraftMapping[]>([{ companyDebtorId: '', accountingCustomerId: '' }]);
    const [disableId, setDisableId] = useState<string | null>(null);

    const mappingsQuery = useGetAccountingCustomerMappings(connectionId, PAGE_SIZE, offset);
    const debtorsQuery = useDebtorList({ limit: 100, offset: 0, search: debtorSearch || undefined, status: 'ACTIVE' }, { enabled: !!companyId });
    const save = useSaveAccountingCustomerMapping();
    const disable = useDisableAccountingCustomerMapping();

    const debtorOptions = useMemo(() => {
        const data = debtorsQuery.data as { data?: { rows?: Array<{ id: string | number; debtorCode?: string | null; name?: string | null; debtorName?: string | null }> } } | undefined;
        const rows = data?.data?.rows ?? [];
        return rows.map((d) => ({
            id: String(d.id),
            label: `${d.debtorCode ? `${d.debtorCode} - ` : ''}${d.name ?? d.debtorName ?? 'Unnamed debtor'}`,
        }));
    }, [debtorsQuery.data]);

    const debtorLabel = (id?: string) => {
        if (!id) return '—';
        const found = debtorOptions.find((d: { id: string; label: string }) => d.id === id);
        return found?.label ?? id;
    };

    const updateDraft = (index: number, patch: Partial<DraftMapping>) => {
        setDrafts((prev) => prev.map((d, i) => (i === index ? { ...d, ...patch } : d)));
    };

    const addDraft = () => {
        setDrafts((prev) => {
            if (prev.length >= MAX_MAPPINGS_PER_REQUEST) {
                toast.error(`Maximum ${MAX_MAPPINGS_PER_REQUEST} mappings per request.`);
                return prev;
            }
            return [...prev, { companyDebtorId: '', accountingCustomerId: '' }];
        });
    };

    const removeDraft = (index: number) => {
        setDrafts((prev) => (prev.length === 1 ? [{ companyDebtorId: '', accountingCustomerId: '' }] : prev.filter((_, i) => i !== index)));
    };

    const handleSave = () => {
        if (!connectionId) return;
        const cleaned = drafts
            .map((d) => ({ companyDebtorId: d.companyDebtorId.trim(), accountingCustomerId: d.accountingCustomerId.trim() }))
            .filter((d) => d.companyDebtorId || d.accountingCustomerId);

        if (cleaned.length === 0) {
            toast.error('Add at least one mapping.');
            return;
        }
        const invalid = cleaned.find((d) => !d.companyDebtorId || !d.accountingCustomerId);
        if (invalid) {
            toast.error('Each mapping needs both a POS debtor and an Accounting customer ID.');
            return;
        }
        if (cleaned.length > MAX_MAPPINGS_PER_REQUEST) {
            toast.error(`Maximum ${MAX_MAPPINGS_PER_REQUEST} mappings per request.`);
            return;
        }

        save.mutate(
            { connectionId, mappings: cleaned },
            {
                onSuccess: () => setDrafts([{ companyDebtorId: '', accountingCustomerId: '' }]),
            },
        );
    };

    const handleDisable = () => {
        if (!disableId || !connectionId) return;
        disable.mutate({ connectionId, id: disableId }, { onSettled: () => setDisableId(null) });
    };

    const { rows, count } = normalizeMappings(mappingsQuery.data);
    const canPrev = offset > 0;
    const canNext = offset + PAGE_SIZE < count;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Users className="h-4 w-4" /> Customer Mapping
                </CardTitle>
                <CardDescription>
                    Map POS debtors to Accounting customer IDs. Verify Accounting customer IDs with the Accounting team
                    before saving.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {!connectionId && <p className="text-muted-foreground text-sm">Select a connection above to manage mappings.</p>}

                {connectionId && (
                    <>
                        <Warning>
                            Previously posted customer mappings cannot be reassigned. Re-enable by saving the same pair
                            again.
                        </Warning>

                        <div className="space-y-3 rounded-md border p-3">
                            <div className="flex flex-wrap items-end gap-3">
                                <div className="space-y-1">
                                    <Label htmlFor="debtor-search">Search POS debtor</Label>
                                    <Input
                                        id="debtor-search"
                                        placeholder="Search by name/code..."
                                        value={debtorSearch}
                                        onChange={(e) => setDebtorSearch(e.target.value)}
                                        className="w-72"
                                    />
                                </div>
                                <p className="text-muted-foreground pb-2 text-xs">
                                    {debtorsQuery.isLoading ? 'Loading debtors…' : `${debtorOptions.length} debtor(s) loaded`}
                                </p>
                            </div>

                            <div className="space-y-2">
                                {drafts.map((draft, index) => (
                                    <div key={index} className="grid gap-2 md:grid-cols-[1fr_1fr_auto] md:items-end">
                                        <div className="space-y-1">
                                            <Label>POS Debtor *</Label>
                                            <Select
                                                value={draft.companyDebtorId || undefined}
                                                onValueChange={(value) => updateDraft(index, { companyDebtorId: value })}
                                            >
                                                <SelectTrigger className="w-full">
                                                    <SelectValue placeholder="Select POS debtor" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {debtorOptions.map((d: { id: string; label: string }) => (
                                                        <SelectItem key={d.id} value={d.id}>
                                                            {d.label}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="space-y-1">
                                            <Label htmlFor={`acct-customer-${index}`}>Accounting Customer ID *</Label>
                                            <Input
                                                id={`acct-customer-${index}`}
                                                placeholder="Accounting customer UUID/ID"
                                                value={draft.accountingCustomerId}
                                                onChange={(e) => updateDraft(index, { accountingCustomerId: e.target.value })}
                                            />
                                        </div>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="icon"
                                            onClick={() => removeDraft(index)}
                                            disabled={save.isPending}
                                            aria-label="Remove mapping row"
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                ))}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                <Button type="button" variant="outline" onClick={addDraft} disabled={save.isPending}>
                                    <Plus className="h-4 w-4" /> Add mapping
                                </Button>
                                <Button onClick={handleSave} disabled={save.isPending || !connectionId}>
                                    {save.isPending ? 'Saving…' : 'Save mappings'}
                                </Button>
                            </div>
                        </div>

                        {mappingsQuery.isLoading && <Loader />}
                        {mappingsQuery.error && (
                            <LoadError message={getAccountingError(mappingsQuery.error)} onRetry={() => mappingsQuery.refetch()} />
                        )}

                        {!mappingsQuery.isLoading && !mappingsQuery.error && (
                            <div className="rounded-md border">
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>POS Debtor</TableHead>
                                            <TableHead>Accounting Customer ID</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="text-center">Action</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {rows.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={4} className="text-muted-foreground text-center">
                                                    No customer mappings found.
                                                </TableCell>
                                            </TableRow>
                                        )}
                                        {rows.map((m) => {
                                            const status =
                                                m.status ?? (m.enabled === false ? 'DISABLED' : m.enabled === true ? 'ACTIVE' : '');
                                            const isActive = status === 'ACTIVE' || m.enabled === true;
                                            return (
                                                <TableRow key={m.id}>
                                                    <TableCell className="whitespace-normal">
                                                        {m.debtorName || m.debtorCode
                                                            ? `${m.debtorCode ? `${m.debtorCode} - ` : ''}${m.debtorName ?? ''}`
                                                            : debtorLabel(m.companyDebtorId)}
                                                    </TableCell>
                                                    <TableCell className="font-mono text-xs">
                                                        {m.accountingCustomerName || m.accountingCustomerId || '—'}
                                                    </TableCell>
                                                    <TableCell>
                                                        {status ? (
                                                            <Badge
                                                                variant="secondary"
                                                                className={isActive ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-700'}
                                                            >
                                                                {status}
                                                            </Badge>
                                                        ) : (
                                                            '—'
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-center">
                                                        {isActive && (
                                                            <Button
                                                                variant="destructive"
                                                                size="sm"
                                                                disabled={disable.isPending}
                                                                onClick={() => setDisableId(m.id)}
                                                            >
                                                                Disable
                                                            </Button>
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

            <ConfirmDialog
                open={!!disableId}
                setOpen={() => setDisableId(null)}
                title="Disable customer mapping?"
                description="This mapping will be disabled. Re-enable by saving the same debtor/customer pair again."
                onConfirm={handleDisable}
                confirmBtnTitle="Disable"
                variant="destructive"
            />
        </Card>
    );
}
