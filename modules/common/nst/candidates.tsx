import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Box, Plus, QrCode } from 'lucide-react';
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
import { DispositionCandidate, useGetDispositionCandidates, NST_DISPOSITION_TYPES } from '@/api-queries/nst';
import NSTForm from './nst-form';
import { useDebtorList } from '@/api-queries/debtor';

const NSTCandidates = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const currencySymbol = 'R';

    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const [filters, setFilters] = useState<{ search: string; dispositionType: string }>({
        search: '',
        dispositionType: '',
    });
    const [appliedFilters, setAppliedFilters] = useState(filters);
    const [selectedCandidate, setSelectedCandidate] = useState<DispositionCandidate | null>(null);
    const [open, setOpen] = useState(false);

    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;

    const query = useGetDispositionCandidates({
        maxDays: 90,
        ...(appliedFilters?.dispositionType ? { dispositionType: appliedFilters.dispositionType as any } : {}),
    });

    const { data, isLoading } = query;
    const candidates = useMemo(() => data?.data || [], [data?.data]);
    const totalRowCount = candidates.length;

    const filtered = useMemo(() => {
        let list = candidates;
        if (appliedFilters?.search) {
            list = list.filter(
                (c) =>
                    (c.description || '').toLowerCase().includes(appliedFilters.search.toLowerCase()) ||
                    (c.itemCode || '').toLowerCase().includes(appliedFilters.search.toLowerCase()),
            );
        }
        return list;
    }, [candidates, appliedFilters?.search]);

    const columns: ColumnDef<DispositionCandidate>[] = [
        {
            accessorKey: 'stock',
            header: (data) => <TableHeaderToggle {...data}>Product</TableHeaderToggle>,
            cell: ({ row }) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Box className="!h-4 !w-4" />
                        {row.original.description || row.original.CompanyStockDetail?.description || 'N/A'}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <QrCode className="!h-3 !w-3" /> {row.original.itemCode || row.original.CompanyStockDetail?.itemCode || 'N/A'}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'expiryDate',
            header: 'Expiry',
            cell: ({ row }) => (
                <div>{row.original.expiryDate ? moment(row.original.expiryDate).format('DD MMM, YY') : 'N/A'}</div>
            ),
        },
        {
            accessorKey: 'batchNumber',
            header: 'Batch',
            cell: ({ row }) => <div>{row.original.batchNumber || 'N/A'}</div>,
        },
        {
            accessorKey: 'availableStock',
            header: 'Available',
            cell: ({ row }) => <div className="font-semibold">{row.original.availableStock ?? 'N/A'}</div>,
        },
        {
            accessorKey: 'rule',
            header: 'Matched Rule',
            cell: ({ row }) => <div>{row.original.ruleName || 'N/A'}</div>,
        },
        {
            accessorKey: 'discountPercentage',
            header: 'Discount',
            cell: ({ row }) => <Badge className="bg-green-100 text-xs text-green-700">{row.original.discountPercentage ?? 0}%</Badge>,
        },
        {
            accessorKey: 'suggestedUnitPrice',
            header: 'Suggested Price',
            cell: ({ row }) => <div>{currencySymbol} {(row.original.suggestedUnitPrice ?? 0).toFixed(2)}</div>,
        },
        {
            accessorKey: 'marginPercentage',
            header: 'Margin',
            cell: ({ row }) => <div>{row.original.marginPercentage ?? 0}%</div>,
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center">
                    <Button
                        size="sm"
                        className="flex h-7 items-center gap-1 text-xs"
                        onClick={() => {
                            if (hasPermission(userGroupPermissions, SYSTEM_MODULES.STOCK.MAINTENANCE.NST_MANAGEMENT.WORKSPACE.code, [SYSTEM_PERMISSIONS.CREATE])) {
                                setSelectedCandidate(row.original);
                                setOpen(true);
                            } else {
                                setIsPermissionDeniedOpen(true);
                            }
                        }}
                    >
                        <Plus className="h-3 w-3" /> Allocate
                    </Button>
                </div>
            ),
        },
    ];

    const applyFilters = () => setAppliedFilters(filters);
    const clearFilters = () => {
        const cleared = { search: '', dispositionType: '' };
        setFilters(cleared);
        setAppliedFilters(cleared);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <div className="text-lg font-bold">NST Discount Recommendations</div>

                <DataTable
                    query={query}
                    data={filtered}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search product..."
                                value={filters.search}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                className="!max-w-sm"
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
                                showClearButton={!!appliedFilters.search || !!appliedFilters.dispositionType}
                            />
                        </div>
                    </div>
                </DataTable>
            </div>

            {open && (
                <NSTForm
                    open={open}
                    onClose={() => {
                        setOpen(false);
                        setSelectedCandidate(null);
                    }}
                    companyDebtorId={undefined}
                    preselectedCandidate={selectedCandidate}
                    candidateMode
                />
            )}

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to create NST allocations." }}
            />
        </PageLoader>
    );
};

export default NSTCandidates;
