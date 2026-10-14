import { useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Box, Plus, QrCode, ShieldCheck, XCircle, PackageX, Truck, FileText, UserCheck, Printer } from 'lucide-react';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { Input } from '@/components/ui/input';
import SelectPopover from '@/components/select-popover';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import moment from 'moment';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import {
    StockDisposition,
    useGetStockDispositions,
    NST_APPROVAL_STATUSES,
    NST_DISPOSITION_TYPES,
    NSTListFilters,
    NSTStatus,
} from '@/api-queries/nst';
import NSTForm from './nst-form';
import NSTLabelDialog from './nst-label-dialog';
import NSTActionsDialog, { NSTActionType } from './nst-actions';
import { useDebtorList } from '@/api-queries/debtor';

const statusColor: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-700',
    DRAFT: 'bg-amber-100 text-amber-700',
    PENDING_APPROVAL: 'bg-amber-100 text-amber-700',
    APPROVED: 'bg-emerald-100 text-emerald-700',
    REJECTED: 'bg-red-100 text-red-700',
    CANCELLED: 'bg-gray-200 text-gray-600',
    WRITTEN_OFF: 'bg-purple-100 text-purple-700',
    RETURNED: 'bg-yellow-100 text-yellow-700',
    SOLD: 'bg-teal-100 text-teal-700',
    SOLD_OUT: 'bg-slate-200 text-slate-700',
};

// Spec vocabulary: DRAFT / PENDING_APPROVAL read as "Approval Pending" (actions disabled),
// ACTIVE / APPROVED read as "Ready for Sale", SOLD_OUT as "Sold Out" (Sell hidden).
const statusLabel = (s?: string): string => {
    switch (s) {
        case 'DRAFT':
        case 'PENDING_APPROVAL':
            return 'Approval Pending';
        case 'ACTIVE':
        case 'APPROVED':
            return 'Ready for Sale';
        case 'SOLD_OUT':
            return 'Sold Out';
        default:
            return (s || '').replace(/_/g, ' ');
    }
};

// The status filter shows one option per user-facing label. DRAFT/PENDING_APPROVAL both map
// to "Approval Pending" and ACTIVE/APPROVED both map to "Ready for Sale", so we keep a single
// canonical value per label to avoid duplicate entries. Canonical values are listed first.
const STATUS_FILTER_OPTIONS = [
    'PENDING_APPROVAL',
    'ACTIVE',
    'DRAFT',
    'APPROVED',
    'CANCELLED',
    'WRITTEN_OFF',
    'RETURNED',
    'SOLD',
    'SOLD_OUT',
].reduce<{ value: string; label: string }[]>((acc, status) => {
    const label = statusLabel(status);
    if (!acc.some((option) => option.label === label)) acc.push({ value: status, label });
    return acc;
}, []);

/**
 * The API returns decimals as strings (e.g. "5.000", "100.0000").
 * Convert safely to a number so arithmetic and toLocaleString work.
 */
const toNum = (value: unknown): number => {
    if (value === null || value === undefined || value === '') return 0;
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
};

const fullName = (u?: { firstName?: string | null; surname?: string | null } | null): string =>
    [u?.firstName, u?.surname].filter(Boolean).join(' ').trim();

const NSTIndex = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const currencySymbol = useMemo(() => 'R', []);
    const router = useRouter();

    // Deep link used by the sidebar: /processing/nst?filter=pending opens the pending
    // approvals queue. Non-NEXT transition via the Array. await-config guard to make
    // initial applied filter match the link the user clicked.
    const isPendingView = router.query.filter === 'pending';

    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const [filters, setFilters] = useState<NSTListFilters>(
        isPendingView
            ? { search: '', status: 'PENDING_APPROVAL', dispositionType: '', approvalStatus: 'PENDING' }
            : { search: '', status: '', dispositionType: '' },
    );
    // A blank store means company/DC stock; a store user must not name another store.
    const [storeFilter, setStoreFilter] = useState<string>('');
    const [appliedFilters, setAppliedFilters] = useState<NSTListFilters>(filters);

    const [open, setOpen] = useState(false);
    const [selectedDisposition, setSelectedDisposition] = useState<StockDisposition | null>(null);
    const [actionType, setActionType] = useState<NSTActionType>('APPROVE');
    const [labelDisposition, setLabelDisposition] = useState<StockDisposition | null>(null);

    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;

    const query = useGetStockDispositions({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters.search } : {}),
        ...(appliedFilters?.status ? { status: appliedFilters.status } : {}),
        ...(appliedFilters?.dispositionType ? { dispositionType: appliedFilters.dispositionType as any } : {}),
        ...(appliedFilters?.approvalStatus ? { approvalStatus: appliedFilters.approvalStatus } : {}),
        ...(storeFilter ? { companyDebtorId: storeFilter } : {}),
        ...(appliedFilters?.warehouseId ? { warehouseId: appliedFilters.warehouseId } : {}),
        ...(appliedFilters?.companyStockInventoryId
            ? { companyStockInventoryId: appliedFilters.companyStockInventoryId }
            : {}),
        ...(appliedFilters?.expiryFrom ? { expiryAfter: appliedFilters.expiryFrom } : {}),
        ...(appliedFilters?.expiryTo ? { expiryBefore: appliedFilters.expiryTo } : {}),
        ...(appliedFilters?.dateFrom ? { dateFrom: appliedFilters.dateFrom } : {}),
        ...(appliedFilters?.dateTo ? { dateTo: appliedFilters.dateTo } : {}),
    });

    const { data, isLoading } = query;
    const totalRowCount = data?.data?.count || 0;
    const dispositions = useMemo(() => data?.data?.rows || [], [data?.data?.rows]);

    const runAction = (disposition: StockDisposition, action: NSTActionType) => {
        setSelectedDisposition(disposition);
        setActionType(action);
    };

    const columns: ColumnDef<StockDisposition>[] = [
        {
            accessorKey: 'stock',
            header: (data) => <TableHeaderToggle {...data}>NST Item</TableHeaderToggle>,
            cell: ({ row }) => {
                // API key is `stockDetail` (previously `CompanyStockDetail`)
                const name = row?.original?.stockDetail?.description || 'N/A';
                const itemCode = row?.original?.stockDetail?.itemCode || 'N/A';
                const dispositionNumber = row?.original?.dispositionNumber;
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Box className="!h-4 !w-4" />
                            {name}
                        </div>
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                            <QrCode className="!h-3 !w-3" /> {itemCode}
                        </div>
                        {dispositionNumber ? (
                            <div className="text-muted-foreground text-xs">{dispositionNumber}</div>
                        ) : null}
                    </div>
                );
            },
        },
        {
            accessorKey: 'dispositionType',
            header: 'Type',
            cell: ({ row }) => (
                <div className="space-y-1">
                    <Badge variant="outline" className="text-xs">
                        {(row.original.dispositionType || '').replace(/_/g, ' ')}
                    </Badge>
                    {row.original.sourceType ? (
                        <div className="text-muted-foreground text-xs">
                            {row.original.sourceType.replace(/_/g, ' ')}
                        </div>
                    ) : null}
                </div>
            ),
        },
        {
            accessorKey: 'quantity',
            header: 'Quantities',
            cell: ({ row }) => {
                const d = row.original;
                const writtenOff = toNum(d.writtenOffQuantity);
                const returned = toNum(d.returnedQuantity);
                return (
                    <div className="space-y-1">
                        <div>Allocated: {toNum(d.allocatedQuantity)}</div>
                        <div>Remaining: {toNum(d.remainingQuantity)}</div>
                        <div>Sold: {toNum(d.soldQuantity)}</div>
                        {writtenOff > 0 ? <div>Written off: {writtenOff}</div> : null}
                        {returned > 0 ? <div>Returned: {returned}</div> : null}
                    </div>
                );
            },
        },
        {
            accessorKey: 'values',
            header: 'Values',
            cell: ({ row }) => {
                const d = row.original;
                // All pricing is backend-calculated; the screen only displays what the
                // allocation echoes (no front-end discount arithmetic).
                const originalPrice = toNum(d.originalUnitPrice);
                const discountedPrice = toNum(d.discountedUnitPrice);
                const unitCost = toNum(d.originalUnitCost);
                const discountValue = toNum(d.discountValue);

                const fmt = (n: number) => n.toLocaleString(undefined, { minimumFractionDigits: 2 });
                const dash = <span className="text-muted-foreground">—</span>;
                const line = (label: string, n: number) => (
                    <div>
                        {label}: {n > 0 ? `${currencySymbol} ${fmt(n)}` : dash}
                    </div>
                );

                return (
                    <div className="space-y-1">
                        {line('Original price', originalPrice)}
                        {line('Discounted price', discountedPrice)}
                        {discountValue > 0 ? (
                            <div>
                                Discount:{' '}
                                <span className="font-medium text-green-600">
                                    {d.discountType === 'PERCENTAGE'
                                        ? `${discountValue}%`
                                        : `${currencySymbol} ${fmt(discountValue)}`}
                                </span>
                            </div>
                        ) : null}
                        {line('Cost', unitCost)}
                    </div>
                );
            },
        },
        {
            accessorKey: 'detail',
            header: 'Detail',
            cell: ({ row }) => {
                const d = row.original;
                const photos = d.photoUrls || [];
                // API key is `rule` (previously `Rule`)
                const ruleName = d.rule?.name || d.stockDispositionRuleName || 'N/A';
                return (
                    <div className="w-[220px] max-w-[220px] min-w-0 space-y-1">
                        {ruleName !== 'N/A' ? (
                            <div className="flex min-w-0 items-start gap-1 text-xs">
                                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-blue-500" />
                                <span className="min-w-0 [overflow-wrap:anywhere] whitespace-normal">{ruleName}</span>
                            </div>
                        ) : null}
                        {d.reason ? (
                            <div className="text-muted-foreground text-xs [overflow-wrap:anywhere] whitespace-normal">
                                Reason: {d.reason}
                            </div>
                        ) : null}
                        {d.batchNumber || d.expiryDate ? (
                            <div className="text-muted-foreground text-xs [overflow-wrap:anywhere] whitespace-normal">
                                {d.batchNumber ? `Batch: ${d.batchNumber}` : ''}
                                {d.batchNumber && d.expiryDate ? ' · ' : ''}
                                {d.expiryDate ? `Expiry: ${moment(d.expiryDate).format('DD MMM, YY')}` : ''}
                            </div>
                        ) : null}
                        {photos.length ? (
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    className="relative h-8 w-8 overflow-hidden rounded-md border"
                                    title={photos[0]}
                                    onClick={() => window.open(photos[0], '_blank')}
                                >
                                    <img src={photos[0]} alt="NST" className="h-full w-full object-cover" />
                                </button>
                                {photos.slice(1, 4).map((url, i) => (
                                    <button
                                        key={i}
                                        type="button"
                                        className="relative h-8 w-8 overflow-hidden rounded-md border"
                                        title={url}
                                        onClick={() => window.open(url, '_blank')}
                                    >
                                        <img src={url} alt="NST" className="h-full w-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        ) : null}
                    </div>
                );
            },
        },
        {
            accessorKey: 'approval',
            header: 'Approval',
            cell: ({ row }) => {
                const d = row.original;
                if (d.status === 'PENDING_APPROVAL' || (d.status === 'DRAFT' && d.approvalStatus === 'PENDING'))
                    return <Badge className="bg-amber-100 text-xs text-amber-700">Approval required</Badge>;

                // `approvedBy` is now a user id; the readable name lives in `approvedByUser`
                const approverName = fullName(d.approvedByUser);
                if (approverName || d.approvedBy || d.approvedAt) {
                    return (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1 text-xs">
                                <UserCheck className="h-3 w-3 text-green-600" />
                                {approverName || 'Approved'}
                            </div>
                            {d.approvalStatus ? (
                                <div className="text-muted-foreground text-xs">{d.approvalStatus}</div>
                            ) : null}
                            {d.approvedAt ? (
                                <div className="text-muted-foreground text-xs">
                                    {moment(d.approvedAt).format('DD MMM, YY HH:mm')}
                                </div>
                            ) : null}
                        </div>
                    );
                }
                return <div className="text-muted-foreground text-xs">—</div>;
            },
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => {
                const s = row.original.status as NSTStatus;
                return <Badge className={`${statusColor[s] || 'bg-gray-100'} text-xs`}>{statusLabel(s)}</Badge>;
            },
        },
        {
            accessorKey: 'createdAt',
            header: 'Created',
            cell: ({ row }) => {
                const creator = fullName(row.original.createdByUser);
                return (
                    <div className="space-y-1">
                        <div>
                            {row.original.createdAt ? moment(row.original.createdAt).format('DD MMM, YY') : 'N/A'}
                        </div>
                        {creator ? <div className="text-muted-foreground text-xs">{creator}</div> : null}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    {row.original.status === 'PENDING_APPROVAL' ||
                    (row.original.status === 'DRAFT' && row.original.approvalStatus === 'PENDING') ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Approve"
                            onClick={() => runAction(row.original, 'APPROVE')}
                        >
                            <ShieldCheck className="h-4 w-4 text-green-600" />
                        </Button>
                    ) : null}
                    {row.original.status === 'ACTIVE' ? (
                        <>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Cancel"
                                onClick={() => runAction(row.original, 'CANCEL')}
                            >
                                <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Write-off"
                                onClick={() => runAction(row.original, 'WRITE_OFF')}
                            >
                                <PackageX className="h-4 w-4 text-purple-600" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0"
                                title="Return to supplier"
                                onClick={() => runAction(row.original, 'RETURN')}
                            >
                                <Truck className="h-4 w-4 text-yellow-600" />
                            </Button>
                        </>
                    ) : null}
                    {['APPROVED', 'ACTIVE', 'SOLD', 'SOLD_OUT'].includes(row.original.status) ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="Print NST label"
                            onClick={() => setLabelDisposition(row.original)}
                        >
                            <Printer className="h-4 w-4 text-blue-600" />
                        </Button>
                    ) : null}
                    {['APPROVED', 'ACTIVE'].includes(row.original.status) &&
                    (row.original.labelUrl || row.original.pdfUrl) ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0"
                            title="View label"
                            onClick={() =>
                                window.open((row.original.labelUrl || row.original.pdfUrl) as string, '_blank')
                            }
                        >
                            <FileText className="h-4 w-4 text-blue-600" />
                        </Button>
                    ) : null}
                </div>
            ),
        },
    ];

    const onAddData = () => setOpen(true);
    const onClose = () => {
        setSelectedDisposition(null);
        setOpen(false);
    };

    const applyFilters = () => setAppliedFilters(filters);
    const clearFilters = () => {
        const cleared: NSTListFilters = { search: '', status: '', dispositionType: '' };
        setFilters(cleared);
        setAppliedFilters(cleared);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <div className="text-lg font-bold">NST Allocations</div>

                <DataTable
                    query={query}
                    data={dispositions}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <SelectPopover
                                title="store"
                                selectedValue={storeFilter || null}
                                options={(debtors || []).map((d) => ({
                                    value: d?.id as string,
                                    label: `${d?.name} (${d?.accountNumber})`,
                                }))}
                                onSelect={(v) => setStoreFilter(v || '')}
                            />
                            <Input
                                placeholder="Search NST by product..."
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                className="!max-w-sm"
                            />
                            <SelectPopover
                                title="status"
                                selectedValue={filters.status || null}
                                options={STATUS_FILTER_OPTIONS}
                                onSelect={(v) => setFilters({ ...filters, status: v || '' })}
                            />
                            <SelectPopover
                                title="type"
                                selectedValue={filters.dispositionType || null}
                                options={NST_DISPOSITION_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
                                onSelect={(v) => setFilters({ ...filters, dispositionType: v || '' })}
                            />
                            <SelectPopover
                                title="approval status"
                                selectedValue={filters.approvalStatus || null}
                                options={NST_APPROVAL_STATUSES.map((s) => ({ value: s, label: s }))}
                                onSelect={(v) => setFilters({ ...filters, approvalStatus: v || '' })}
                            />
                            <Input
                                type="date"
                                value={filters.expiryFrom || ''}
                                onChange={(e) => setFilters({ ...filters, expiryFrom: e.target.value })}
                                className="!max-w-[150px]"
                            />
                            <Input
                                type="date"
                                value={filters.expiryTo || ''}
                                onChange={(e) => setFilters({ ...filters, expiryTo: e.target.value })}
                                className="!max-w-[150px]"
                            />
                            <FilterActionButtons
                                onApplyFilters={applyFilters}
                                onClearClick={clearFilters}
                                showClearButton={
                                    !!appliedFilters.search ||
                                    !!appliedFilters.status ||
                                    !!appliedFilters.dispositionType ||
                                    !!appliedFilters.approvalStatus ||
                                    !!appliedFilters.expiryFrom ||
                                    !!appliedFilters.expiryTo
                                }
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                onClick={() => {
                                    if (
                                        hasPermission(
                                            userGroupPermissions,
                                            SYSTEM_MODULES.STOCK.MAINTENANCE.NST_MANAGEMENT.WORKSPACE.code,
                                            [SYSTEM_PERMISSIONS.CREATE],
                                        )
                                    ) {
                                        onAddData();
                                    } else {
                                        setIsPermissionDeniedOpen(true);
                                    }
                                }}
                                className="flex items-center gap-2"
                            >
                                <Plus className="h-4 w-4" />
                                New
                            </Button>
                        </div>
                    </div>
                </DataTable>
            </div>

            {open && <NSTForm open={open} onClose={onClose} />}

            <NSTLabelDialog disposition={labelDisposition} onClose={() => setLabelDisposition(null)} />

            <NSTActionsDialog
                open={!!selectedDisposition}
                onClose={() => setSelectedDisposition(null)}
                disposition={selectedDisposition}
                action={actionType}
            />

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to manage NST allocations." }}
            />
        </PageLoader>
    );
};

export default NSTIndex;
