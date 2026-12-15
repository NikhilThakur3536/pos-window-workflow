'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { DataTable } from '@/components/dynamic-table/data-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { useAuthUser } from '@/stores/auth-user.store';
import { useGetTills, TillDetails } from '@/api-queries/masters/tills';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import {
    useGetEndOfDay,
    useGetEndOfDayPreview,
    useCloseEndOfDay,
    useGetEndOfDayList,
    useReopenEndOfDay,
    toEndOfDayRows,
    EndOfDaySnapshot,
    EndOfDayListInput,
    CloseEndOfDayInput,
    ReopenEndOfDayInput,
} from '@/api-queries/end-of-day';
import type { ColumnDef } from '@tanstack/react-table';
import { TableHeaderToggle } from '@/components/table';
import { Clock, Eye, Lock, RotateCcw } from 'lucide-react';
import moment from 'moment';
import { toast } from 'sonner';
import { generateUUIDForData } from '@/utils/helpers';
import { dateTime, money, plain } from '@/modules/common/report-sections/record-table';
import { asBlock, asRows, num, pick, text } from '@/modules/common/report-sections/values';
import DaySummary from './day-summary';
import { ReconciliationBadge, ReconciliationDetails } from './reconciliation';

interface ZReportModuleProps {
    moduleCode: string;
}

const ALL = '__ALL__';
const DATE_INPUT =
    'h-7 w-[150px] border-0 p-1 text-xs [&::-webkit-calendar-picker-indicator]:block [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-100';

const tradingDay = (value: unknown) => text(value).slice(0, 10);
const errorMessage = (error: unknown) => {
    const e = error as { response?: { data?: { message?: string } }; message?: string };
    return e?.response?.data?.message || e?.message || 'Internal Server Error!';
};

const ZReportModule = ({ moduleCode: _moduleCode }: ZReportModuleProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const loginTerminalId = useAuthUser((state) => state.user?.terminalId) || '';
    const tills: TillDetails[] = useGetTills({ limit: 1000 })?.data?.data?.rows || [];

    const tillName = (terminalId: string) => {
        const till = tills.find((t) => t.terminalId === terminalId || t.id === terminalId);
        return till ? till.name || `Till ${till.tillNumber}` : terminalId;
    };

    const [terminalId, setTerminalId] = useState(loginTerminalId);
    const [tradingDate, setTradingDate] = useState('');
    // The till and date being shown; editing the inputs does not change it until applied.
    const [applied, setApplied] = useState<{ terminalId: string; tradingDate: string } | null>(null);

    const [listFilters, setListFilters] = useState<EndOfDayListInput>({});
    const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

    const [closeOpen, setCloseOpen] = useState(false);
    const [remarks, setRemarks] = useState('');
    const [approveVariance, setApproveVariance] = useState(false);
    const [varianceReason, setVarianceReason] = useState('');
    const [reopenTarget, setReopenTarget] = useState<EndOfDaySnapshot | null>(null);
    const [reopenReason, setReopenReason] = useState('');
    const [detailTarget, setDetailTarget] = useState<EndOfDaySnapshot | null>(null);

    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();

    const previewQuery = useGetEndOfDayPreview(applied);
    const preview = previewQuery.data?.data;
    const isClosed = preview?.closeStatus === 'CLOSED';
    // A closed day is shown from what was stored at close, not from a fresh calculation.
    const closedQuery = useGetEndOfDay(applied && isClosed ? applied : null);
    const closedDay = closedQuery.data?.data;

    const listQuery = useGetEndOfDayList({
        ...listFilters,
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
    });
    const rows = toEndOfDayRows(listQuery.data?.data);

    const closeMut = useCloseEndOfDay();
    const reopenMut = useReopenEndOfDay();

    const openShifts = asRows(preview?.blockers?.openShifts);
    const openShiftCount = preview?.blockers?.openShifts?.length || 0;
    const missingCashUp = !!preview?.blockers?.missingCashUp;
    const variance = num(preview?.cashUp?.variance) ?? 0;
    const needsVariance = !!preview?.blockers?.unresolvedVariance || variance !== 0;
    const blocked = openShiftCount > 0 || missingCashUp || (preview?.canClose === false && !needsVariance);
    const canClose = !!preview && !isClosed && !blocked && !previewQuery.isFetching;
    const varianceIncomplete = needsVariance && (!approveVariance || !varianceReason.trim());

    // One id per close attempt: retries (approval, lost connection) reuse it so the day is
    // never closed twice; it is replaced once the server has answered.
    const attemptRef = useRef<{ key: string; id: string } | null>(null);
    const pendingCloseRef = useRef<CloseEndOfDayInput | null>(null);
    const pendingReopenRef = useRef<ReopenEndOfDayInput | null>(null);

    const resetCloseForm = () => {
        setRemarks('');
        setApproveVariance(false);
        setVarianceReason('');
    };

    const sendClose = (payload: CloseEndOfDayInput) => {
        pendingCloseRef.current = payload;
        closeMut.mutate(payload, {
            onSuccess: (response) => {
                attemptRef.current = null;
                if (!response?.success) return void toast.error(response?.message || 'Close failed');
                toast.success('Trading day closed successfully');
                setCloseOpen(false);
                resetCloseForm();
                previewQuery.refetch();
                listQuery.refetch();
            },
            onError: (error) => {
                const info = isApprovalRequiredError(error);
                if (info) return setApproval({ ...info, actionLabel: 'Close End of Day' });
                const status = (error as { response?: { status?: number } })?.response?.status;
                if (status) attemptRef.current = null;
                toast.error(errorMessage(error));
                // Figures or the version moved on since the preview: load them again.
                if (status === 409) {
                    setCloseOpen(false);
                    previewQuery.refetch();
                }
            },
        });
    };

    const handleClose = () => {
        if (!applied || !preview) return;
        const version = preview.closeVersion ?? 1;
        const key = `${applied.terminalId}|${applied.tradingDate}|${version}`;
        if (attemptRef.current?.key !== key) attemptRef.current = { key, id: generateUUIDForData() };
        sendClose({
            terminalId: applied.terminalId,
            tradingDate: applied.tradingDate,
            closeVersion: version,
            clientDocumentId: attemptRef.current.id,
            ...(needsVariance ? { approveVariance, varianceReason: varianceReason.trim() } : {}),
            ...(remarks.trim() ? { remarks: remarks.trim() } : {}),
            ...(preview.scope?.companyDebtorId ? { companyDebtorId: preview.scope.companyDebtorId } : {}),
            ...(preview.scope?.companyWarehouseId ? { companyWarehouseId: preview.scope.companyWarehouseId } : {}),
        });
    };

    const sendReopen = (payload: ReopenEndOfDayInput) => {
        pendingReopenRef.current = payload;
        reopenMut.mutate(payload, {
            onSuccess: (response) => {
                if (!response?.success) return void toast.error(response?.message || 'Reopen failed');
                toast.success('Trading day reopened');
                setReopenTarget(null);
                setReopenReason('');
                if (applied) previewQuery.refetch();
                listQuery.refetch();
            },
            onError: (error) => {
                const info = isApprovalRequiredError(error);
                if (info) return setApproval({ ...info, actionLabel: 'Reopen End of Day' });
                toast.error(errorMessage(error));
            },
        });
    };

    const rowTerminal = (row: EndOfDaySnapshot) => text(row.terminalId || pick(row, 'scope.terminalId'));

    const handleReopen = () => {
        if (!reopenTarget || !reopenReason.trim()) return;
        const terminal = rowTerminal(reopenTarget);
        if (!terminal) return void toast.error('This record has no terminal, so it cannot be reopened');
        sendReopen({
            terminalId: terminal,
            tradingDate: tradingDay(reopenTarget.tradingDate),
            closeVersion: reopenTarget.closeVersion ?? 1,
            reason: reopenReason.trim(),
        });
    };

    const handleApply = () => {
        if (!terminalId) return void toast.error('Select a till');
        if (!tradingDate) return void toast.error('Select a trading date');
        resetCloseForm();
        setApplied({ terminalId, tradingDate });
    };

    const handleClear = () => {
        setApplied(null);
        setTradingDate('');
        setTerminalId(loginTerminalId);
        setListFilters({});
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    };

    const changeListFilter = (next: Partial<EndOfDayListInput>) => {
        setListFilters((previous) => ({ ...previous, ...next }));
        setPagination((previous) => ({ ...previous, pageIndex: 0 }));
    };

    const tillOptions = tills
        .filter((till) => !!(till.terminalId || till.id))
        .map((till) => ({ value: till.terminalId || till.id, label: till.name || `Till ${till.tillNumber}` }));
    // Keep this login's till selectable even before the till list has loaded.
    if (loginTerminalId && !tillOptions.some((option) => option.value === loginTerminalId)) {
        tillOptions.unshift({ value: loginTerminalId, label: 'This till' });
    }

    const sortable = (label: string): ColumnDef<EndOfDaySnapshot>['header'] =>
        function Header(context) {
            return <TableHeaderToggle {...context}>{label}</TableHeaderToggle>;
        };

    const columns: ColumnDef<EndOfDaySnapshot>[] = [
        {
            accessorKey: 'tradingDate',
            header: sortable('Trading Date'),
            cell: ({ row }) => {
                const date = tradingDay(row.original.tradingDate);
                return <div>{date ? moment(date).format('DD/MM/YYYY') : 'N/A'}</div>;
            },
        },
        {
            id: 'till',
            header: 'Till',
            cell: ({ row }) => (
                <div>{row.original.tillName || tillName(rowTerminal(row.original) || text(row.original.tillId)) || 'N/A'}</div>
            ),
        },
        { accessorKey: 'closeStatus', header: sortable('Status'), cell: ({ row }) => <div>{row.original.closeStatus || 'N/A'}</div> },
        {
            id: 'reconciliation',
            header: 'Reconciliation',
            cell: ({ row }) => <ReconciliationBadge status={row.original.reconciliationStatus} />,
        },
        { accessorKey: 'openedAt', header: sortable('Opened At'), cell: ({ row }) => <div>{dateTime(row.original.openedAt)}</div> },
        { accessorKey: 'closedAt', header: sortable('Closed At'), cell: ({ row }) => <div>{dateTime(row.original.closedAt)}</div> },
        {
            id: 'netSales',
            header: 'Net Sales',
            cell: ({ row }) => (
                <div>
                    {money(
                        currencySymbol,
                        pick(row.original, 'netSales', 'netSalesAmount', 'zReportSnapshot.netSalesAmount'),
                    )}
                </div>
            ),
        },
        {
            id: 'transactionCount',
            header: 'Transactions',
            cell: ({ row }) => (
                <div>{plain(pick(row.original, 'transactionCount', 'zReportSnapshot.sales.documentCount'))}</div>
            ),
        },
        {
            id: 'cashVariance',
            header: 'Cash Variance',
            cell: ({ row }) => (
                <div>{money(currencySymbol, pick(row.original, 'cashVariance', 'zReportSnapshot.cashUp.variance'))}</div>
            ),
        },
        {
            id: 'actions',
            header: 'Actions',
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setDetailTarget(row.original)}>
                        <Eye className="h-3.5 w-3.5" /> View
                    </Button>
                    {!row.original.closeStatus || row.original.closeStatus === 'CLOSED' ? (
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                setReopenReason('');
                                setReopenTarget(row.original);
                            }}
                        >
                            <RotateCcw className="h-3.5 w-3.5" /> Reopen
                        </Button>
                    ) : null}
                </div>
            ),
        },
    ];

    return (
        <PageLoader isLoading={previewQuery.isLoading}>
            <div className="space-y-4 p-3">
                <div className="text-lg font-bold">Z-Report &amp; Trading-Day Close</div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <Select value={terminalId} onValueChange={setTerminalId}>
                            <SelectTrigger className="h-7 w-44 text-xs">
                                <SelectValue placeholder="Select till" />
                            </SelectTrigger>
                            <SelectContent>
                                {tillOptions.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <div className="flex items-center gap-1 rounded-md border px-2 py-1">
                            <Clock className="h-4 w-4" />
                            <Input
                                type="date"
                                className={DATE_INPUT}
                                value={tradingDate}
                                onChange={(e) => setTradingDate(e.target.value)}
                            />
                        </div>
                        <FilterActionButtons
                            onApplyFilters={handleApply}
                            onClearClick={handleClear}
                            showClearButton={!!applied}
                        />
                    </div>

                    {applied && !isClosed ? (
                        <Button className="flex items-center gap-1" disabled={!canClose} onClick={() => setCloseOpen(true)}>
                            <Lock className="h-4 w-4" /> Close End of Day
                        </Button>
                    ) : null}
                </div>

                {applied ? (
                    previewQuery.isError ? (
                        <Card>
                            <CardContent className="p-6 text-center text-sm text-red-600">
                                {errorMessage(previewQuery.error)}
                            </CardContent>
                        </Card>
                    ) : !preview ? (
                        <Card>
                            <CardContent className="p-6 text-center text-sm text-muted-foreground">
                                No End of Day data found for the selected till and trading date.
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="rounded-md bg-slate-100 px-2 py-1">
                                    Status: <b>{preview.closeStatus || 'N/A'}</b>
                                </span>
                                <span className="rounded-md bg-slate-100 px-2 py-1">
                                    Version: <b>{preview.closeVersion ?? 'N/A'}</b>
                                </span>
                                {isClosed ? (
                                    <ReconciliationBadge status={closedDay?.reconciliationStatus} />
                                ) : (
                                    <span
                                        className={`rounded-md px-2 py-1 ${
                                            blocked ? 'bg-amber-50 text-amber-800' : 'bg-green-50 text-green-700'
                                        }`}
                                    >
                                        {blocked ? 'Cannot close' : needsVariance ? 'Variance needs approval' : 'Ready to close'}
                                    </span>
                                )}
                            </div>

                            {!isClosed && (blocked || needsVariance) ? (
                                <div className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
                                    {openShiftCount > 0 ? (
                                        <div>
                                            <b>{openShiftCount} open shift(s)</b>
                                            <ul className="list-disc pl-4">
                                                {openShifts.map((shift, index) => (
                                                    <li key={index}>
                                                        {plain(pick(shift, 'cashierName', 'userName', 'cashier', 'user', 'openedBy', 'createdBy'))}
                                                        {pick(shift, 'openedAt', 'startedAt') !== undefined
                                                            ? ` — opened ${dateTime(pick(shift, 'openedAt', 'startedAt'))}`
                                                            : ''}
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    ) : null}
                                    {missingCashUp ? <div>Cash-up has not been performed.</div> : null}
                                    {needsVariance ? (
                                        <div>Cash variance of {money(currencySymbol, variance)} must be approved with a reason.</div>
                                    ) : null}
                                    {blocked && !openShiftCount && !missingCashUp ? (
                                        <div>The server reports that this day cannot be closed yet.</div>
                                    ) : null}
                                </div>
                            ) : null}

                            {isClosed ? (
                                closedDay ? (
                                    <DaySummary
                                        data={asBlock(closedDay.zReportSnapshot) ?? closedDay}
                                        currencySymbol={currencySymbol}
                                    />
                                ) : (
                                    <div className="text-sm text-muted-foreground">
                                        {closedQuery.isError ? errorMessage(closedQuery.error) : 'Loading the closed day…'}
                                    </div>
                                )
                            ) : (
                                <DaySummary data={preview} currencySymbol={currencySymbol} />
                            )}
                        </div>
                    )
                ) : null}

                <Separator className="my-2" />

                <div className="flex flex-wrap items-center gap-2">
                    <div className="text-md font-semibold">End of Day History</div>
                    <Select
                        value={listFilters.terminalId || ALL}
                        onValueChange={(value) => changeListFilter({ terminalId: value === ALL ? undefined : value })}
                    >
                        <SelectTrigger className="h-7 w-40 text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>All tills</SelectItem>
                            {tillOptions.map((option) => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select
                        value={listFilters.closeStatus || ALL}
                        onValueChange={(value) => changeListFilter({ closeStatus: value === ALL ? undefined : value })}
                    >
                        <SelectTrigger className="h-7 w-36 text-xs">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value={ALL}>All statuses</SelectItem>
                            <SelectItem value="CLOSED">Closed</SelectItem>
                            <SelectItem value="REOPENED">Reopened</SelectItem>
                            <SelectItem value="OPEN">Open</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="flex items-center gap-1 rounded-md border px-2 py-1">
                        <Clock className="h-4 w-4" />
                        <Input
                            type="date"
                            className={DATE_INPUT}
                            value={listFilters.fromDate || ''}
                            onChange={(e) => changeListFilter({ fromDate: e.target.value || undefined })}
                        />
                        <span className="text-muted-foreground">to</span>
                        <Input
                            type="date"
                            className={DATE_INPUT}
                            value={listFilters.toDate || ''}
                            onChange={(e) => changeListFilter({ toDate: e.target.value || undefined })}
                        />
                    </div>
                </div>
                <DataTable
                    query={listQuery}
                    data={rows}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={listQuery.data?.data?.count ?? rows.length}
                />
            </div>

            <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Close Trading Day</DialogTitle>
                        <DialogDescription>
                            Close {applied ? tillName(applied.terminalId) : 'this till'} for{' '}
                            {applied ? moment(applied.tradingDate).format('DD/MM/YYYY') : 'the selected date'} and finalise
                            the Z report.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        {needsVariance ? (
                            <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-2 text-xs text-amber-800">
                                <div className="font-semibold">Cash variance: {money(currencySymbol, variance)}</div>
                                <label className="flex items-center gap-2">
                                    <input
                                        type="checkbox"
                                        checked={approveVariance}
                                        onChange={(e) => setApproveVariance(e.target.checked)}
                                        className="h-3.5 w-3.5"
                                    />
                                    Approve variance and close
                                </label>
                                <Label className="text-xs">Variance reason (required)</Label>
                                <Textarea
                                    className="h-16 bg-white text-xs"
                                    value={varianceReason}
                                    onChange={(e) => setVarianceReason(e.target.value)}
                                />
                            </div>
                        ) : null}
                        <div>
                            <Label className="text-xs">Remarks (optional)</Label>
                            <Textarea className="h-16 text-xs" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCloseOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={!canClose || closeMut.isPending || varianceIncomplete}
                            onClick={handleClose}
                        >
                            {closeMut.isPending ? 'Closing...' : 'Confirm Close'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={!!reopenTarget} onOpenChange={(open) => !open && setReopenTarget(null)}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Reopen Trading Day</DialogTitle>
                        <DialogDescription>
                            Reopen the closed trading day to continue posting transactions on that till.
                        </DialogDescription>
                    </DialogHeader>
                    <div>
                        <Label className="text-xs">Reason (required)</Label>
                        <Textarea
                            className="h-16 text-xs"
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                        />
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setReopenTarget(null)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={reopenMut.isPending || !reopenReason.trim()}
                            onClick={handleReopen}
                        >
                            {reopenMut.isPending ? 'Reopening...' : 'Confirm Reopen'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {detailTarget ? (
                <CloseDetail
                    row={detailTarget}
                    terminalId={rowTerminal(detailTarget)}
                    currencySymbol={currencySymbol}
                    onClose={() => setDetailTarget(null)}
                />
            ) : null}

            {/* Supervisor approval for close/reopen */}
            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId || undefined}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={(token) => {
                    if (approval?.actionLabel === 'Close End of Day' && pendingCloseRef.current) {
                        sendClose({ ...pendingCloseRef.current, approvalToken: token });
                    } else if (approval?.actionLabel === 'Reopen End of Day' && pendingReopenRef.current) {
                        sendReopen({ ...pendingReopenRef.current, approvalToken: token });
                    }
                }}
            />
        </PageLoader>
    );
};

function CloseDetail({
    row,
    terminalId,
    currencySymbol,
    onClose,
}: {
    row: EndOfDaySnapshot;
    terminalId: string;
    currencySymbol: string;
    onClose: () => void;
}) {
    const eodId = row.id || row.eodId;
    const query = useGetEndOfDay(eodId ? { eodId } : { terminalId, tradingDate: tradingDay(row.tradingDate) });
    // Without an id or a terminal there is nothing to ask the server for: show the list row.
    const record = eodId || terminalId ? query.data?.data : row;

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[1000px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        Z-Report — {moment(tradingDay(row.tradingDate)).format('DD/MM/YYYY')}
                        <ReconciliationBadge status={record?.reconciliationStatus} />
                    </DialogTitle>
                    <DialogDescription>
                        {record?.reconciledAt
                            ? `Checked ${dateTime(record.reconciledAt)} against close version ${record.reconciledCloseVersion ?? '—'}`
                            : 'Figures stored when the day was closed.'}
                    </DialogDescription>
                </DialogHeader>
                {record ? (
                    <div className="space-y-3">
                        <ReconciliationDetails details={record.reconciliationDetails} />
                        <DaySummary data={asBlock(record.zReportSnapshot) ?? record} currencySymbol={currencySymbol} />
                    </div>
                ) : (
                    <div className="text-sm text-muted-foreground">
                        {query.isError ? errorMessage(query.error) : 'Loading…'}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}

export default ZReportModule;
