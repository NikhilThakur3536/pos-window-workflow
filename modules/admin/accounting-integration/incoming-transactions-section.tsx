import { useState } from 'react';
import { History } from 'lucide-react';
import { AccountingReference, getAccountingError, useGetAccountingReferences } from '@/api-queries/accounting-integration';
import Loader from '@/components/loader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { LoadError, formatDateTime } from './shared';

const PAGE_SIZE = 20;

function normalizeRefs(data: unknown): { rows: AccountingReference[]; count: number } {
    if (Array.isArray(data)) return { rows: data as AccountingReference[], count: data.length };
    const d = (data ?? {}) as { rows?: AccountingReference[]; references?: AccountingReference[]; count?: number };
    const rows = d.rows ?? d.references ?? [];
    return { rows, count: d.count ?? rows.length };
}

function formatAmount(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(num)) return num.toFixed(2);
    return String(value);
}

export default function IncomingTransactionsSection() {
    const [offset, setOffset] = useState(0);
    const { data, isLoading, error, refetch } = useGetAccountingReferences(PAGE_SIZE, offset);
    const { rows, count } = normalizeRefs(data);
    const canPrev = offset > 0;
    const canNext = offset + PAGE_SIZE < count;

    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <History className="h-4 w-4" /> Incoming Transactions
                </CardTitle>
                <CardDescription>
                    Transactions received from Accounting. Verify posting status after sharing the return key.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {isLoading && <Loader />}
                {error && <LoadError message={getAccountingError(error)} onRetry={() => refetch()} />}

                {!isLoading && !error && (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Document No.</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Amount</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Posting Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={5} className="text-muted-foreground text-center">
                                            No incoming transactions found.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {rows.map((r, idx) => {
                                    const doc = r.documentNumber ?? r.referenceNumber ?? r.documentNo ?? '—';
                                    const type = r.type ?? r.transactionType ?? '—';
                                    const amount = r.amount ?? r.totalAmount;
                                    const date = r.date ?? r.transactionDate ?? r.createdAt;
                                    const status = String(r.postingStatus ?? r.status ?? '');
                                    return (
                                        <TableRow key={String(r.id ?? `${doc}-${idx}`)}>
                                            <TableCell className="font-mono text-xs">{String(doc)}</TableCell>
                                            <TableCell>{String(type)}</TableCell>
                                            <TableCell>{formatAmount(amount)}</TableCell>
                                            <TableCell>{formatDateTime(typeof date === 'string' ? date : null)}</TableCell>
                                            <TableCell>
                                                {status ? <Badge variant="secondary">{status}</Badge> : '—'}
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
            </CardContent>
        </Card>
    );
}
