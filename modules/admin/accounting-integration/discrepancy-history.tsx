import { Fragment, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { getAccountingError } from '@/api-queries/accounting-integration';
import {
    CHECK_PAGE_SIZE,
    CHECK_STATUSES,
    CheckFilters,
    Row,
    listChecks,
    listOf,
    pick,
    pickText,
    useGetChecks,
    useReviewCheck,
    useRunCustomerCheck,
} from '@/api-queries/accounting-integration/reconciliation';
import Loader from '@/components/loader';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BalanceComparison, differingFields } from './customer-reconciliation';
import { MappingSelect, Pager, SelectedConnection, StatusBadge } from './reconciliation-shared';
import { LoadError, formatDateTime } from './shared';

type Action = { check: Row; resolve: boolean };

const asOfOf = (check: Row) => pickText(check, 'asOf').slice(0, 10);
const isResolved = (check: Row) => !!pick(check, 'resolvedByRunId', 'resolvedAt') || check.resolved === true;

function ReviewDialog({
    connectionId,
    action,
    onClose,
}: {
    connectionId: string;
    action: Action;
    onClose: () => void;
}) {
    const { check, resolve } = action;
    const mappingId = pickText(check, 'mappingId');
    const [note, setNote] = useState('');
    const review = useReviewCheck();

    // Resolution is only allowed with a later successful check of the same customer and date.
    const matched = useQuery({
        queryKey: ['accounting-reconciliation-match', connectionId, mappingId, asOfOf(check), check.id],
        queryFn: async () => {
            const data = await listChecks({
                connectionId,
                mappingId,
                asOf: asOfOf(check),
                status: 'MATCHED',
                unresolvedOnly: false,
            });
            return (
                listOf(data)
                    .filter((run) => run.status === 'MATCHED')
                    .filter((run) => pickText(run, 'createdAt') >= pickText(check, 'createdAt'))
                    .sort((a, b) => pickText(b, 'createdAt').localeCompare(pickText(a, 'createdAt')))[0] ?? null
            );
        },
        enabled: resolve,
        gcTime: 0,
    });

    const submit = () => {
        review.mutate(
            {
                connectionId,
                mappingId,
                runId: String(check.id),
                note: note.trim(),
                ...(resolve && matched.data ? { resolvedByRunId: String(matched.data.id) } : {}),
            },
            {
                onSuccess: () => {
                    toast.success(resolve ? 'Discrepancy resolved' : 'Review note saved');
                    onClose();
                },
                onError: (error) => toast.error(getAccountingError(error)),
            },
        );
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{resolve ? 'Resolve discrepancy' : 'Review discrepancy'}</DialogTitle>
                    <DialogDescription>
                        {resolve
                            ? `Needs a matching check for ${asOfOf(check)}.`
                            : 'Record what you are checking. No financial transaction is changed.'}
                    </DialogDescription>
                </DialogHeader>
                {resolve && (
                    <p className="text-sm">
                        {matched.isFetching
                            ? 'Looking for a matching check…'
                            : matched.data
                              ? `Matched check from ${formatDateTime(pickText(matched.data, 'createdAt') || null)} will be used.`
                              : matched.error
                                ? getAccountingError(matched.error)
                                : 'No matching check yet. Correct the transaction, then click Recheck.'}
                    </p>
                )}
                <div className="space-y-1">
                    <Label htmlFor="review-note">Note</Label>
                    <Input id="review-note" value={note} onChange={(e) => setNote(e.target.value)} />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button
                        disabled={
                            !note.trim() || review.isPending || (resolve && (!matched.data || matched.isFetching))
                        }
                        onClick={submit}
                    >
                        {resolve ? 'Resolve' : 'Save Note'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

export default function DiscrepancyHistory({ connection }: { connection: SelectedConnection }) {
    const [mapping, setMapping] = useState<Row | null>(null);
    const [asOf, setAsOf] = useState('');
    const [status, setStatus] = useState('ALL');
    const [unresolvedOnly, setUnresolvedOnly] = useState(true);
    const [offset, setOffset] = useState(0);
    const [openId, setOpenId] = useState('');
    const [action, setAction] = useState<Action | null>(null);

    const filters: CheckFilters = {
        connectionId: connection.id,
        unresolvedOnly,
        ...(mapping ? { mappingId: String(mapping.id) } : {}),
        ...(asOf ? { asOf } : {}),
        ...(status !== 'ALL' ? { status } : {}),
    };
    const query = useGetChecks(filters, offset);
    const checks = listOf(query.data);
    const run = useRunCustomerCheck();

    // Any filter change starts again from the first page.
    const filter =
        <T,>(set: (value: T) => void) =>
        (value: T) => {
            set(value);
            setOffset(0);
        };

    const recheck = (check: Row) =>
        run.mutate(
            { connectionId: connection.id, mappingId: pickText(check, 'mappingId'), asOf: asOfOf(check) },
            {
                onSuccess: (result) =>
                    toast.info(`Recheck result: ${pickText(result, 'status').replace(/_/g, ' ') || 'completed'}`),
                onError: (error) => toast.error(getAccountingError(error)),
            },
        );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Discrepancy History</CardTitle>
                <CardDescription>
                    Review differences, correct the actual transaction, recheck the same date, then resolve.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <MappingSelect
                        connectionId={connection.id}
                        value={mapping}
                        onChange={filter(setMapping)}
                        allowAll
                    />
                    <div className="space-y-1">
                        <Label htmlFor="history-as-of">As of</Label>
                        <Input
                            id="history-as-of"
                            type="date"
                            value={asOf}
                            onChange={(e) => filter(setAsOf)(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <Label>Status</Label>
                        <Select value={status} onValueChange={filter(setStatus)}>
                            <SelectTrigger className="w-52">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All statuses</SelectItem>
                                {CHECK_STATUSES.map((value) => (
                                    <SelectItem key={value} value={value}>
                                        {value.replace(/_/g, ' ')}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <Label className="pb-2">
                        <Checkbox
                            checked={unresolvedOnly}
                            onCheckedChange={(checked) => filter(setUnresolvedOnly)(checked === true)}
                        />
                        Unresolved only
                    </Label>
                </div>

                {query.isLoading && <Loader />}
                {query.error && <LoadError message={getAccountingError(query.error)} onRetry={() => query.refetch()} />}

                {query.data !== undefined && !query.error && (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Checked</TableHead>
                                    <TableHead>As of</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Differences / Note</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {checks.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-muted-foreground text-center">
                                            No checks found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {checks.map((check) => {
                                    const id = String(check.id);
                                    const differences = differingFields(pick(pick(check, 'snapshot'), 'differences'));
                                    const failed = check.status !== 'MATCHED';
                                    return (
                                        <Fragment key={id}>
                                            <TableRow>
                                                <TableCell>
                                                    {formatDateTime(pickText(check, 'createdAt') || null)}
                                                </TableCell>
                                                <TableCell>{asOfOf(check) || '—'}</TableCell>
                                                <TableCell>
                                                    <StatusBadge status={pickText(check, 'status')} />
                                                    {isResolved(check) && (
                                                        <span className="ml-2 text-xs">Resolved</span>
                                                    )}
                                                </TableCell>
                                                <TableCell className="max-w-sm whitespace-normal">
                                                    {differences.join(', ')}
                                                    <div className="text-muted-foreground text-xs">
                                                        {pickText(
                                                            check,
                                                            'note',
                                                            'reviewNote',
                                                            'message',
                                                            'errorMessage',
                                                        )}
                                                    </div>
                                                </TableCell>
                                                <TableCell className="space-x-2 text-right">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => setOpenId(openId === id ? '' : id)}
                                                    >
                                                        {openId === id ? 'Hide' : 'Balances'}
                                                    </Button>
                                                    {failed && !isResolved(check) && (
                                                        <>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                onClick={() => setAction({ check, resolve: false })}
                                                            >
                                                                Review
                                                            </Button>
                                                            <Button
                                                                variant="outline"
                                                                size="sm"
                                                                disabled={run.isPending}
                                                                onClick={() => recheck(check)}
                                                            >
                                                                Recheck
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                onClick={() => setAction({ check, resolve: true })}
                                                            >
                                                                Resolve
                                                            </Button>
                                                        </>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                            {openId === id && (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="bg-gray-50">
                                                        <BalanceComparison check={check} />
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </Fragment>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <Pager
                    canPrevious={offset > 0}
                    canNext={checks.length === CHECK_PAGE_SIZE}
                    onPrevious={() => setOffset(offset - CHECK_PAGE_SIZE)}
                    onNext={() => setOffset(offset + CHECK_PAGE_SIZE)}
                />

                {action && (
                    <ReviewDialog connectionId={connection.id} action={action} onClose={() => setAction(null)} />
                )}
            </CardContent>
        </Card>
    );
}
