import { useEffect, useRef, useState } from 'react';
import { differenceInCalendarDays, format, isValid, parseISO, startOfDay, subDays } from 'date-fns';
import { CalendarDays, Download, Eye, FileText, Send } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    getIqExportErrorMessage,
    getIqExportErrors,
    useDownloadIqExport,
    useGetIqExportSettings,
    useIqExportPreview,
    useSendIqExport,
    type IqExportPreviewData,
    type IqExportProblem,
} from '@/api-queries/iq-export';
import { IqExportErrorList } from './components';

const MAX_RANGE_DAYS = 31;

interface DateRange {
    dateFrom: string;
    dateTo: string;
}

const yesterday = () => startOfDay(subDays(new Date(), 1));
const toDateString = (date: Date) => format(date, 'yyyy-MM-dd');
const parseBusinessDate = (value: string) => {
    const parsed = parseISO(value || 'invalid');
    return isValid(parsed) ? startOfDay(parsed) : undefined;
};
const initialRange = (): DateRange => {
    const lastFinishedDay = toDateString(yesterday());
    return { dateFrom: lastFinishedDay, dateTo: lastFinishedDay };
};

/** Keeps From <= To and never lets the selected window exceed 31 days. */
const normalizeRange = (input: DateRange): DateRange => {
    const from = parseBusinessDate(input.dateFrom);
    const to = parseBusinessDate(input.dateTo);
    if (!from || !to) return input;

    let dateFrom = input.dateFrom;
    let dateTo = input.dateTo;
    if (from > to) dateTo = dateFrom;

    const fromDate = parseBusinessDate(dateFrom)!;
    const toDate = parseBusinessDate(dateTo)!;
    if (differenceInCalendarDays(toDate, fromDate) + 1 > MAX_RANGE_DAYS) {
        dateFrom = toDateString(subDays(toDate, MAX_RANGE_DAYS - 1));
    }
    return { dateFrom, dateTo };
};

const rangeDays = (range: DateRange) => {
    const from = parseBusinessDate(range.dateFrom);
    const to = parseBusinessDate(range.dateTo);
    return from && to ? differenceInCalendarDays(to, from) + 1 : 0;
};

const isValidRange = (range: DateRange) => {
    const from = parseBusinessDate(range.dateFrom);
    const to = parseBusinessDate(range.dateTo);
    if (!from || !to) return false;
    const lastFinishedDay = yesterday();
    return from <= lastFinishedDay && to <= lastFinishedDay && from <= to && rangeDays(range) <= MAX_RANGE_DAYS;
};

const rangeValidationMessage = (range: DateRange): string | null => {
    const from = parseBusinessDate(range.dateFrom);
    const to = parseBusinessDate(range.dateTo);
    if (!from || !to) return 'Choose valid From and To dates';
    if (from > to) return 'From date must be on or before To date';
    if (from > yesterday() || to > yesterday()) return 'Both dates must be yesterday or earlier';
    if (rangeDays(range) > MAX_RANGE_DAYS) return `Date range cannot exceed ${MAX_RANGE_DAYS} days`;
    return null;
};

const rangeKey = (range: DateRange) => `${range.dateFrom}|${range.dateTo}`;

const ExportTab = () => {
    const maxDate = toDateString(yesterday());
    const [range, setRange] = useState<DateRange>(initialRange);
    const [preview, setPreview] = useState<IqExportPreviewData | null>(null);
    const [message, setMessage] = useState<string | null>(null);
    const [errors, setErrors] = useState<IqExportProblem[]>([]);
    const previewRequestRange = useRef<string | null>(null);
    const hasInitialPreview = useRef(false);

    const previewMutation = useIqExportPreview();
    const downloadMutation = useDownloadIqExport();
    const sendMutation = useSendIqExport();
    const settingsQuery = useGetIqExportSettings();
    const isBusy = previewMutation.isPending || downloadMutation.isPending || sendMutation.isPending;

    const selectedRangeIsValid = isValidRange(range);
    const validationMessage = rangeValidationMessage(range);
    const folderOnThisServer = settingsQuery.data?.data?.folderOnThisServer;
    const canSendToFolder = folderOnThisServer !== false;

    const previewErrors = preview?.errors ?? [];
    const hasProblems = previewErrors.length > 0 || (preview?.errorCount ?? 0) > 0;
    const visibleErrors = errors.length ? errors : previewErrors;

    const showError = (error: unknown, fallback: string) => {
        const text = getIqExportErrorMessage(error, fallback);
        setMessage(text);
        setErrors(getIqExportErrors(error));
        toast.error(text);
    };

    const runPreview = (nextRange: DateRange) => {
        if (!isValidRange(nextRange)) return;

        // Ignore a slower response for a range the user has already changed away from.
        const key = rangeKey(nextRange);
        previewRequestRange.current = key;
        setMessage(null);
        setErrors([]);
        previewMutation.mutate(nextRange, {
            onSuccess: (response) => {
                if (previewRequestRange.current !== key) return;
                setPreview(response.data ?? null);
                setMessage(response.message ?? null);
                setErrors(response.data?.errors ?? []);
            },
            onError: (error) => {
                if (previewRequestRange.current !== key) return;
                setPreview(null);
                showError(error, 'Failed to preview IQ export');
            },
        });
    };

    // Show the last finished day as soon as the tab opens, without requiring a second click.
    useEffect(() => {
        if (hasInitialPreview.current) return;
        hasInitialPreview.current = true;
        runPreview(range);
    }, [range, runPreview]);

    // Changing either date applies the filter immediately; Preview refreshes the same range.
    const applyRange = (nextRange: DateRange) => {
        const normalized = normalizeRange(nextRange);
        setRange(normalized);
        setPreview(null);
        setMessage(null);
        setErrors([]);
        runPreview(normalized);
    };

    const onPreview = () => runPreview(range);

    const onDownload = () => {
        setMessage(null);
        setErrors([]);
        downloadMutation.mutate(range, {
            onSuccess: (fileName) => toast.success(`Saved ${fileName}`),
            onError: (error) => showError(error, 'Failed to download IQ export'),
        });
    };

    const onSend = () => {
        setMessage(null);
        setErrors([]);
        sendMutation.mutate(range, {
            onSuccess: (response) => {
                const paths = [response.data?.filePath, response.data?.outletsFilePath]
                    .filter(Boolean)
                    .join(' · ');
                toast.success('Sent', {
                    description: paths || response.message || 'IQ export sent to the export folder',
                });
            },
            onError: (error) => showError(error, 'Failed to send IQ export'),
        });
    };

    const fromDate = parseBusinessDate(range.dateFrom);
    const toDate = parseBusinessDate(range.dateTo);
    const previewRangeLabel = `${preview?.dateFrom || range.dateFrom || '—'} → ${
        preview?.dateTo || range.dateTo || '—'
    }`;

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-4 p-4">
            <section className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-gray-900">Export business days</h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        Preview the OTImport rows, download a copy, or send the finished days to the export folder.
                    </p>
                </div>
                <div className="flex items-center gap-2 rounded-md border bg-white px-2.5 py-1.5 text-[11px] text-gray-600 shadow-sm">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    Only finished business days can be exported
                </div>
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
                <div className="flex flex-col gap-4 border-b px-4 py-3 lg:flex-row lg:items-end lg:justify-between">
                    <div className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                            <label htmlFor="iq-date-from" className="text-xs font-medium text-gray-700">
                                From
                            </label>
                            <div className="relative">
                                <CalendarDays className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                <Input
                                    id="iq-date-from"
                                    type="date"
                                    value={range.dateFrom}
                                    max={maxDate}
                                    onChange={(event) => applyRange({ ...range, dateFrom: event.target.value })}
                                    className="h-9 pr-3 pl-9 text-sm [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60"
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="iq-date-to" className="text-xs font-medium text-gray-700">
                                To
                            </label>
                            <div className="relative">
                                <CalendarDays className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                                <Input
                                    id="iq-date-to"
                                    type="date"
                                    value={range.dateTo}
                                    max={maxDate}
                                    onChange={(event) => applyRange({ ...range, dateTo: event.target.value })}
                                    className="h-9 pr-3 pl-9 text-sm [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => applyRange({ dateFrom: maxDate, dateTo: maxDate })}
                            disabled={range.dateFrom === maxDate && range.dateTo === maxDate}
                        >
                            Yesterday
                        </Button>
                        <Button type="button" size="sm" onClick={onPreview} disabled={!selectedRangeIsValid || isBusy}>
                            <Eye className="mr-2 size-4" />
                            Preview
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onDownload}
                            disabled={!selectedRangeIsValid || hasProblems || isBusy}
                        >
                            <Download className="mr-2 size-4" />
                            Download
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={onSend}
                            disabled={!selectedRangeIsValid || hasProblems || !canSendToFolder || isBusy}
                            title={canSendToFolder ? undefined : 'Send from One Touch on the depot PC'}
                        >
                            <Send className="mr-2 size-4" />
                            Send to folder
                        </Button>
                    </div>
                </div>

                <div className="space-y-3 px-4 py-3">
                    <p className={validationMessage ? 'text-xs text-red-700' : 'text-muted-foreground text-[11px]'}>
                        {validationMessage
                            ? validationMessage
                            : fromDate && toDate
                              ? `${format(fromDate, 'd MMM yyyy')} → ${format(toDate, 'd MMM yyyy')} · ${rangeDays(
                                    range,
                                )} day(s) · yesterday or earlier · max ${MAX_RANGE_DAYS} days · preview applied automatically`
                              : 'Choose From and To dates that are yesterday or earlier'}
                    </p>
                    {folderOnThisServer === false && (
                        <p className="text-xs text-amber-700">Send from One Touch on the depot PC</p>
                    )}
                    {message && <p className="text-sm text-gray-700">{message}</p>}
                    {preview?.companyName && (
                        <p className="text-muted-foreground text-[11px]">
                            {preview.companyName} · {previewRangeLabel}
                        </p>
                    )}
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

                    {!!preview?.days?.length && (
                        <div className="overflow-hidden rounded-md border">
                            <div className="border-b bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-700">
                                Daily counts
                            </div>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>BUSINESS DATE</TableHead>
                                        <TableHead className="text-right">INVOICES</TableHead>
                                        <TableHead className="text-right">ROWS</TableHead>
                                        <TableHead className="text-right">PROBLEMS</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {preview.days.map((day, index) => (
                                        <TableRow key={`${day.businessDate ?? 'day'}-${index}`}>
                                            <TableCell className="font-medium">{day.businessDate || '—'}</TableCell>
                                            <TableCell className="text-right">{day.invoiceCount ?? '—'}</TableCell>
                                            <TableCell className="text-right">{day.rowCount ?? '—'}</TableCell>
                                            <TableCell className="text-right">{day.errorCount ?? 0}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </div>
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
                <div className="flex items-center justify-between border-b px-4 py-3">
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900">Preview rows</h3>
                        <p className="text-muted-foreground text-[11px]">Output generated from {previewRangeLabel}</p>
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
                                <TableHead>COMPANYNAME</TableHead>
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
                                    <TableCell>{row.companyName || '—'}</TableCell>
                                </TableRow>
                            ))}
                            {!preview?.rows?.length && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-muted-foreground py-12 text-center">
                                        <div className="flex flex-col items-center gap-2">
                                            <FileText className="text-muted-foreground size-6" />
                                            <span>No preview rows yet.</span>
                                            <span className="text-[11px]">
                                                Choose a finished date range and select Preview.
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
