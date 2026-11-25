import { useEffect, useRef, useState } from 'react';
import { format, isValid, parseISO, startOfDay, subDays } from 'date-fns';
import { CalendarDays, Download, Eye, FileText, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    getIqExportErrorMessage,
    getIqExportErrors,
    useDownloadIqExport,
    useIqExportPreview,
    useSendIqExport,
    type IqExportPreviewData,
    type IqExportProblem,
} from '@/api-queries/iq-export';
import { IqExportErrorList } from './components';

const yesterday = () => startOfDay(subDays(new Date(), 1));
const toDateString = (date: Date) => format(date, 'yyyy-MM-dd');

const ExportTab = () => {
    const maxDate = toDateString(yesterday());
    const [date, setDate] = useState(maxDate);
    const [preview, setPreview] = useState<IqExportPreviewData | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [errors, setErrors] = useState<IqExportProblem[]>([]);
    const previewRequestDate = useRef<string | null>(null);
    const hasInitialPreview = useRef(false);

    const previewMutation = useIqExportPreview();
    const downloadMutation = useDownloadIqExport();
    const sendMutation = useSendIqExport();
    const isBusy = previewMutation.isPending || downloadMutation.isPending || sendMutation.isPending;

    const parsedDate = parseISO(date || 'invalid');
    const selectedDate = isValid(parsedDate) ? parsedDate : undefined;
    const dateIsValid = !!selectedDate && startOfDay(selectedDate) <= yesterday();

    const previewErrors = preview?.errors ?? [];
    const hasProblems = previewErrors.length > 0 || (preview?.errorCount ?? 0) > 0;
    const visibleErrors = errors.length ? errors : previewErrors;

    const showError = (error: unknown, fallback: string) => {
        const text = getIqExportErrorMessage(error, fallback);
        setMessage(text);
        setErrors(getIqExportErrors(error));
        toast.error(text);
    };

    const runPreview = (dateValue: string) => {
        const parsed = parseISO(dateValue || 'invalid');
        if (!isValid(parsed) || startOfDay(parsed) > yesterday()) return;

        // Ignore a slower response for a date the user has already changed away from.
        previewRequestDate.current = dateValue;
        setMessage(null);
        setErrors([]);
        previewMutation.mutate(dateValue, {
            onSuccess: (response) => {
                if (previewRequestDate.current !== dateValue) return;
                setPreview(response.data ?? null);
                setMessage(response.message ?? null);
                setErrors(response.data?.errors ?? []);
            },
            onError: (error) => {
                if (previewRequestDate.current !== dateValue) return;
                setPreview(null);
                showError(error, 'Failed to preview IQ export');
            },
        });
    };

    // Show yesterday's data as soon as the tab opens, without requiring a second click.
    useEffect(() => {
        if (hasInitialPreview.current) return;
        hasInitialPreview.current = true;
        runPreview(date);
    }, [date, runPreview]);

    // Selecting a business day applies the filter immediately; Preview remains available
    // to refresh the same day after the underlying sales data changes.
    const changeDate = (nextDate: string) => {
        setDate(nextDate);
        setPreview(null);
        setMessage(null);
        setErrors([]);
        runPreview(nextDate);
    };

    const onPreview = () => runPreview(date);

    const onDownload = () => {
        setMessage(null);
        setErrors([]);
        downloadMutation.mutate(date, {
            onSuccess: (fileName) => toast.success(`Saved ${fileName}`),
            onError: (error) => showError(error, 'Failed to download IQ export'),
        });
    };

    const onSend = () => {
        setMessage(null);
        setErrors([]);
        sendMutation.mutate(date, {
            onSuccess: (response) =>
                toast.success('Sent', { description: response.message || 'IQ export sent to the export folder' }),
            onError: (error) => showError(error, 'Failed to send IQ export'),
        });
    };

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-4 p-4">
            <section className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-gray-900">Export business day</h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        Preview the OTImport.txt rows, download a copy, or send the finished day to the export folder.
                    </p>
                </div>
                <div className="flex items-center gap-2 rounded-md border bg-white px-2.5 py-1.5 text-[11px] text-gray-600 shadow-sm">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Only finished business days can be exported
                </div>
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b px-4 py-3 lg:flex-row lg:items-end lg:justify-between">
                    <div className="w-full max-w-sm space-y-1.5">
                        <label htmlFor="iq-business-date" className="text-xs font-medium text-gray-700">
                            Business date
                        </label>
                        <div className="relative">
                            <CalendarDays className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                            <Input
                                id="iq-business-date"
                                type="date"
                                value={date}
                                max={maxDate}
                                onChange={(event) => changeDate(event.target.value)}
                                className="h-9 pr-3 pl-9 text-sm [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60"
                            />
                        </div>
                        <p className="text-muted-foreground text-[11px]">
                            {dateIsValid && selectedDate
                                ? `${format(selectedDate, 'EEEE, d MMM yyyy')} · yesterday or earlier · preview applied automatically`
                                : 'Choose yesterday or an earlier date'}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => changeDate(maxDate)}
                            disabled={date === maxDate || isBusy}
                        >
                            Yesterday
                        </Button>
                        <Button type="button" size="sm" onClick={onPreview} disabled={!dateIsValid || isBusy}>
                            <Eye className="mr-2 size-4" />
                            Preview
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onDownload}
                            disabled={!dateIsValid || hasProblems || isBusy}
                        >
                            <Download className="mr-2 size-4" />
                            Download
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onSend}
                            disabled={!dateIsValid || hasProblems || isBusy}
                        >
                            <Send className="mr-2 size-4" />
                            Send to folder
                        </Button>
                    </div>
                </div>

                <div className="space-y-3 px-4 py-3">
                    {message && <p className="text-sm text-gray-700">{message}</p>}
                    {visibleErrors.length > 0 && <IqExportErrorList errors={visibleErrors} />}
                    {hasProblems && !previewErrors.length && (
                        <p className="text-xs text-red-700">
                            {preview?.errorCount} problem(s) found. Review the source data before exporting.
                        </p>
                    )}

                    <div className="grid gap-3 sm:grid-cols-3">
                        <SummaryCard label="Invoices" value={preview?.invoiceCount} />
                        <SummaryCard label="Rows" value={preview?.rowCount} />
                        <SummaryCard
                            label="Problems"
                            value={preview?.errorCount}
                            alert={(preview?.errorCount ?? 0) > 0}
                        />
                    </div>
                </div>
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900">Preview rows</h3>
                        <p className="text-muted-foreground text-[11px]">
                            Output generated from the selected business day
                        </p>
                    </div>
                    <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                        {preview?.rows?.length ?? 0} row(s)
                    </span>
                </div>

                <div className="max-h-[calc(100vh-360px)] min-h-[240px] overflow-auto">
                    <Table>
                        <TableHeader className="sticky top-0 z-10 bg-gray-50">
                            <TableRow>
                                <TableHead>CODE</TableHead>
                                <TableHead>QTY</TableHead>
                                <TableHead>ACCOUNT</TableHead>
                                <TableHead>DATE</TableHead>
                                <TableHead>DOCUMENTREFERENCE</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(preview?.rows ?? []).map((row, index) => (
                                <TableRow key={`${row.documentReference ?? 'row'}-${index}`}>
                                    <TableCell className="font-medium">{row.code || '—'}</TableCell>
                                    <TableCell>{row.qty ?? '—'}</TableCell>
                                    <TableCell>{row.account || '—'}</TableCell>
                                    <TableCell>{row.date || '—'}</TableCell>
                                    <TableCell className="text-muted-foreground">
                                        {row.documentReference || '—'}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {!preview?.rows?.length && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-muted-foreground py-12 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            <FileText className="text-muted-foreground size-6" />
                                            <span>No preview rows yet.</span>
                                            <span className="text-[11px]">
                                                Choose a business day and select Preview.
                                            </span>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </section>
        </div>
    );
};

const SummaryCard = ({ label, value, alert = false }: { label: string; value?: number; alert?: boolean }) => (
    <div className="rounded-md border bg-gray-50/70 px-3 py-2.5">
        <div className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">{label}</div>
        <div className={`mt-0.5 text-xl font-semibold ${alert ? 'text-red-700' : 'text-gray-900'}`}>{value ?? '—'}</div>
    </div>
);

export default ExportTab;
