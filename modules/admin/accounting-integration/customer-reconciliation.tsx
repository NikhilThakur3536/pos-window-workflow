import { useState } from 'react';
import { toast } from 'sonner';
import { getAccountingError } from '@/api-queries/accounting-integration';
import {
    Row,
    isObject,
    pick,
    pickText,
    useRunCustomerCheck,
} from '@/api-queries/accounting-integration/reconciliation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { MappingSelect, STATUS_HELP, SelectedConnection, StatusBadge, todayUtc } from './reconciliation-shared';

const BALANCE_FIELDS = [
    ['openingNet', 'Opening balance'],
    ['outstanding', 'Outstanding invoices'],
    ['availableCredit', 'Available credit'],
    ['adjustments', 'Adjustments'],
    ['netDebt', 'Net debt'],
    ['current', 'Current'],
    ['days30', '1–30 days'],
    ['days60', '31–60 days'],
    ['days90', '61–90 days'],
    ['days120', '91–120 days'],
    ['days150', '121–150 days'],
    ['days180', '151+ days'],
] as const;

export const differingFields = (differences: unknown): string[] => {
    if (Array.isArray(differences)) {
        return differences.map((d) => (typeof d === 'string' ? d : pickText(d, 'field', 'key', 'name')));
    }
    return isObject(differences) ? Object.keys(differences) : [];
};

export function BalanceComparison({ check }: { check: unknown }) {
    const snapshot = pick(check, 'snapshot') ?? pick(pick(check, 'check'), 'snapshot');
    const local = pick(snapshot, 'local');
    const remote = pick(snapshot, 'remote');
    if (!local && !remote) return <p className="text-muted-foreground text-sm">No balances were returned.</p>;

    const differences = differingFields(pick(snapshot, 'differences'));
    const amount = (side: unknown, key: string) => pickText(pick(side, 'balances') ?? side, key) || '—';

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Particulars</TableHead>
                        <TableHead className="text-right">POS</TableHead>
                        <TableHead className="text-right">Accounting</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {BALANCE_FIELDS.map(([key, label]) => (
                        <TableRow
                            key={key}
                            data-different={differences.includes(key) || undefined}
                            className={differences.includes(key) ? 'bg-red-50 font-medium text-red-800' : ''}
                        >
                            <TableCell>{label}</TableCell>
                            <TableCell className="text-right">{amount(local, key)}</TableCell>
                            <TableCell className="text-right">{amount(remote, key)}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}

export default function CustomerReconciliation({ connection }: { connection: SelectedConnection }) {
    const [mapping, setMapping] = useState<Row | null>(null);
    const [asOf, setAsOf] = useState(todayUtc());
    const run = useRunCustomerCheck();

    const handleRun = () => {
        if (!mapping || !asOf) return toast.error('Choose a customer and a date.');
        run.mutate(
            { connectionId: connection.id, mappingId: String(mapping.id), asOf },
            { onError: (error) => toast.error(getAccountingError(error)) },
        );
    };

    const result = run.data;
    const status = pickText(result, 'status') || pickText(pick(result, 'check'), 'status');
    const problem = pickText(result, 'message', 'error', 'errorMessage');

    return (
        <Card>
            <CardHeader>
                <CardTitle>Customer Reconciliation</CardTitle>
                <CardDescription>
                    Compare a customer’s balance and ageing in POS and Accounting. Nothing is changed by this check.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <MappingSelect
                        connectionId={connection.id}
                        value={mapping}
                        disabled={run.isPending}
                        onChange={(next) => {
                            setMapping(next);
                            run.reset();
                        }}
                    />
                    <div className="space-y-1">
                        <Label htmlFor="as-of">As of</Label>
                        <Input
                            id="as-of"
                            type="date"
                            value={asOf}
                            disabled={run.isPending}
                            onChange={(e) => {
                                setAsOf(e.target.value);
                                run.reset();
                            }}
                        />
                    </div>
                    <Button onClick={handleRun} disabled={!mapping || !asOf || run.isPending}>
                        {run.isPending ? 'Comparing…' : 'Run Reconciliation'}
                    </Button>
                </div>

                {result !== undefined && (
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                            <StatusBadge status={status} />
                            <span>{STATUS_HELP[status]}</span>
                            {problem && <span className="text-red-700">{problem}</span>}
                        </div>
                        <BalanceComparison check={result} />
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
