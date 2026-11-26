import { toast } from 'sonner';
import { Download, FileText, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
    getIqExportErrorMessage,
    getIqExportErrors,
    useDownloadIqExportOutlets,
    useIqExportOutletsPreview,
} from '@/api-queries/iq-export';
import { IqExportErrorList } from './components';

const display = (value?: string | null) => value || '—';

const OutletsTab = () => {
    const previewQuery = useIqExportOutletsPreview();
    const downloadMutation = useDownloadIqExportOutlets();
    const preview = previewQuery.data?.data;
    const errors = previewQuery.isError
        ? getIqExportErrors(previewQuery.error)
        : (preview?.errors ?? []);
    const hasProblems = errors.length > 0 || (preview?.errorCount ?? 0) > 0;

    const onDownload = () => {
        downloadMutation.mutate(undefined, {
            onSuccess: (fileName) => toast.success(`Saved ${fileName}`),
            onError: (error) => {
                const message = getIqExportErrorMessage(error, 'Failed to download IQ outlets export');
                toast.error(message);
            },
        });
    };

    return (
        <div className="mx-auto w-full max-w-[1440px] space-y-4 p-4">
            <section className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-base font-semibold text-gray-900">Outlets export</h2>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        Preview the RETAIL_OUTLETS file generated from debtors for this company.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => void previewQuery.refetch()}
                        disabled={previewQuery.isFetching || downloadMutation.isPending}
                    >
                        <RefreshCw className="mr-2 size-4" />
                        Refresh preview
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        onClick={onDownload}
                        disabled={hasProblems || previewQuery.isFetching || downloadMutation.isPending}
                    >
                        <Download className="mr-2 size-4" />
                        Download file
                    </Button>
                </div>
            </section>

            <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
                <div className="grid gap-3 border-b px-4 py-3 sm:grid-cols-2">
                    <div className="rounded-md border bg-gray-50/70 px-3 py-2.5">
                        <div className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                            File name
                        </div>
                        <div className="mt-0.5 truncate text-sm font-semibold text-gray-900">
                            {display(preview?.fileName)}
                        </div>
                    </div>
                    <div className="rounded-md border bg-gray-50/70 px-3 py-2.5">
                        <div className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                            Rows
                        </div>
                        <div className="mt-0.5 text-xl font-semibold text-gray-900">{preview?.rowCount ?? '—'}</div>
                    </div>
                </div>

                <div className="space-y-3 px-4 py-3">
                    {previewQuery.isError && (
                        <p className="text-sm text-red-700">
                            {getIqExportErrorMessage(previewQuery.error, 'Failed to preview IQ outlets export')}
                        </p>
                    )}
                    {errors.length > 0 && <IqExportErrorList errors={errors} />}
                    {hasProblems && !errors.length && (
                        <p className="text-xs text-red-700">
                            {preview?.errorCount} problem(s) found. Review the source data before exporting.
                        </p>
                    )}
                </div>

                <div className="overflow-hidden border-t">
                    <div className="border-b bg-gray-50 px-4 py-2 text-xs font-medium text-gray-700">
                        Preview rows
                    </div>
                    <div className="max-h-[calc(100vh-360px)] min-h-[240px] overflow-auto">
                        <Table>
                            <TableHeader className="sticky top-0 z-10 bg-gray-50">
                                <TableRow>
                                    <TableHead>ACCOUNT</TableHead>
                                    <TableHead>NAME</TableHead>
                                    <TableHead>COMPANYNAME</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(preview?.rows ?? []).map((row, index) => (
                                    <TableRow key={`${row.account ?? 'outlet'}-${index}`}>
                                        <TableCell className="font-medium">{display(row.account)}</TableCell>
                                        <TableCell>{display(row.name)}</TableCell>
                                        <TableCell>{display(row.companyName)}</TableCell>
                                    </TableRow>
                                ))}
                                {!preview?.rows?.length && !previewQuery.isFetching && (
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-muted-foreground py-12 text-center">
                                            <div className="flex flex-col items-center gap-2">
                                                <FileText className="text-muted-foreground size-6" />
                                                <span>No outlets to preview.</span>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </div>
                </div>
            </section>
        </div>
    );
};

export default OutletsTab;
