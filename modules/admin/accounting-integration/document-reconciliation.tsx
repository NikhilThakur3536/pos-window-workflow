import { Fragment, useState } from 'react';
import { toast } from 'sonner';
import { getAccountingError } from '@/api-queries/accounting-integration';
import {
    DOCUMENT_PAGE_SIZE,
    DOCUMENT_TYPES,
    DocumentFilters,
    Row,
    isObject,
    listOf,
    pick,
    pickText,
    useGetDocumentReconciliation,
} from '@/api-queries/accounting-integration/reconciliation';
import Loader from '@/components/loader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Pager, SelectedConnection, StatusBadge, todayUtc } from './reconciliation-shared';
import { LoadError } from './shared';

const words = (key: string) => key.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/_/g, ' ');

// Renders whatever difference structure the backend returns as readable "label: value" lines.
const describe = (value: unknown, label = ''): string[] => {
    if (value === undefined || value === null || value === '') return [];
    if (Array.isArray(value)) return value.flatMap((item) => describe(item, label));
    if (isObject(value)) {
        return Object.entries(value).flatMap(([key, item]) =>
            describe(item, label ? `${label} ${words(key)}` : words(key)),
        );
    }
    return [label ? `${label}: ${String(value)}` : String(value)];
};

const statusOf = (value: unknown) => (typeof value === 'string' ? value : pickText(value, 'status'));

function DocumentRow({ row }: { row: Row }) {
    const [open, setOpen] = useState(false);
    const financial = pick(row, 'financial');
    const comparison = pick(row, 'comparison');
    const differences = [
        ...describe(pick(row, 'differences')),
        ...describe(pick(comparison, 'differences')),
        ...describe(
            isObject(financial)
                ? Object.fromEntries(Object.entries(financial).filter(([key]) => key !== 'status'))
                : undefined,
        ),
    ];

    return (
        <Fragment>
            <TableRow>
                <TableCell>
                    <div className="font-medium">
                        {pickText(row, 'documentNumber', 'sourceDocumentNumber', 'sourceDocumentId') || '—'}
                    </div>
                    <div className="text-muted-foreground text-xs">{words(pickText(row, 'documentType'))}</div>
                </TableCell>
                <TableCell>{pickText(row, 'documentDate', 'date', 'createdAt').slice(0, 10) || '—'}</TableCell>
                <TableCell className="text-right">{pickText(row, 'amount', 'totalAmount') || '—'}</TableCell>
                <TableCell className="text-right">{pickText(row, 'taxAmount', 'tax') || '—'}</TableCell>
                <TableCell>{words(pickText(row, 'deliveryStatus', 'jobStatus')) || '—'}</TableCell>
                <TableCell>
                    <StatusBadge status={statusOf(comparison) || pickText(row, 'comparisonStatus', 'status')} />
                </TableCell>
                <TableCell>
                    <StatusBadge status={statusOf(financial) || pickText(row, 'financialStatus')} />
                </TableCell>
                <TableCell>
                    <Button variant="ghost" size="sm" onClick={() => setOpen(!open)}>
                        {open ? 'Hide' : 'Details'}
                    </Button>
                </TableCell>
            </TableRow>
            {open && (
                <TableRow>
                    <TableCell colSpan={8} className="bg-gray-50 whitespace-normal">
                        <div className="text-sm font-medium">Differences</div>
                        {differences.length ? (
                            <ul className="list-disc pl-5 text-sm">
                                {differences.map((line, index) => (
                                    <li key={index}>{line}</li>
                                ))}
                            </ul>
                        ) : (
                            <p className="text-muted-foreground text-sm">No differences reported.</p>
                        )}
                    </TableCell>
                </TableRow>
            )}
        </Fragment>
    );
}

export default function DocumentReconciliation({ connection }: { connection: SelectedConnection }) {
    const [dateFrom, setDateFrom] = useState(connection.cutoverDate?.slice(0, 10) || todayUtc());
    const [dateTo, setDateTo] = useState(todayUtc());
    const [documentType, setDocumentType] = useState('ALL');
    const [sourceDocumentId, setSourceDocumentId] = useState('');
    const [filters, setFilters] = useState<DocumentFilters | null>(null);
    // Offsets of the pages visited so far; the last one is the current page.
    const [offsets, setOffsets] = useState([0]);
    const offset = offsets[offsets.length - 1];

    const query = useGetDocumentReconciliation(filters, offset);
    const rows = listOf(query.data);
    const nextOffset =
        isObject(query.data) && 'nextOffset' in query.data
            ? (query.data.nextOffset as number | null)
            : rows.length === DOCUMENT_PAGE_SIZE
              ? offset + DOCUMENT_PAGE_SIZE
              : null;

    const run = () => {
        if (!dateFrom || !dateTo || dateFrom > dateTo) {
            toast.error('Choose a valid date range.');
            return;
        }
        const next: DocumentFilters = {
            connectionId: connection.id,
            billingCompanyId: connection.billingCompanyId,
            dateFrom,
            dateTo,
            ...(documentType !== 'ALL' ? { documentType } : {}),
            ...(sourceDocumentId.trim() ? { sourceDocumentId: sourceDocumentId.trim() } : {}),
        };
        setOffsets([0]);
        // Running the same search again must still reload it.
        if (JSON.stringify(next) === JSON.stringify(filters) && offset === 0) query.refetch();
        else setFilters(next);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Document Reconciliation</CardTitle>
                <CardDescription>
                    Compare POS documents with their Accounting postings. Dates are export job creation dates (UTC).
                    Nothing is changed by this check.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex flex-wrap items-end gap-3">
                    <div className="space-y-1">
                        <Label htmlFor="doc-from">From</Label>
                        <Input
                            id="doc-from"
                            type="date"
                            value={dateFrom}
                            onChange={(e) => setDateFrom(e.target.value)}
                        />
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="doc-to">To</Label>
                        <Input id="doc-to" type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                    </div>
                    <div className="space-y-1">
                        <Label>Document Type</Label>
                        <Select value={documentType} onValueChange={setDocumentType}>
                            <SelectTrigger className="w-52">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="ALL">All types</SelectItem>
                                {DOCUMENT_TYPES.map((type) => (
                                    <SelectItem key={type} value={type}>
                                        {words(type)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1">
                        <Label htmlFor="doc-id">Source Document ID (optional)</Label>
                        <Input
                            id="doc-id"
                            className="w-72"
                            value={sourceDocumentId}
                            onChange={(e) => setSourceDocumentId(e.target.value)}
                        />
                    </div>
                    <Button onClick={run} disabled={query.isFetching}>
                        {query.isFetching ? 'Checking…' : 'Reconcile'}
                    </Button>
                </div>

                {query.isLoading && <Loader />}
                {query.error && <LoadError message={getAccountingError(query.error)} onRetry={() => query.refetch()} />}

                {query.data !== undefined && !query.error && (
                    <div className="rounded-md border">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Document</TableHead>
                                    <TableHead>Date</TableHead>
                                    <TableHead className="text-right">Amount</TableHead>
                                    <TableHead className="text-right">Tax</TableHead>
                                    <TableHead>Delivery</TableHead>
                                    <TableHead>Comparison</TableHead>
                                    <TableHead>Financial</TableHead>
                                    <TableHead />
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.length === 0 && (
                                    <TableRow>
                                        <TableCell colSpan={8} className="text-muted-foreground text-center">
                                            No documents found for these filters.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {rows.map((row, index) => (
                                    <DocumentRow
                                        key={`${offset}-${pickText(row, 'id', 'sourceDocumentId') || index}`}
                                        row={row}
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}

                <Pager
                    page={offsets.length}
                    canPrevious={offsets.length > 1}
                    canNext={typeof nextOffset === 'number' && !query.isFetching}
                    onPrevious={() => setOffsets(offsets.slice(0, -1))}
                    onNext={() => setOffsets([...offsets, nextOffset as number])}
                />
            </CardContent>
        </Card>
    );
}
