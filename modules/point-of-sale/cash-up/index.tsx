import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Trash2, Plus, ShieldCheck, ArrowLeftRight, Edit, Send, UserCheck } from 'lucide-react';
import { hasPermission } from '@/components/permission-guards';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import CashUpForm from './form';
import CashUpViewDialog from './view-dialog';
import CashUpDecisionDialog from './decision-dialog';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    CashUpFilterProps,
    CashUpDetails,
    CashUpUser,
    useGetCashUps,
    useRemoveCashUp,
    useSubmitCashUp,
    useSendCashUpForApproval,
} from '@/api-queries/till-management/cash-up';
import { useCloseTillSession } from '@/api-queries/till-session';
import { useShiftHandover } from '@/api-queries/till-management/shifts';
import { useTillSessionState } from '@/stores/till-session.store';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';
import { generateUUIDForData } from '@/utils/helpers';
import { getTerminalErrorMessage } from '@/utils/terminal-errors';

interface CashUpListProps {
    moduleCode: string;
}

const CashUpList = ({ moduleCode }: CashUpListProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const [selectedItem, setSelectedItem] = useState<CashUpDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [viewData, setViewData] = useState<CashUpDetails | null>(null);
    const [decisionData, setDecisionData] = useState<CashUpDetails | null>(null);
    const [closingCashUpId, setClosingCashUpId] = useState<string | null>(null);
    const [submitId, setSubmitId] = useState<string | null>(null);

    const { mutateAsync: closeTillSession, isPending: isClosingSession } = useCloseTillSession();
    const { mutateAsync: handoverShift, isPending: isHandingOver } = useShiftHandover();

    // The cash-up lifecycle is split across three permissions so a user group can hold
    // only part of it (e.g. a cashier may manage + submit but never approve).
    //
    // Each child code is checked first, then falls back to the parent CASH_UP code. The
    // child codes are not issued yet, so a group that only carries 80600 would otherwise
    // see an empty action column and no way to raise a cash-up at all.
    const userGroupPermissions = useUsersPermissions();
    const CASH_UP_CODE = SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.code;

    const canManage =
        hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.CASHUP_MANAGE.code, [
            SYSTEM_PERMISSIONS.READ,
            SYSTEM_PERMISSIONS.CREATE,
            SYSTEM_PERMISSIONS.UPDATE,
        ]) || hasPermission(userGroupPermissions, CASH_UP_CODE, [SYSTEM_PERMISSIONS.CREATE]);
    const canSubmit =
        hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.CASHUP_SUBMIT.code, [
            SYSTEM_PERMISSIONS.READ,
            SYSTEM_PERMISSIONS.UPDATE,
        ]) || hasPermission(userGroupPermissions, CASH_UP_CODE, [SYSTEM_PERMISSIONS.UPDATE]);
    const canApprove = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.CASHUP_APPROVE.code, [
        SYSTEM_PERMISSIONS.READ,
        SYSTEM_PERMISSIONS.UPDATE,
    ]);
    const canDelete =
        hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.CASH_UP.CASHUP_MANAGE.code, [
            SYSTEM_PERMISSIONS.DELETE,
        ]) || hasPermission(userGroupPermissions, CASH_UP_CODE, [SYSTEM_PERMISSIONS.DELETE]);

    const { mutate: submitCashUp } = useSubmitCashUp();
    const { mutate: sendForApproval } = useSendCashUpForApproval();

    const handleSubmitCashUp = (row: CashUpDetails) => {
        setSubmitId(row.id);
        // Submit only finalises the cashier's own count. It never approves, zero variance
        // or not - handing it to a supervisor is a separate, explicit step.
        submitCashUp(
            { id: row.id, status: 'SUBMITTED' },
            {
                onSuccess: (res) => {
                    setSubmitId(null);
                    if (res?.success) {
                        toast.success('Cash up submitted.');
                    } else {
                        toast.error(res?.message || 'Failed to submit cash up.');
                    }
                },
                onError: (error) => {
                    setSubmitId(null);
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Failed to submit cash up.');
                },
            },
        );
    };

    const handleSendForApproval = (row: CashUpDetails) => {
        setSubmitId(row.id);
        sendForApproval(
            { id: row.id, status: 'APPROVED' },
            {
                onSuccess: (res) => {
                    setSubmitId(null);
                    if (res?.success) {
                        toast.success('Cash up sent for approval.');
                    } else {
                        toast.error(res?.message || 'Failed to send cash up for approval.');
                    }
                },
                onError: (error) => {
                    setSubmitId(null);
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Failed to send cash up for approval.');
                },
            },
        );
    };

    const handleCloseSession = async (row: CashUpDetails) => {
        const terminalId = useAuthUser.getState().user?.terminalId;
        if (!terminalId) {
            toast.error('This login has no terminal assignment. Sign in again after correcting the assignment.');
            return;
        }
        setClosingCashUpId(row.id);
        const requestKey = `pending-shift-handover:${row.id}`;
        const handoverRequestId = localStorage.getItem(requestKey) || generateUUIDForData();
        localStorage.setItem(requestKey, handoverRequestId);
        try {
            const handover = await handoverShift({ cashUpId: row.id, handoverRequestId });
            if (!handover?.success) {
                throw new Error(handover?.message || 'Shift handover failed.');
            }
            const closeResponse = await closeTillSession({ data: { cashUpId: row.id }, terminalId });
            if (!closeResponse?.success) {
                throw new Error(closeResponse?.message || 'Shift was handed over, but the till session could not be closed.');
            }
            localStorage.removeItem(requestKey);
            useTillSessionState.getState().clearTillSession();
            toast.success('Shift handed over and till session closed. Log out before the next cashier signs in.');
        } catch (error) {
            const apiError = error as Error & {
                response?: { data?: { message?: string; error?: string } };
            };
            toast.error(
                getTerminalErrorMessage(
                    apiError.response?.data?.message || apiError.response?.data?.error || apiError.message,
                    'Shift handover failed. Retry the same approved cash-up.',
                ),
            );
        } finally {
            setClosingCashUpId(null);
        }
    };

    const initialFilters: CashUpFilterProps = {
        search: '',
    };

    const {
        filters,
        setFilters,
        handleFilters,
        clearFilters,
        appliedFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<CashUpFilterProps>(initialFilters);

    const query = useGetCashUps({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: cashUps, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const formatMoney = (value?: string | number | null) => {
        const num = Number(value || 0) || 0;
        return `${currencySymbol} ${num.toFixed(2)}`;
    };

    const declaredTotal = (row: CashUpDetails) => row.declaredTotal ?? row.declaredTotals ?? null;

    const expectedTotal = (row: CashUpDetails) => row.expectedTotal ?? row.expectedTotals ?? null;

    const fullName = (user?: CashUpUser | null) => {
        if (!user) return null;
        return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.id;
    };

    const platformDisplay = (row: CashUpDetails) =>
        row.till?.name || row.till?.tillNumber || row.till?.terminalId || row.tillId || 'N/A';

    const cashTotal = (row: CashUpDetails) =>
        (row.denominations || []).reduce((sum, d) => sum + (Number(d.value) || 0), 0);

    const columns: ColumnDef<CashUpDetails>[] = [
        {
            accessorKey: 'till',
            header: (data) => <TableHeaderToggle {...data}>Platform / Till</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {platformDisplay(row.original)}
                    {row.original.till?.tillNumber && (
                        <div className="text-muted-foreground text-xs">{row.original.till.tillNumber}</div>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'cashUpDate',
            header: (data) => <TableHeaderToggle {...data}>Cash Up Date</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {row.getValue('cashUpDate') ? moment(row.getValue('cashUpDate')).format('DD/MM/YYYY') : 'N/A'}
                </div>
            ),
        },
        {
            accessorKey: 'store',
            header: (data) => <TableHeaderToggle {...data}>Store</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.store?.name || 'N/A'}</div>,
        },
        {
            accessorKey: 'shift',
            header: (data) => <TableHeaderToggle {...data}>Shift</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {row.original.shift?.currentShiftNumber ? `Shift ${row.original.shift.currentShiftNumber}` : 'N/A'}
                    {row.original.shift?.status && (
                        <div className="text-xs text-blue-600">{row.original.shift.status}</div>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'cashFloat',
            header: (data) => <TableHeaderToggle {...data}>Cash Float</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(row.original.cashFloat)}</div>,
        },
        {
            accessorKey: 'discountAmount',
            header: (data) => <TableHeaderToggle {...data}>Discount</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(row.original.discountAmount)}</div>,
        },
        {
            accessorKey: 'couponAmount',
            header: (data) => <TableHeaderToggle {...data}>Coupon</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(row.original.couponAmount)}</div>,
        },
        {
            accessorKey: 'expectedTotal',
            header: (data) => <TableHeaderToggle {...data}>Expected</TableHeaderToggle>,
            cell: ({ row }) => (
                <div className="text-right">
                    {expectedTotal(row.original) !== null ? formatMoney(expectedTotal(row.original)) : '—'}
                </div>
            ),
        },
        {
            accessorKey: 'declaredTotal',
            header: (data) => <TableHeaderToggle {...data}>Declared</TableHeaderToggle>,
            cell: ({ row }) => (
                <div className="text-right">
                    {declaredTotal(row.original) !== null ? formatMoney(declaredTotal(row.original)) : '—'}
                </div>
            ),
        },
        {
            accessorKey: 'variance',
            header: (data) => <TableHeaderToggle {...data}>Variance</TableHeaderToggle>,
            cell: ({ row }) => <div className="text-right">{formatMoney(row.original.variance)}</div>,
        },
        {
            accessorKey: 'totalAmount',
            header: (data) => <TableHeaderToggle {...data}>Total Counted</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(String(cashTotal(row.original)))}</div>,
        },
        {
            accessorKey: 'resolution',
            header: (data) => <TableHeaderToggle {...data}>Resolution</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.resolution || '—'}</div>,
        },
        {
            accessorKey: 'status',
            header: (data) => <TableHeaderToggle {...data}>Status</TableHeaderToggle>,
            cell: ({ row }) => {
                const status = row.original.status || '';
                const className =
                    status === 'APPROVED'
                        ? 'bg-green-50 text-green-700'
                        : status === 'REJECTED'
                          ? 'bg-red-50 text-red-700'
                          : status === 'APPROVED'
                            ? 'bg-amber-50 text-amber-700'
                            : status === 'SUBMITTED'
                              ? 'bg-cyan-50 text-cyan-700'
                              : 'bg-blue-50 text-blue-700';
                return (
                    <Badge variant="outline" className={className}>
                        {status || '—'}
                    </Badge>
                );
            },
        },
        {
            accessorKey: 'approvedBy',
            header: (data) => <TableHeaderToggle {...data}>Approved By</TableHeaderToggle>,
            cell: ({ row }) => <div>{fullName(row.original.approvedBy) || '—'}</div>,
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => {
                const status = row.original.status || '';
                // Edit and submit are only ever offered on a DRAFT - a rejected or
                // submitted cash-up is locked for the managing user.
                const isDraft = status === 'DRAFT';
                return (
                    <div className="flex items-center justify-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setViewData(row.original)}
                            className="h-8 w-8 p-0"
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        {status === 'APPROVED' && canApprove && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setDecisionData(row.original)}
                                title="Review / Approve"
                                className="h-8 w-8 p-0 text-cyan-700 hover:bg-cyan-50"
                            >
                                <ShieldCheck className="h-4 w-4" />
                            </Button>
                        )}
                        {isDraft && canManage && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSelectedItem(null);
                                    setEditData(row.original);
                                    setOpen(true);
                                }}
                                title="Edit Cash Up"
                                className="h-8 w-8 p-0"
                            >
                                <Edit className="h-4 w-4" />
                            </Button>
                        )}
                        {isDraft && canSubmit && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSubmitCashUp(row.original)}
                                disabled={submitId === row.original.id}
                                title="Submit Cash Up"
                                className="h-8 w-8 p-0 text-blue-700 hover:bg-blue-50"
                            >
                                <Send className="h-4 w-4" />
                            </Button>
                        )}
                        {status === 'SUBMITTED' && canSubmit && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSendForApproval(row.original)}
                                disabled={submitId === row.original.id}
                                title="Send Cash Up for approval"
                                className="h-8 w-8 p-0 text-indigo-700 hover:bg-indigo-50"
                            >
                                <UserCheck className="h-4 w-4" />
                            </Button>
                        )}
                        {row.original.status === 'APPROVED' && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleCloseSession(row.original)}
                                disabled={(isClosingSession || isHandingOver) && closingCashUpId === row.original.id}
                                title="Handover Shift and Close Till Session"
                                className="h-8 w-8 p-0 text-purple-700 hover:bg-purple-50"
                            >
                                <ArrowLeftRight className="h-4 w-4" />
                            </Button>
                        )}
                        {isDraft && canDelete && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setSelectedItem(row.original);
                                    setIsDeleteOpen(true);
                                }}
                                className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                            >
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<CashUpDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    const { mutate: removeCashUp } = useRemoveCashUp();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeCashUp(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    toast.success('Cash up deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-4">
                <div className="text-lg font-bold">Cash-Up</div>
                <DataTable
                    query={query}
                    data={cashUps?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search cash ups..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="!max-w-sm"
                            />
                            <FilterActionButtons
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                        {canManage && (
                            <Button onClick={onAddData} className="flex items-center gap-2">
                                <Plus className="h-4 w-4" />
                                New Cash Up
                            </Button>
                        )}
                    </div>
                </DataTable>

                <CashUpForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                <CashUpViewDialog data={viewData} onClose={() => setViewData(null)} />

                <CashUpDecisionDialog open={!!decisionData} data={decisionData} onClose={() => setDecisionData(null)} />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete this cash up?`}
                    onConfirm={handleDelete}
                />
            </div>
        </PageLoader>
    );
};

export default CashUpList;
