'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { DataTable } from '@/components/dynamic-table/data-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import ExportSheets from '@/components/export-sheets';
import { useAuthUser } from '@/stores/auth-user.store';
import SelectPopover from '@/components/select-popover';
import { useGetTills, TillDetails } from '@/api-queries/masters/tills';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import {
    useGetZReportPreview,
    useCloseTradingDay,
    useGetTradingDayList,
    useReopenTradingDay,
    getTradingDayList,
    ZReportPreviewData,
    ZReportTenderTotals,
    ZReportTaxTotals,
    TradingDayRecord,
} from '@/api-queries/z-report';
import type { ColumnDef } from '@tanstack/react-table';
import { TableHeaderToggle } from '@/components/table';
import { CalendarCheck, Clock, Lock, Printer, RotateCcw, TrendingDown, TrendingUp } from 'lucide-react';
import moment from 'moment';
import { toast } from 'sonner';

interface ZReportModuleProps {
    moduleCode: string;
}

const ZReportModule = ({ moduleCode }: ZReportModuleProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const tillsList = useGetTills({})?.data?.data?.rows;

    const [hasSearched, setHasSearched] = useState(false);
    const [selectedTillId, setSelectedTillId] = useState<string | null>(null);
    const [dateRange, setDateRange] = useState<{ fromDate?: string; toDate?: string }>({});
    const [closeOpen, setCloseOpen] = useState(false);
    const [closeReason, setCloseReason] = useState('');
    const [reopenOpen, setReopenOpen] = useState(false);
    const [reopenReason, setReopenReason] = useState('');
    const [selectedTradingDay, setSelectedTradingDay] = useState<TradingDayRecord | null>(null);

    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();
    const closeMut = useCloseTradingDay();
    const reopenMut = useReopenTradingDay();

    const previewQuery = useGetZReportPreview(
        hasSearched
            ? {
                  ...(selectedTillId ? { tillId: selectedTillId } : {}),
                  ...dateRange,
              }
            : null,
    );
    const preview = previewQuery.data?.data;

    const closedDaysQuery = useGetTradingDayList({
        status: 'CLOSED',
    });

    const { data: closedDaysData } = closedDaysQuery;

    const closedDays = closedDaysData?.data?.rows || [];

    const downloadCSV = () => {
        getTradingDayList({
            status: 'CLOSED',
            isCsv: true,
            csvLabel: 'Closed_Trading_Days',
        });
    };

    const runClose = (approvalToken: string) => {
        if (!preview?.tradingDayId) return;
        closeMut.mutate(
            {
                tradingDayId: preview.tradingDayId,
                reason: closeReason.trim() || undefined,
                approvalToken,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Trading day closed successfully');
                        setCloseOpen(false);
                        setCloseReason('');
                        previewQuery.refetch();
                    } else {
                        toast.error(data?.message || 'Close failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Close Trading Day');
                },
            },
        );
    };

    const runReopen = (approvalToken: string) => {
        if (!selectedTradingDay?.id) return;
        reopenMut.mutate(
            {
                tradingDayId: selectedTradingDay.id,
                reason: reopenReason.trim() || undefined,
                approvalToken,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Trading day reopened');
                        setReopenOpen(false);
                        setReopenReason('');
                        previewQuery.refetch();
                    } else {
                        toast.error(data?.message || 'Reopen failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Reopen Trading Day');
                },
            },
        );
    };

    const handleApproval = (error: unknown, actionLabel: string) => {
        const info = isApprovalRequiredError(error);
        if (info) {
            setApproval({ ...info, actionLabel });
        } else {
            // @ts-ignore
            toast.error(error?.response?.data?.message || error?.message || 'Internal Server Error!');
        }
    };

    const handleCloseConfirm = () => {
        if (!preview?.tradingDayId) return;
        closeMut.mutate(
            {
                tradingDayId: preview.tradingDayId,
                reason: closeReason.trim() || undefined,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Trading day closed successfully');
                        setCloseOpen(false);
                        setCloseReason('');
                        previewQuery.refetch();
                    } else {
                        toast.error(data?.message || 'Close failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Close Trading Day');
                },
            },
        );
    };

    const handleReopenConfirm = () => {
        if (!selectedTradingDay?.id) return;
        reopenMut.mutate(
            {
                tradingDayId: selectedTradingDay.id,
                reason: reopenReason.trim() || undefined,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Trading day reopened');
                        setReopenOpen(false);
                        setReopenReason('');
                        previewQuery.refetch();
                    } else {
                        toast.error(data?.message || 'Reopen failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Reopen Trading Day');
                },
            },
        );
    };

    const handleApply = () => {
        setHasSearched(true);
    };

    const handleClear = () => {
        setHasSearched(false);
        setSelectedTillId(null);
        setDateRange({});
    };

    const selectedTill = tillsList?.find((t: TillDetails) => t.id === selectedTillId);

    const summary: Array<{ label: string; value: number | string | undefined; icon?: 'up' | 'down' }> = useMemo(
        () => [
            { label: 'Gross Sales', value: preview?.grossSales },
            { label: 'Net Sales', value: preview?.netSales },
            { label: 'Discounts', value: preview?.discounts, icon: 'down' },
            { label: 'Refunds', value: preview?.refunds, icon: 'down' },
            { label: 'Voids', value: preview?.voidAmount, icon: 'down' },
            { label: 'Transactions', value: preview?.transactionCount, icon: 'up' },
        ],
        [preview],
    );

    const closedColumns: ColumnDef<TradingDayRecord>[] = [
        {
            accessorKey: 'tillId',
            header: (data) => <TableHeaderToggle {...data}>Till</TableHeaderToggle>,
            cell: ({ row }) => {
                const tillId = String(row.getValue('tillId'));
                const till = tillsList?.find((t: TillDetails) => t.id === tillId);
                return <div>{till?.name || till?.tillNumber || tillId}</div>;
            },
        },
        {
            accessorKey: 'openedAt',
            header: (data) => <TableHeaderToggle {...data}>Opened At</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>{row.getValue('openedAt') ? moment(String(row.getValue('openedAt'))).format('DD/MM/YYYY HH:mm') : 'N/A'}</div>
            ),
        },
        {
            accessorKey: 'closedAt',
            header: (data) => <TableHeaderToggle {...data}>Closed At</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>{row.getValue('closedAt') ? moment(String(row.getValue('closedAt'))).format('DD/MM/YYYY HH:mm') : 'N/A'}</div>
            ),
        },
        {
            accessorKey: 'netSales',
            header: (data) => <TableHeaderToggle {...data}>Net Sales</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {row.getValue('netSales') || '0.00'}
                </div>
            ),
        },
        {
            accessorKey: 'transactionCount',
            header: (data) => <TableHeaderToggle {...data}>Transactions</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('transactionCount') || 0}</div>,
        },
        {
            id: 'actions',
            header: () => <div>Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                        onClick={() => {
                            setSelectedTradingDay(row.original);
                            setReopenReason('');
                            setReopenOpen(true);
                        }}
                    >
                        <RotateCcw className="h-3.5 w-3.5" /> Reopen
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <PageLoader isLoading={previewQuery.isLoading}>
            <div className="space-y-4 p-3">
                <div className="text-lg font-bold">Z-Report &amp; Trading Day Close</div>

                <div className="flex items-center justify-between">
                    <div className="flex w-full flex-wrap items-center gap-2">
                        <SelectPopover
                            title="till"
                            selectedValue={selectedTillId}
                            options={
                                tillsList
                                    ? tillsList?.map((t: TillDetails) => ({
                                          value: t.id,
                                          label: t.name || t.tillNumber,
                                      }))
                                    : []
                            }
                            onSelect={(val) => setSelectedTillId(val || null)}
                        />
                        <div className="flex items-center gap-1 rounded-md border px-2 py-1">
                            <Clock className="h-4 w-4" />
                            <Input
                                type="date"
                                className="h-7 w-[150px] border-0 p-1 text-xs"
                                value={dateRange.fromDate || ''}
                                onChange={(e) => setDateRange((d) => ({ ...d, fromDate: e.target.value || undefined }))}
                            />
                            <span className="text-muted-foreground">to</span>
                            <Input
                                type="date"
                                className="h-7 w-[150px] border-0 p-1 text-xs"
                                value={dateRange.toDate || ''}
                                onChange={(e) => setDateRange((d) => ({ ...d, toDate: e.target.value || undefined }))}
                            />
                        </div>
                        <FilterActionButtons
                            onApplyFilters={handleApply}
                            onClearClick={handleClear}
                            showClearButton={hasSearched}
                        />
                    </div>

                    {hasSearched && preview?.tradingDayId ? (
                        <Button className="flex items-center gap-1" onClick={() => setCloseOpen(true)}>
                            <Lock className="h-4 w-4" /> Close Trading Day
                        </Button>
                    ) : null}
                </div>

                {hasSearched && displayPreview(preview, currencySymbol, summary)}

                <Separator className="my-2" />

                <div className="flex items-center justify-between">
                    <div className="text-md font-semibold">Closed Trading Days</div>
                    <ExportSheets downloadCSV={downloadCSV} title="History" />
                </div>
                <DataTable
                    query={closedDaysQuery}
                    data={closedDays}
                    columns={closedColumns}
                    totalRowCount={closedDays.length}
                />
            </div>

            {/* Close confirmation */}
            <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Close Trading Day</DialogTitle>
                        <DialogDescription>
                            This will close the trading day for {selectedTill?.name || 'the selected till'} and finalise the Z
                            report.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <Label className="text-xs">Reason (optional)</Label>
                            <Textarea className="h-16 text-xs" value={closeReason} onChange={(e) => setCloseReason(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCloseOpen(false)}>
                            Cancel
                        </Button>
                        <Button className="bg-blue-600 hover:bg-blue-700" disabled={closeMut.isPending} onClick={handleCloseConfirm}>
                            {closeMut.isPending ? 'Closing...' : 'Confirm Close'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reopen confirmation */}
            <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Reopen Trading Day</DialogTitle>
                        <DialogDescription>
                            Reopen the closed trading day to continue posting transactions on that till.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <Label className="text-xs">Reason (optional)</Label>
                            <Textarea className="h-16 text-xs" value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setReopenOpen(false)}>
                            Cancel
                        </Button>
                        <Button className="bg-blue-600 hover:bg-blue-700" disabled={reopenMut.isPending} onClick={handleReopenConfirm}>
                            {reopenMut.isPending ? 'Reopening...' : 'Confirm Reopen'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Supervisor approval for close/reopen */}
            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId || undefined}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={(token) => {
                    if (approval?.actionLabel === 'Close Trading Day') runClose(token);
                    else if (approval?.actionLabel === 'Reopen Trading Day') runReopen(token);
                }}
            />
        </PageLoader>
    );
};

export default ZReportModule;

function displayPreview(
    preview: ZReportPreviewData | undefined,
    currencySymbol: string,
    summary: Array<{ label: string; value: number | string | undefined; icon?: 'up' | 'down' }>,
) {
    if (!preview) {
        return (
            <Card>
                <CardContent className="p-6 text-center text-sm text-muted-foreground">
                    No Z-Report data found for the selected till and range.
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-3">
            <Card className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
                {summary.map((stat) => {
                    const Icon = stat.icon === 'down' ? TrendingDown : stat.icon === 'up' ? TrendingUp : CalendarCheck;
                    return (
                        <div key={stat.label} className="px-2">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-xs font-medium">{stat.label}</CardTitle>
                                <Icon className="h-5 w-5 text-slate-500" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-xl font-bold">
                                    {currencySymbol} {stat.value ?? 0}
                                </div>
                            </CardContent>
                        </div>
                    );
                })}
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
                {preview.tenders?.length ? (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-semibold">Tenders</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <SimpleTotals rows={preview.tenders} valueKey="amount" labelKey="tenderName" fallbackLabel="tenderType" />
                        </CardContent>
                    </Card>
                ) : null}

                {preview.tax?.length ? (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-semibold">Tax Summary</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <SimpleTotals rows={preview.tax} valueKey="taxAmount" labelKey="taxName" fallbackLabel="taxCode" />
                        </CardContent>
                    </Card>
                ) : null}
            </div>

            <div className="flex items-center text-xs text-muted-foreground">
                <Printer className="mr-1 h-3.5 w-3.5" /> Generated at {preview.generatedAt ? moment(preview.generatedAt).format('DD/MM/YYYY HH:mm:ss') : 'N/A'}
            </div>
        </div>
    );
}

function SimpleTotals({
    rows,
    valueKey,
    labelKey,
    fallbackLabel,
}: {
    rows: Array<ZReportTenderTotals | ZReportTaxTotals>;
    valueKey: string;
    labelKey: string;
    fallbackLabel: string;
}) {
    return (
        <div className="space-y-1 text-sm">
            {rows.map((row, idx) => {
                const label = (row[labelKey] as string | undefined) || (row[fallbackLabel] as string | undefined) || `Row ${idx + 1}`;
                const value = (row[valueKey] as number | undefined) ?? 0;
                return (
                    <div key={idx} className="flex justify-between border-b py-1 last:border-0">
                        <span>{label}</span>
                        <span className="font-semibold">{value}</span>
                    </div>
                );
            })}
        </div>
    );
}