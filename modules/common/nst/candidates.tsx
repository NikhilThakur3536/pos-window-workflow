import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { Box, Eye, Plus, QrCode } from 'lucide-react';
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
    candidateAvailable,
    candidateBatchNumber,
    candidateDiscountedPrice,
    candidateDiscountPct,
    candidateExistingAllocation,
    candidateHasStock,
    candidateInventoryId,
    candidateRuleName,
    candidateStockDetail,
    nstIsActive,
    DispositionCandidate,
    StockDisposition,
    useGetActiveNSTAllocations,
    useGetDispositionCandidates,
    NST_DISPOSITION_TYPES,
} from '@/api-queries/nst';
import NSTForm from './nst-form';
import NSTExistingAllocationsDialog from './nst-existing-allocations-dialog';
import { useDebtorList } from '@/api-queries/debtor';

const NSTCandidates = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const currencySymbol = 'R';

    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const [filters, setFilters] = useState<{
        search: string;
        dispositionType: string;
        companyDebtorId: string;
        maxDays: string;
    }>({
        search: '',
        dispositionType: '',
        companyDebtorId: '',
        // Automatic candidate lookups run on a 30 day window per the NST spec.
        maxDays: '30',
    });
    const [appliedFilters, setAppliedFilters] = useState(filters);
    const [selectedCandidate, setSelectedCandidate] = useState<DispositionCandidate | null>(null);
    const [open, setOpen] = useState(false);
    // Batch whose existing allocations the user asked to see.
    const [viewAllocationsFor, setViewAllocationsFor] = useState<DispositionCandidate | null>(null);
    // True when the form was opened on a batch that already has an allocation.
    const [isAllocateMore, setIsAllocateMore] = useState(false);

    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;

    // Omit companyDebtorId for company-level inventory, otherwise scope to the store.
    const query = useGetDispositionCandidates({
        maxDays: Number(appliedFilters.maxDays) || 30,
        ...(appliedFilters?.companyDebtorId ? { companyDebtorId: appliedFilters.companyDebtorId } : {}),
        ...(appliedFilters?.dispositionType ? { dispositionType: appliedFilters.dispositionType as any } : {}),
    });

    // Single list call so the action column knows whether the batch is already allocated.
    const activeAllocations = useGetActiveNSTAllocations(appliedFilters?.companyDebtorId || undefined);

    const { data, isLoading } = query;
    const candidates = useMemo(() => data?.data || [], [data?.data]);

    // Batch inventory id -> its ACTIVE allocations, so the row can offer View / Allocate More.
    const allocationsByInventory = useMemo(() => {
        const map = new Map<string, StockDisposition[]>();
        (activeAllocations?.data?.data?.rows || []).forEach((d) => {
            if (!d?.companyStockInventoryId || !nstIsActive(d)) return;
            const list = map.get(d.companyStockInventoryId) || [];
            list.push(d);
            map.set(d.companyStockInventoryId, list);
        });
        return map;
    }, [activeAllocations?.data?.data?.rows]);

    const allocationsForCandidate = useCallback(
        (c: DispositionCandidate): StockDisposition[] => {
            const fromList = allocationsByInventory.get(candidateInventoryId(c)) || [];
            if (fromList.length) return fromList;
            // The candidate row may echo its own allocation; used when the list call is
            // still in flight so the first paint is not a blind "Allocate".
            const echoed = candidateExistingAllocation(c);
            return echoed && nstIsActive(echoed) ? [echoed as StockDisposition] : [];
        },
        [allocationsByInventory],
    );

    // A batch with nothing left to allocate is never actionable, and the candidates
    // endpoint stops returning it once everything is allocated.
    const visibleCandidates = useMemo(() => candidates.filter((c) => candidateHasStock(c)), [candidates]);
    const totalRowCount = visibleCandidates.length;

    const filtered = useMemo(() => {
        let list = visibleCandidates;
        if (appliedFilters?.search) {
            const needle = appliedFilters.search.toLowerCase();
            list = list.filter((c) => {
                const detail = candidateStockDetail(c);
                return (
                    (c.description || detail?.description || '').toLowerCase().includes(needle) ||
                    (c.itemCode || detail?.itemCode || '').toLowerCase().includes(needle) ||
                    candidateBatchNumber(c).toLowerCase().includes(needle)
                );
            });
        }
        return list;
    }, [visibleCandidates, appliedFilters?.search]);

    const columns: ColumnDef<DispositionCandidate>[] = [
        {
            accessorKey: 'stock',
            header: (data) => <TableHeaderToggle {...data}>Product</TableHeaderToggle>,
            cell: ({ row }) => {
                const detail = candidateStockDetail(row.original);
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Box className="!h-4 !w-4" />
                            {row.original.description || detail?.description || 'N/A'}
                        </div>
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                            <QrCode className="!h-3 !w-3" /> {row.original.itemCode || detail?.itemCode || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'expiryDate',
            header: 'Expiry',
            cell: ({ row }) => (
                <div>
                    {row.original.expiryDate ? moment(row.original.expiryDate).format('DD MMM, YY') : 'N/A'}
                    {row.original.remainingDays != null && (
                        <span className="text-muted-foreground ml-1 text-xs">({row.original.remainingDays}d)</span>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'batchNumber',
            header: 'Batch',
            cell: ({ row }) => <div>{candidateBatchNumber(row.original) || 'N/A'}</div>,
        },
        {
            accessorKey: 'availableStock',
            header: 'Available',
            cell: ({ row }) => <div className="font-semibold">{candidateAvailable(row.original)}</div>,
        },
        {
            accessorKey: 'rule',
            header: 'Matched Rule',
            cell: ({ row }) => <div>{candidateRuleName(row.original) || 'N/A'}</div>,
        },
        {
            accessorKey: 'discountPercentage',
            header: 'Discount',
            cell: ({ row }) => (
                <Badge className="bg-green-100 text-xs text-green-700">{candidateDiscountPct(row.original)}%</Badge>
            ),
        },
        {
            accessorKey: 'suggestedUnitPrice',
            header: 'Suggested Price',
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {Number(candidateDiscountedPrice(row.original) ?? 0).toFixed(2)}
                </div>
            ),
        },
        {
            accessorKey: 'marginPercentage',
            header: 'Margin',
            cell: ({ row }) => <div>{row.original.marginPercentage ?? 0}%</div>,
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => {
                const candidate = row.original;
                const existing = allocationsForCandidate(candidate);

                // Fully allocated batches are not offered at all; the candidates endpoint
                // also drops them once every unit has been allocated.
                if (!candidateHasStock(candidate)) {
                    return <div className="text-muted-foreground text-center text-xs">Fully allocated</div>;
                }

                // The backend refuses to create new allocations on this batch right now
                // (e.g. already approved, awaiting approval, or blocked by policy). Do not
                // offer the action and surface the reason instead.
                if (candidate.canAllocate === false) {
                    return (
                        <div className="flex items-center justify-center">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <span className="inline-flex cursor-help items-center rounded-md bg-red-50 px-2 py-1 text-[11px] font-medium text-red-700">
                                            Cannot allocate
                                        </span>
                                    </TooltipTrigger>
                                    <TooltipContent className="max-w-xs text-xs">
                                        {candidate.allocationBlockedReason || 'This batch can no longer be allocated.'}
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </div>
                    );
                }

                const canCreate = hasPermission(
                    userGroupPermissions,
                    SYSTEM_MODULES.STOCK.MAINTENANCE.NST_MANAGEMENT.WORKSPACE.code,
                    [SYSTEM_PERMISSIONS.CREATE],
                );
                const openForm = () => {
                    setSelectedCandidate(candidate);
                    setOpen(true);
                };

                return (
                    <div className="flex items-center justify-center gap-1">
                        {existing.length > 0 ? (
                            <>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-7 px-2 text-xs"
                                    onClick={() => setViewAllocationsFor(candidate)}
                                >
                                    <Eye className="h-3 w-3" /> View NST
                                </Button>
                                <Button
                                    size="sm"
                                    className="h-7 px-2 text-xs"
                                    onClick={() => {
                                        if (canCreate) {
                                            setIsAllocateMore(true);
                                            openForm();
                                        } else {
                                            setIsPermissionDeniedOpen(true);
                                        }
                                    }}
                                >
                                    <Plus className="h-3 w-3" /> Allocate More
                                </Button>
                            </>
                        ) : (
                            <Button
                                size="sm"
                                className="flex h-7 items-center gap-1 text-xs"
                                onClick={() => {
                                    if (canCreate) {
                                        setIsAllocateMore(false);
                                        openForm();
                                    } else {
                                        setIsPermissionDeniedOpen(true);
                                    }
                                }}
                            >
                                <Plus className="h-3 w-3" /> Allocate
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    const applyFilters = () => setAppliedFilters(filters);
    const clearFilters = () => {
        const cleared = { search: '', dispositionType: '', companyDebtorId: '', maxDays: '90' };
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
                            <SelectPopover
                                title="store"
                                selectedValue={filters.companyDebtorId || null}
                                options={(debtors || []).map((d) => ({ value: d.id, label: d.name }))}
                                onSelect={(v) => setFilters({ ...filters, companyDebtorId: v || '' })}
                            />
                            <Input
                                type="number"
                                min={1}
                                placeholder="Max days"
                                value={filters.maxDays}
                                onChange={(e) => setFilters({ ...filters, maxDays: e.target.value })}
                                onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                className="!max-w-28"
                            />
                            <FilterActionButtons
                                onApplyFilters={applyFilters}
                                onClearClick={clearFilters}
                                showClearButton={
                                    !!appliedFilters.search ||
                                    !!appliedFilters.dispositionType ||
                                    !!appliedFilters.companyDebtorId ||
                                    appliedFilters.maxDays !== '90'
                                }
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
                        setIsAllocateMore(false);
                    }}
                    // Re-read the recommendations and the active allocations so a batch
                    // that is now fully allocated disappears instead of offering Allocate.
                    onCompleted={() => {
                        query.refetch();
                        activeAllocations.refetch();
                    }}
                    companyDebtorId={appliedFilters.companyDebtorId || undefined}
                    preselectedCandidate={selectedCandidate}
                    candidateMode
                    allocateMore={isAllocateMore}
                />
            )}

            <NSTExistingAllocationsDialog
                open={!!viewAllocationsFor}
                candidate={viewAllocationsFor}
                allocations={viewAllocationsFor ? allocationsForCandidate(viewAllocationsFor) : []}
                onClose={() => setViewAllocationsFor(null)}
            />

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to create NST allocations." }}
            />
        </PageLoader>
    );
};

export default NSTCandidates;
