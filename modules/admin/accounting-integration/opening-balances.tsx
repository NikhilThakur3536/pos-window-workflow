import { useState } from 'react';
import moment from 'moment-timezone';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';
import { getAccountingError } from '@/api-queries/accounting-integration';
import {
    OPENING_MAX_LINES,
    OPENING_PAGE_SIZE,
    OpeningPayload,
    Row,
    listOf,
    pick,
    pickText,
    useGetOpenings,
    useSaveOpening,
} from '@/api-queries/accounting-integration/reconciliation';
import { toAgeingInvoices, useGetDebtorAgeing } from '@/api-queries/debtor-reconciliation';
import { useGetDebtorReceipts } from '@/api-queries/debtor/receipts';
import ConfirmDialog from '@/components/confirm-dialog';
import Loader from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MappingSelect, Pager, SelectedConnection } from './reconciliation-shared';
import { LoadError, Warning, formatDateTime } from './shared';

type InvoiceLine = { invoiceId: string; dueDate: string; amount: string; label: string };
type CreditLine = { type: 'RECEIPT' | 'CREDIT_NOTE'; id: string; amount: string; label: string };

const isAmount = (value: string) => /^\d+(\.\d{1,2})?$/.test(value.trim()) && Number(value) > 0;
// Summed in cents so that money never picks up floating point noise.
const cents = (lines: { amount: unknown }[]) =>
    lines.reduce((total, line) => total + Math.round((Number(line.amount) || 0) * 100), 0);
const netOf = (invoices: { amount: unknown }[], credits: { amount: unknown }[]) =>
    ((cents(invoices) - cents(credits)) / 100).toFixed(2);

const arrayOf = (record: unknown, key: string) => {
    const value = pick(record, key);
    return Array.isArray(value) ? (value as Row[]) : null;
};

const isActiveRecord = (record: Row) =>
    record.active === true || record.isActive === true || record.status === 'ACTIVE';

const recordNet = (record: Row) => {
    const given = pickText(record, 'netAmount', 'openingNet', 'net', 'openingBalance', 'amount');
    if (given) return given;
    const invoices = arrayOf(record, 'invoices');
    const credits = arrayOf(record, 'credits');
    return invoices && credits ? netOf(invoices as { amount: unknown }[], credits as { amount: unknown }[]) : '—';
};

function OpeningForm({ connection, mapping }: { connection: SelectedConnection; mapping: Row }) {
    const mappingId = String(mapping.id);
    const companyDebtorId = pickText(mapping, 'companyDebtorId');
    const cutoverDate = connection.cutoverDate?.slice(0, 10) ?? '';

    const [invoices, setInvoices] = useState<InvoiceLine[]>([]);
    const [credits, setCredits] = useState<CreditLine[]>([]);
    const [reason, setReason] = useState('');
    const [replacesId, setReplacesId] = useState('');
    const [offset, setOffset] = useState(0);
    const [pending, setPending] = useState<OpeningPayload | null>(null);

    const history = useGetOpenings(connection.id, mappingId, offset);
    const records = listOf(history.data);
    const identified = records.find(isActiveRecord);
    const active = (pick(history.data, 'active', 'current') as Row | undefined) ?? identified;
    const hasHistory = records.length > 0 || !!active || offset > 0;
    const save = useSaveOpening();

    // Open items as they stood the day before the integration start date.
    const asOfDate = cutoverDate ? moment(cutoverDate).subtract(1, 'day').format('YYYY-MM-DD') : '';
    const ageing = useGetDebtorAgeing(companyDebtorId && asOfDate ? { companyDebtorId, asOfDate } : null);
    const openInvoices = toAgeingInvoices(ageing.data?.data, asOfDate);
    const receipts = useGetDebtorReceipts({ companyDebtorId, isAllocationPending: true, limit: 100, offset: 0 });
    const openReceipts = (receipts.data?.data?.rows ?? []).filter((r) => Number(r.unallocatedAmount) > 0);

    const addInvoice = (line: InvoiceLine) => {
        if (invoices.length >= OPENING_MAX_LINES) return toast.error(`Maximum ${OPENING_MAX_LINES} invoices.`);
        setInvoices((prev) => [...prev, line]);
    };
    const addCredit = (line: CreditLine) => {
        if (credits.length >= OPENING_MAX_LINES) return toast.error(`Maximum ${OPENING_MAX_LINES} credits.`);
        setCredits((prev) => [...prev, line]);
    };
    const editInvoice = (index: number, change: Partial<InvoiceLine>) =>
        setInvoices((prev) => prev.map((line, i) => (i === index ? { ...line, ...change } : line)));
    const editCredit = (index: number, change: Partial<CreditLine>) =>
        setCredits((prev) => prev.map((line, i) => (i === index ? { ...line, ...change } : line)));

    const correct = (record: Row) => {
        setReplacesId(String(record.id));
        setReason('');
        setInvoices(
            (arrayOf(record, 'invoices') ?? []).map((line) => ({
                invoiceId: pickText(line, 'invoiceId', 'id'),
                dueDate: pickText(line, 'dueDate').slice(0, 10),
                amount: pickText(line, 'amount'),
                label: pickText(line, 'invoiceNumber', 'documentNumber'),
            })),
        );
        setCredits(
            (arrayOf(record, 'credits') ?? []).map((line) => ({
                type: pickText(line, 'type') === 'CREDIT_NOTE' ? 'CREDIT_NOTE' : 'RECEIPT',
                id: pickText(line, 'id'),
                amount: pickText(line, 'amount'),
                label: pickText(line, 'documentNumber', 'receiptNumber'),
            })),
        );
    };

    const reset = () => {
        setInvoices([]);
        setCredits([]);
        setReason('');
        setReplacesId('');
    };

    const review = () => {
        if (invoices.some((l) => !l.invoiceId.trim() || !l.dueDate || !isAmount(l.amount))) {
            return toast.error('Every invoice needs an ID, a due date and an amount above zero.');
        }
        if (credits.some((l) => !l.id.trim() || !isAmount(l.amount))) {
            return toast.error('Every credit needs an ID and an amount above zero.');
        }
        const ids = [...invoices.map((l) => l.invoiceId.trim()), ...credits.map((l) => l.id.trim())];
        if (new Set(ids).size !== ids.length) return toast.error('The same document is listed twice.');
        if (!reason.trim()) return toast.error('Enter a reason.');

        setPending({
            connectionId: connection.id,
            mappingId,
            cutoverDate,
            currency: connection.currency,
            invoices: invoices.map((l) => ({
                invoiceId: l.invoiceId.trim(),
                dueDate: l.dueDate,
                amount: Number(l.amount).toFixed(2),
            })),
            credits: credits.map((l) => ({ type: l.type, id: l.id.trim(), amount: Number(l.amount).toFixed(2) })),
            reason: reason.trim(),
            ...(replacesId ? { replacesId } : {}),
        });
    };

    const confirm = () => {
        if (!pending) return;
        save.mutate(pending, {
            onSuccess: () => {
                reset();
                setOffset(0);
                toast.success('Opening balance saved');
            },
            onError: (error) => toast.error(getAccountingError(error)),
        });
        setPending(null);
    };

    // With an existing opening, a new save must say which record it replaces.
    const needsCorrectionChoice = hasHistory && !replacesId;
    const canSave = history.data !== undefined && !history.error && !needsCorrectionChoice && !save.isPending;

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-6 text-sm">
                <span>
                    Cutover date: <b>{cutoverDate || '—'}</b>
                </span>
                <span>
                    Currency: <b>{connection.currency}</b>
                </span>
                <span>
                    Active opening balance: <b>{active ? recordNet(active) : '—'}</b>
                </span>
            </div>

            {needsCorrectionChoice && (
                <Warning>
                    An opening balance already exists. Click “Correct” on the current record below to change it.
                </Warning>
            )}

            <fieldset disabled={save.isPending} className="space-y-4">
                <div className="space-y-2 rounded-md border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-medium">Outstanding invoices ({invoices.length})</div>
                        <div className="flex flex-wrap gap-2">
                            <Select
                                value=""
                                onValueChange={(id) => {
                                    const found = openInvoices.find(
                                        (i) => String(i.debtorInvoicingOrderId ?? i.id) === id,
                                    );
                                    if (!found) return;
                                    const row = ageing.data?.data?.rows?.find((r) => r.sourceDocumentId === id);
                                    addInvoice({
                                        invoiceId: id,
                                        dueDate: (row?.dueDate || found.invoiceDate || '').slice(0, 10),
                                        amount: Number(found.outstandingAmount || 0).toFixed(2),
                                        label: found.invoiceNumber ?? '',
                                    });
                                }}
                            >
                                <SelectTrigger className="w-72">
                                    <SelectValue
                                        placeholder={
                                            ageing.isFetching ? 'Loading invoices…' : 'Add an open POS invoice'
                                        }
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {openInvoices
                                        .filter(
                                            (i) =>
                                                !invoices.some(
                                                    (l) => l.invoiceId === String(i.debtorInvoicingOrderId ?? i.id),
                                                ),
                                        )
                                        .map((i) => (
                                            <SelectItem
                                                key={String(i.debtorInvoicingOrderId ?? i.id)}
                                                value={String(i.debtorInvoicingOrderId ?? i.id)}
                                            >
                                                {i.invoiceNumber} · {Number(i.outstandingAmount || 0).toFixed(2)}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => addInvoice({ invoiceId: '', dueDate: '', amount: '', label: '' })}
                            >
                                <Plus className="h-4 w-4" /> Add by ID
                            </Button>
                        </div>
                    </div>
                    {invoices.map((line, index) => (
                        <div key={index} className="flex flex-wrap items-center gap-2">
                            <Input
                                aria-label="Invoice ID"
                                placeholder="POS invoice ID"
                                className="w-80 font-mono text-xs"
                                value={line.invoiceId}
                                onChange={(e) => editInvoice(index, { invoiceId: e.target.value, label: '' })}
                            />
                            <Input
                                aria-label="Due date"
                                type="date"
                                className="w-44"
                                value={line.dueDate}
                                onChange={(e) => editInvoice(index, { dueDate: e.target.value })}
                            />
                            <Input
                                aria-label="Invoice amount"
                                inputMode="decimal"
                                placeholder="0.00"
                                className="w-32 text-right"
                                value={line.amount}
                                onChange={(e) => editInvoice(index, { amount: e.target.value })}
                            />
                            <span className="text-muted-foreground text-sm">{line.label}</span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Remove invoice"
                                onClick={() => setInvoices(invoices.filter((_, i) => i !== index))}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>

                <div className="space-y-2 rounded-md border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="font-medium">Unused receipts and credit notes ({credits.length})</div>
                        <div className="flex flex-wrap gap-2">
                            <Select
                                value=""
                                onValueChange={(id) => {
                                    const found = openReceipts.find((r) => r.id === id);
                                    if (!found) return;
                                    addCredit({
                                        type: 'RECEIPT',
                                        id,
                                        amount: Number(found.unallocatedAmount).toFixed(2),
                                        label: pickText(found, 'receiptNumber', 'referenceNumber', 'documentNumber'),
                                    });
                                }}
                            >
                                <SelectTrigger className="w-72">
                                    <SelectValue
                                        placeholder={
                                            receipts.isFetching ? 'Loading receipts…' : 'Add an unused receipt'
                                        }
                                    />
                                </SelectTrigger>
                                <SelectContent>
                                    {openReceipts
                                        .filter((r) => !credits.some((l) => l.id === r.id))
                                        .map((r) => (
                                            <SelectItem key={r.id} value={r.id}>
                                                {pickText(r, 'receiptNumber', 'referenceNumber', 'documentNumber') ||
                                                    r.id.slice(0, 8)}{' '}
                                                · {Number(r.unallocatedAmount).toFixed(2)}
                                            </SelectItem>
                                        ))}
                                </SelectContent>
                            </Select>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => addCredit({ type: 'CREDIT_NOTE', id: '', amount: '', label: '' })}
                            >
                                <Plus className="h-4 w-4" /> Add by ID
                            </Button>
                        </div>
                    </div>
                    {credits.map((line, index) => (
                        <div key={index} className="flex flex-wrap items-center gap-2">
                            <Select
                                value={line.type}
                                onValueChange={(type) => editCredit(index, { type: type as CreditLine['type'] })}
                            >
                                <SelectTrigger className="w-40">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="RECEIPT">Receipt</SelectItem>
                                    <SelectItem value="CREDIT_NOTE">Credit Note</SelectItem>
                                </SelectContent>
                            </Select>
                            <Input
                                aria-label="Credit ID"
                                placeholder="POS receipt or credit note ID"
                                className="w-80 font-mono text-xs"
                                value={line.id}
                                onChange={(e) => editCredit(index, { id: e.target.value, label: '' })}
                            />
                            <Input
                                aria-label="Credit amount"
                                inputMode="decimal"
                                placeholder="0.00"
                                className="w-32 text-right"
                                value={line.amount}
                                onChange={(e) => editCredit(index, { amount: e.target.value })}
                            />
                            <span className="text-muted-foreground text-sm">{line.label}</span>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                aria-label="Remove credit"
                                onClick={() => setCredits(credits.filter((_, i) => i !== index))}
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                </div>

                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="w-full max-w-lg space-y-1">
                        <Label htmlFor="opening-reason">Reason</Label>
                        <Input
                            id="opening-reason"
                            placeholder="Opening balance before integration"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </div>
                    <div className="flex items-center gap-3">
                        <span className="text-sm">
                            Opening balance: <b>{netOf(invoices, credits)}</b>
                        </span>
                        {(replacesId || invoices.length > 0 || credits.length > 0) && (
                            <Button type="button" variant="outline" onClick={reset}>
                                Clear
                            </Button>
                        )}
                        <Button type="button" disabled={!canSave} onClick={review}>
                            {save.isPending ? 'Saving…' : replacesId ? 'Save Correction' : 'Save Opening Balance'}
                        </Button>
                    </div>
                </div>
            </fieldset>

            <div className="font-medium">History</div>
            {history.isLoading && <Loader />}
            {history.error && (
                <LoadError message={getAccountingError(history.error)} onRetry={() => history.refetch()} />
            )}
            {history.data !== undefined && (
                <div className="rounded-md border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Created</TableHead>
                                <TableHead>Reason</TableHead>
                                <TableHead className="text-right">Opening Balance</TableHead>
                                <TableHead>Version</TableHead>
                                <TableHead />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {records.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-muted-foreground text-center">
                                        No opening balance saved yet.
                                    </TableCell>
                                </TableRow>
                            )}
                            {records.map((record) => {
                                const isActive = isActiveRecord(record) || record.id === active?.id;
                                return (
                                    <TableRow key={String(record.id)}>
                                        <TableCell>{formatDateTime(pickText(record, 'createdAt') || null)}</TableCell>
                                        <TableCell className="whitespace-normal">
                                            {pickText(record, 'reason')}
                                        </TableCell>
                                        <TableCell className="text-right">{recordNet(record)}</TableCell>
                                        <TableCell>
                                            {active ? (
                                                <Badge
                                                    variant="secondary"
                                                    className={isActive ? 'bg-green-100 text-green-800' : ''}
                                                >
                                                    {isActive ? 'Active' : 'Previous'}
                                                </Badge>
                                            ) : (
                                                '—'
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {/* If the list does not mark the current record, any row can be chosen. */}
                                            {(!active || isActive) && (
                                                <Button variant="outline" size="sm" onClick={() => correct(record)}>
                                                    Correct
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
            <Pager
                canPrevious={offset > 0}
                canNext={records.length === OPENING_PAGE_SIZE}
                onPrevious={() => setOffset(offset - OPENING_PAGE_SIZE)}
                onNext={() => setOffset(offset + OPENING_PAGE_SIZE)}
            />

            <ConfirmDialog
                open={!!pending}
                setOpen={() => setPending(null)}
                title={pending?.replacesId ? 'Replace the opening balance?' : 'Save the opening balance?'}
                description={
                    pending
                        ? `${pending.invoices.length} invoice(s) and ${pending.credits.length} credit(s). Opening balance ${pending.currency} ${netOf(pending.invoices, pending.credits)} at ${pending.cutoverDate}.`
                        : ''
                }
                onConfirm={confirm}
                confirmBtnTitle="Save"
            />
        </div>
    );
}

export default function OpeningBalances({ connection }: { connection: SelectedConnection }) {
    const [mapping, setMapping] = useState<Row | null>(null);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Opening Balances</CardTitle>
                <CardDescription>
                    Record each customer’s unpaid invoices and unused credits from before the integration start date.
                    Leave both lists empty for a zero opening balance.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <MappingSelect connectionId={connection.id} value={mapping} onChange={setMapping} />
                {/* Keyed so that no lines carry over to another customer. */}
                {mapping && <OpeningForm key={String(mapping.id)} connection={connection} mapping={mapping} />}
            </CardContent>
        </Card>
    );
}
