import { useState } from 'react';
import moment from 'moment-timezone';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    getIqExportErrorMessage,
    normalizeIqExportProblems,
    useGetIqExportRuns,
    type IqExportRun,
} from '@/api-queries/iq-export';
import { IqExportErrorList, IqExportStatusBadge } from './components';
import { cn } from '@/lib/utils';

const display = (value?: string | null) => value || '—';
const displayTime = (value?: string | null) => (value ? moment(value).format('YYYY-MM-DD HH:mm') : '—');

const HistoryTab = () => {
    const [selectedRun, setSelectedRun] = useState<IqExportRun | null>(null);
    const runsQuery = useGetIqExportRuns(30);
    const runs = runsQuery.data?.data ?? [];

    if (runsQuery.isError) {
        return (
            <div className="p-4 text-sm text-red-700">
                {getIqExportErrorMessage(runsQuery.error, 'Failed to load IQ export history')}
            </div>
        );
    }

    const selectedProblems = selectedRun ? normalizeIqExportProblems(selectedRun.errors) : [];

    return (
        <div className="space-y-3 p-4">
            <div className="text-muted-foreground text-xs">
                {runsQuery.isFetching ? 'Loading history…' : `${runs.length} recent run(s)`}
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>How</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Invoices</TableHead>
                            <TableHead className="text-right">Rows</TableHead>
                            <TableHead className="text-right">Problems</TableHead>
                            <TableHead>File</TableHead>
                            <TableHead>Message</TableHead>
                            <TableHead>Time</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {runs.map((run, index) => {
                            const hasProblems =
                                normalizeIqExportProblems(run.errors).length > 0 || (run.errorCount ?? 0) > 0;
                            return (
                                <TableRow
                                    key={`${run.businessDate ?? 'run'}-${index}`}
                                    className={cn(hasProblems && 'cursor-pointer')}
                                    onClick={() => hasProblems && setSelectedRun(run)}
                                    title={hasProblems ? 'Click to view problems' : undefined}
                                >
                                    <TableCell>{display(run.businessDate)}</TableCell>
                                    <TableCell>{display(run.runTrigger)}</TableCell>
                                    <TableCell>
                                        <IqExportStatusBadge status={run.status} />
                                    </TableCell>
                                    <TableCell className="text-right">{run.invoiceCount ?? '—'}</TableCell>
                                    <TableCell className="text-right">{run.rowCount ?? '—'}</TableCell>
                                    <TableCell className="text-right">{run.errorCount ?? 0}</TableCell>
                                    <TableCell className="max-w-[240px] truncate" title={run.filePath ?? undefined}>
                                        {display(run.filePath)}
                                    </TableCell>
                                    <TableCell className="max-w-[240px] truncate" title={run.message ?? undefined}>
                                        {display(run.message)}
                                    </TableCell>
                                    <TableCell>{displayTime(run.createdAt)}</TableCell>
                                </TableRow>
                            );
                        })}
                        {!runs.length && !runsQuery.isFetching && (
                            <TableRow>
                                <TableCell colSpan={9} className="text-muted-foreground py-6 text-center">
                                    No IQ export runs recorded yet.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <Dialog open={!!selectedRun} onOpenChange={(open) => !open && setSelectedRun(null)}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Problems for {selectedRun?.businessDate || 'IQ export'}</DialogTitle>
                        <DialogDescription>
                            {selectedRun?.invoiceCount ?? 0} invoice(s), {selectedRun?.rowCount ?? 0} row(s),{' '}
                            {selectedRun?.errorCount ?? 0} problem(s).
                        </DialogDescription>
                    </DialogHeader>
                    {selectedProblems.length ? (
                        <IqExportErrorList errors={selectedProblems} />
                    ) : (
                        <p className="text-muted-foreground text-sm">No item-level detail was recorded for this run.</p>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default HistoryTab;
