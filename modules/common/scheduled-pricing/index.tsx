import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, XCircle, Clock } from 'lucide-react';
import SchedulePricingDialog from './schedule-pricing-dialog';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    useGetScheduledPricings,
    ScheduledPricingFilterProps,
    ScheduledPricingDetails,
    useCancelScheduledPricing,
    isAppliedScheduleStatus,
    isPendingScheduleStatus,
} from '@/api-queries/scheduled-pricing';
import { toast } from 'sonner';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { Badge } from '@/components/ui/badge';
import ConfirmDialog from '@/components/confirm-dialog';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { isApprovalRequiredError, useApprovalRequired } from '@/hooks/use-approval-required';
import moment from 'moment';

const ScheduleStatusBadge = ({ status }: { status?: string }) => {
    const variant = isPendingScheduleStatus(status)
        ? 'default'
        : isAppliedScheduleStatus(status)
          ? 'outline'
          : status === 'CANCELLED' || status === 'FAILED'
            ? 'destructive'
            : 'secondary';
    return (
        <Badge variant={variant} className="text-xs">
            {status || 'N/A'}
        </Badge>
    );
};

const ScheduledPricing = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const [open, setOpen] = useState(false);
    const [cancelItem, setCancelItem] = useState<ScheduledPricingDetails | null>(null);
    const [isCancelOpen, setIsCancelOpen] = useState(false);
    const approval = useApprovalRequired();
    const pendingCancelRef = useRef<{ pricingId: string; reason?: string } | null>(null);

    const initialFilters: ScheduledPricingFilterProps = {
        search: '',
        scheduleStatus: 'SCHEDULED',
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
    } = useTableFilters<ScheduledPricingFilterProps>(initialFilters);

    const query = useGetScheduledPricings({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        scheduleStatus: appliedFilters?.scheduleStatus || 'SCHEDULED',
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });

    const { data, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;
    const scheduledList = data?.data?.rows || [];

    const { mutateAsync: cancelPricing } = useCancelScheduledPricing();

    const columns: ColumnDef<ScheduledPricingDetails>[] = [
        {
            accessorKey: 'stockName',
            header: 'Stock Item',
            cell: ({ row }) => {
                const stock = row.original?.CompanyStockDetail;
                return (
                    <div>
                        <div className="font-medium">{stock?.description || 'N/A'}</div>
                        <div className="text-xs text-muted-foreground">{stock?.itemCode || ''}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'pricingType',
            header: 'Pricing Type',
            cell: ({ row }) => row.original?.CompanyStockPricing?.CompanyStockPricingType?.name || 'N/A',
        },
        {
            accessorKey: 'scheduledPriceExclusive',
            header: 'Scheduled Price (Excl.)',
            cell: ({ row }) => (
                <div className="text-right">
                    {Number(
                        row.original.scheduledPriceExclusive ?? row.original.priceExclusive ?? 0,
                    ).toFixed(2)}
                </div>
            ),
        },
        {
            accessorKey: 'scheduledPriceInclusive',
            header: 'Scheduled Price (Incl.)',
            cell: ({ row }) => (
                <div className="text-right">
                    {Number(
                        row.original.scheduledPriceInclusive ?? row.original.priceInclusive ?? 0,
                    ).toFixed(2)}
                </div>
            ),
        },
        {
            accessorKey: 'scheduledEffectiveAt',
            header: 'Effective Date',
            cell: ({ row }) => {
                const value = row.original.scheduledEffectiveAt ?? row.original.effectiveAt;
                return value ? moment(value).format('DD MMM YYYY HH:mm') : 'N/A';
            },
        },
        {
            accessorKey: 'scheduleStatus',
            header: 'Status',
            cell: ({ row }) => <ScheduleStatusBadge status={row.original.scheduleStatus} />,
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => {
                const isScheduled = isPendingScheduleStatus(row.original.scheduleStatus);
                return (
                    <div className="flex items-center justify-center">
                        {isScheduled && (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                                onClick={(e) => {
                                    if (
                                        hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.SCHEDULED_PRICING.code, [
                                            SYSTEM_PERMISSIONS.DELETE,
                                        ])
                                    ) {
                                        e.preventDefault();
                                        setCancelItem(row.original);
                                        setIsCancelOpen(true);
                                    } else {
                                        setIsPermissionDeniedOpen(true);
                                    }
                                }}
                            >
                                <XCircle className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    const onClose = () => setOpen(false);

    const performCancel = async (
        payload: { pricingId: string; reason?: string },
        approvalToken?: string,
    ) => {
        try {
            const res = await cancelPricing({ ...payload, approvalToken });
            if (!res?.success) {
                toast.error(res?.message || 'Failed to cancel scheduled pricing');
                return;
            }
            toast.success('Scheduled pricing cancelled');
            pendingCancelRef.current = null;
            approval.closeApproval();
            setCancelItem(null);
            setIsCancelOpen(false);
        } catch (error: any) {
            const info = isApprovalRequiredError(error);
            if (info) {
                pendingCancelRef.current = payload;
                approval.setApproval({ ...info, actionLabel: 'Cancel Scheduled Price' });
                return;
            }
            toast.error(
                error?.response?.status === 403
                    ? 'Access denied: you cannot cancel scheduled prices.'
                    : error?.response?.data?.message ||
                          error?.response?.data?.error ||
                          'Failed to cancel scheduled pricing',
            );
        }
    };

    const handleCancel = () => {
        if (!cancelItem) return;
        void performCancel({ pricingId: cancelItem.pricingId, reason: 'Manual cancellation' });
    };

    const handleApproved = (token: string) => {
        const pending = pendingCancelRef.current;
        approval.closeApproval();
        if (pending) void performCancel(pending, token);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => clearFilters();
    const handleApplyFilters = () => handleFilters(filters);
    const onClosePermissionDenied = () => setIsPermissionDeniedOpen(false);

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-4">
                <div className="text-lg font-bold">Scheduled Pricing</div>
                <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    Schedule price changes that apply automatically at a future date.
                </div>

                <DataTable
                    query={query}
                    data={scheduledList}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by stock item..."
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

                        <Button
                            onClick={() => {
                                if (
                                    hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.SCHEDULED_PRICING.code, [
                                        SYSTEM_PERMISSIONS.CREATE,
                                    ])
                                ) {
                                    setOpen(true);
                                } else {
                                    setIsPermissionDeniedOpen(true);
                                }
                            }}
                            className="flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Schedule Price
                        </Button>
                    </div>
                </DataTable>

                {open && <SchedulePricingDialog open={open} onClose={onClose} />}

                <ConfirmDialog
                    open={isCancelOpen}
                    setOpen={setIsCancelOpen}
                    title="Cancel scheduled price?"
                    description={`This will cancel the scheduled price change for "${cancelItem?.CompanyStockDetail?.description || 'this stock item'}" effective ${cancelItem?.effectiveAt ? moment(cancelItem.effectiveAt).format('DD MMM YYYY') : ''}.`}
                    confirmBtnTitle="Cancel Price"
                    onConfirm={handleCancel}
                />

                <ApprovalDialog
                    open={approval.openApproval}
                    onClose={approval.closeApproval}
                    approvalRequestId={approval.approval?.approvalRequestId}
                    approvals={approval.approval?.approvals}
                    allowedMethods={approval.approval?.allowedMethods}
                    actionLabel={approval.approval?.actionLabel || 'Cancel Scheduled Price'}
                    approverGroupName={approval.approval?.approverGroupName}
                    scopeLabel={approval.approval?.scopeLabel}
                    onApproved={handleApproved}
                />
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={onClosePermissionDenied}
                options={{ description: "You don't have access to scheduled pricing." }}
            />
        </PageLoader>
    );
};

export default ScheduledPricing;
