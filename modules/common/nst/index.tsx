import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Box, Plus, QrCode, ShieldCheck, XCircle, PackageX, Truck, FileText, UserCheck } from 'lucide-react';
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
    NST_DISPOSITION_TYPES,
    NSTStatus,
} from '@/api-queries/nst';
import NSTForm from './nst-form';
import NSTActionsDialog, { NSTActionType } from './nst-actions';
import { useDebtorList } from '@/api-queries/debtor';

const statusColor: Record<string, string> = {
    ACTIVE: 'bg-green-100 text-green-700',
    PENDING_APPROVAL: 'bg-amber-100 text-amber-700',
    APPROVED: 'bg-blue-100 text-blue-700',
    REJECTED: 'bg-red-100 text-red-700',
    CANCELLED: 'bg-gray-200 text-gray-600',
    WRITTEN_OFF: 'bg-purple-100 text-purple-700',
    RETURNED: 'bg-yellow-100 text-yellow-700',
    SOLD: 'bg-teal-100 text-teal-700',
};

const NSTIndex = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const currencySymbol = useMemo(() => 'R', []);

    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const [filters, setFilters] = useState<{ search: string; status: string; dispositionType: string }>({
        search: '',
        status: '',
        dispositionType: '',
    });
    const [appliedFilters, setAppliedFilters] = useState(filters);

    const [open, setOpen] = useState(false);
    const [selectedDisposition, setSelectedDisposition] = useState<StockDisposition | null>(null);
    const [actionType, setActionType] = useState<NSTActionType>('APPROVE');

    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;

    const query = useGetStockDispositions({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters.search } : {}),
        ...(appliedFilters?.status ? { status: appliedFilters.status } : {}),
        ...(appliedFilters?.dispositionType ? { dispositionType: appliedFilters.dispositionType as any } : {}),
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
                const name = row?.original?.CompanyStockDetail?.description || 'N/A';
                const itemCode = row?.original?.CompanyStockDetail?.itemCode || 'N/A';
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Box className="!h-4 !w-4" />
                            {name}
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <QrCode className="!h-3 !w-3" /> {itemCode}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'dispositionType',
            header: 'Type',
            cell: ({ row }) => (
                <Badge variant="outline" className="text-xs">
                    {row.original.dispositionType.replace(/_/g, ' ')}
                </Badge>
            ),
        },
        {
            accessorKey: 'quantity',
            header: 'Quantities',
            cell: ({ row }) => (
                <div className="space-y-1">
                    <div>Allocated: {row.original.allocatedQuantity ?? 0}</div>
                    <div>Remaining: {row.original.remainingQuantity ?? 0}</div>
                    <div>Sold: {row.original.soldQuantity ?? 0}</div>
                </div>
            ),
        },
        {
            accessorKey: 'values',
            header: 'Values',
            cell: ({ row }) => {
                const d = row.original;
                const discount = d.discountPercentage ?? 0;
                const finalPrice =
                    d.unitPrice != null ? d.unitPrice : d.originalValue != null ? (d.originalValue / (d.allocatedQuantity || 1)) * (1 - discount / 100) : undefined;
                const originalPrice = d.unitPrice != null && discount > 0 ? d.unitPrice / (1 - discount / 100) : d.originalValue && d.allocatedQuantity ? d.originalValue / d.allocatedQuantity : undefined;
                return (
                    <div className="space-y-1">
                        <div>
                            Original: {currencySymbol} {(originalPrice ?? (d.originalValue ?? 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                        {discount > 0 ? (
                            <div>
                                Discount: <span className="font-medium text-green-600">{discount}%</span>
                            </div>
                        ) : null}
                        {finalPrice != null ? (
                            <div>
                                Final Price: {currencySymbol} {finalPrice.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>
                        ) : null}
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
                const ruleName = d.Rule?.name || d.stockDispositionRuleName || 'N/A';
                return (
                    <div className="max-w-[220px] space-y-1">
                        {ruleName !== 'N/A' ? (
                            <div className="flex items-center gap-1 text-xs">
                                <ShieldCheck className="h-3 w-3 text-blue-500" />
                                <span className="truncate">{ruleName}</span>
                            </div>
                        ) : null}
                        {d.reason ? <div className="break-words text-xs text-muted-foreground">Reason: {d.reason}</div> : null}
                        {d.batchNumber || d.expiryDate ? (
                            <div className="text-xs text-muted-foreground">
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
                if (d.status === 'PENDING_APPROVAL') return <Badge className="bg-amber-100 text-xs text-amber-700">Approval required</Badge>;
                if (d.approvedBy || d.approvedAt) {
                    return (
                        <div className="space-y-1">
                            <div className="flex items-center gap-1 text-xs">
                                <UserCheck className="h-3 w-3 text-green-600" />
                                {d.approvedBy || 'Approved'}
                            </div>
                            {d.approvedAt ? (
                                <div className="text-xs text-muted-foreground">{moment(d.approvedAt).format('DD MMM, YY HH:mm')}</div>
                            ) : null}
                        </div>
                    );
                }
                return <div className="text-xs text-muted-foreground">—</div>;
            },
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => {
                const s = row.original.status as NSTStatus;
                return <Badge className={`${statusColor[s] || 'bg-gray-100'} text-xs`}>{s.replace(/_/g, ' ')}</Badge>;
            },
        },
        {
            accessorKey: 'createdAt',
            header: 'Created',
            cell: ({ row }) => (
                <div>{row.original.createdAt ? moment(row.original.createdAt).format('DD MMM, YY') : 'N/A'}</div>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    {row.original.status === 'PENDING_APPROVAL' ? (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Approve" onClick={() => runAction(row.original, 'APPROVE')}>
                            <ShieldCheck className="h-4 w-4 text-green-600" />
                        </Button>
                    ) : null}
                    {row.original.status === 'ACTIVE' ? (
                        <>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Cancel" onClick={() => runAction(row.original, 'CANCEL')}>
                                <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Write-off" onClick={() => runAction(row.original, 'WRITE_OFF')}>
                                <PackageX className="h-4 w-4 text-purple-600" />
                            </Button>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Return to supplier" onClick={() => runAction(row.original, 'RETURN')}>
                                <Truck className="h-4 w-4 text-yellow-600" />
                            </Button>
                        </>
                    ) : null}
                    {['APPROVED', 'ACTIVE'].includes(row.original.status) && (row.original.labelUrl || row.original.pdfUrl) ? (
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="View label" onClick={() => window.open((row.original.labelUrl || row.original.pdfUrl) as string, '_blank')}>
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
        const cleared = { search: '', status: '', dispositionType: '' };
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
                                options={['ACTIVE', 'PENDING_APPROVAL', 'APPROVED', 'CANCELLED', 'WRITTEN_OFF', 'RETURNED', 'SOLD'].map((s) => ({ value: s, label: s.replace(/_/g, ' ') }))}
                                onSelect={(v) => setFilters({ ...filters, status: v || '' })}
                            />
                            <SelectPopover
                                title="type"
                                selectedValue={filters.dispositionType || null}
                                options={NST_DISPOSITION_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
                                onSelect={(v) => setFilters({ ...filters, dispositionType: v || '' })}
                            />
                            <FilterActionButtons
                                onApplyFilters={applyFilters}
                                onClearClick={clearFilters}
                                showClearButton={!!appliedFilters.search || !!appliedFilters.status || !!appliedFilters.dispositionType}
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <Button
                                onClick={() => {
                                    if (hasPermission(userGroupPermissions, SYSTEM_MODULES.STOCK.MAINTENANCE.NST_MANAGEMENT.WORKSPACE.code, [SYSTEM_PERMISSIONS.CREATE])) {
                                        onAddData();
                                    } else {
                                        setIsPermissionDeniedOpen(true);
                                    }
                                }}
                                className="flex items-center gap-2"
                            >
                                <Plus className="h-4 w-4" />
                                New NST
                            </Button>
                        </div>
                    </div>
                </DataTable>
            </div>

            {open && <NSTForm open={open} onClose={onClose} />}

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
