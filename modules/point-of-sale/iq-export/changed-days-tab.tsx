import { useState } from 'react';
import { toast } from 'sonner';
import ConfirmDialog from '@/components/confirm-dialog';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    getIqExportErrorMessage,
    getIqExportErrors,
    useGetIqExportChanges,
    useSendIqExport,
    type IqExportProblem,
} from '@/api-queries/iq-export';
import { IqExportErrorList, IqExportStatusBadge } from './components';

const display = (value?: string | null) => value || '—';

const ChangedDaysTab = () => {
    const [resendDate, setResendDate] = useState<string | null>(null);
    const [errors, setErrors] = useState<IqExportProblem[]>([]);
    const changesQuery = useGetIqExportChanges();
    const sendMutation = useSendIqExport();
    const changes = changesQuery.data?.data ?? [];

    const confirmResend = () => {
        if (!resendDate || sendMutation.isPending) return;
        const date = resendDate;
        setErrors([]);
        sendMutation.mutate(date, {
            onSuccess: (response) => {
                toast.success('Sent', { description: response.message || 'IQ export sent to the export folder' });
                setResendDate(null);
            },
            onError: (error) => {
                const message = getIqExportErrorMessage(error, 'Failed to re-send IQ export');
                setErrors(getIqExportErrors(error));
                toast.error(message);
            },
        });
    };

    if (changesQuery.isError) {
        return (
            <div className="p-4 text-sm text-red-700">
                {getIqExportErrorMessage(changesQuery.error, 'Failed to load changed IQ export days')}
            </div>
        );
    }

    return (
        <div className="space-y-3 p-4">
            <div className="text-muted-foreground text-xs">
                {changesQuery.isFetching ? 'Loading changed days…' : `${changes.length} changed day(s)`}
            </div>

            <div className="rounded-md border">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Invoices</TableHead>
                            <TableHead className="text-right">Rows</TableHead>
                            <TableHead className="text-right">Problems</TableHead>
                            <TableHead>Message</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {changes.map((change, index) => (
                            <TableRow key={`${change.businessDate ?? 'changed'}-${index}`}>
                                <TableCell>{display(change.businessDate)}</TableCell>
                                <TableCell>
                                    <IqExportStatusBadge status={change.status} />
                                </TableCell>
                                <TableCell className="text-right">{change.invoiceCount ?? '—'}</TableCell>
                                <TableCell className="text-right">{change.rowCount ?? '—'}</TableCell>
                                <TableCell className="text-right">{change.errorCount ?? 0}</TableCell>
                                <TableCell className="max-w-[320px] truncate" title={change.message ?? undefined}>
                                    {display(change.message)}
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        onClick={() => {
                                            setErrors([]);
                                            setResendDate(change.businessDate ?? null);
                                        }}
                                        disabled={!change.businessDate || sendMutation.isPending}
                                    >
                                        Re-send
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {!changes.length && !changesQuery.isFetching && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-muted-foreground py-6 text-center">
                                    No sent days have changed since export.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            <IqExportErrorList errors={errors} />

            {resendDate && (
                <ConfirmDialog
                    open={!!resendDate}
                    setOpen={(open) => !open && setResendDate(null)}
                    title={`Re-send ${resendDate}?`}
                    description="IQ will receive this whole day again. Continue?"
                    confirmBtnTitle="Re-send"
                    onConfirm={confirmResend}
                />
            )}
        </div>
    );
};

export default ChangedDaysTab;
