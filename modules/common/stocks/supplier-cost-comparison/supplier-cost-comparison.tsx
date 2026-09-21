import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ArrowDownWideNarrow } from 'lucide-react';
import { DataTable } from '@/components/dynamic-table/data-table';
import { toast } from 'sonner';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { useGetSupplierCostComparison, SupplierCostComparisonItem } from '@/api-queries/suppliers';
import { useAuthUser } from '@/stores/auth-user.store';

const SupplierCostComparisonScreen: React.FC = () => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

    const query = useGetSupplierCostComparison({
        ...(appliedSearch ? { search: appliedSearch } : {}),
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
    });

    const { data, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const columns: ColumnDef<SupplierCostComparisonItem>[] = [
        {
            accessorKey: 'description',
            header: 'Product',
            cell: ({ row }) => (
                <div className="space-y-0.5">
                    <div className="font-medium">{row.original.description || '—'}</div>
                    <div className="text-xs text-muted-foreground">{row.original.itemCode || ''}</div>
                </div>
            ),
        },
        {
            accessorKey: 'totalSuppliers',
            header: 'Suppliers',
            cell: ({ row }) => <div className="text-center">{row.original.totalSuppliers ?? 0}</div>,
        },
        {
            accessorKey: 'lowestCost',
            header: 'Lowest Cost',
            cell: ({ row }) => (
                <span className="font-mono font-semibold tabular-nums text-emerald-700">
                    {currencySymbol} {Number(row.original.lowestCost ?? 0).toFixed(2)}
                </span>
            ),
        },
        {
            accessorKey: 'highestCost',
            header: 'Highest Cost',
            cell: ({ row }) => (
                <span className="font-mono tabular-nums text-red-600">
                    {currencySymbol} {Number(row.original.highestCost ?? 0).toFixed(2)}
                </span>
            ),
        },
        {
            accessorKey: 'averageCost',
            header: 'Average Cost',
            cell: ({ row }) => (
                <span className="font-mono tabular-nums">
                    {currencySymbol} {Number(row.original.averageCost ?? 0).toFixed(2)}
                </span>
            ),
        },
        {
            accessorKey: 'savings',
            header: 'Potential Savings',
            cell: ({ row }) =>
                row.original.savings != null ? (
                    <span className="font-mono tabular-nums text-emerald-700">
                        {currencySymbol} {Number(row.original.savings).toFixed(2)}
                    </span>
                ) : (
                    '—'
                ),
        },
        {
            id: 'suppliers',
            header: 'Supplier Breakdown',
            cell: ({ row }) => {
                const suppliers = row.original.suppliers || [];
                if (!suppliers.length) return '—';
                return (
                    <div className="max-w-[260px] space-y-1">
                        {suppliers.slice(0, 3).map((s, idx) => (
                            <div key={idx} className="flex items-center justify-between gap-2 text-xs">
                                <span className="truncate font-medium">
                                    {s.supplierName || s.accountNumber || '—'}
                                </span>
                                <span className="flex items-center gap-1 font-mono">
                                    {s.primary && (
                                        <Badge variant="outline" className="bg-amber-100 px-1 text-[9px] text-amber-800">
                                            P
                                        </Badge>
                                    )}
                                    {currencySymbol} {Number(s.unitCost).toFixed(2)}
                                    {s.leadTimeDays != null ? ` (${s.leadTimeDays}d)` : ''}
                                </span>
                            </div>
                        ))}
                        {suppliers.length > 3 && (
                            <div className="text-xs text-muted-foreground">+{suppliers.length - 3} more</div>
                        )}
                    </div>
                );
            },
        },
    ];

    const handleCompare = () => {
        if (!appliedSearch && !search) {
            toast.error('Enter a product search to compare supplier costs');
            return;
        }
        setPagination((p) => ({ ...p, pageIndex: 0 }));
        setAppliedSearch(search.trim());
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <div className="flex items-end gap-2">
                    <div className="min-w-[280px]">
                        <Label className="text-xs">Product Search</Label>
                        <Input
                            placeholder="Search by item code or description to compare suppliers"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleCompare()}
                            className="mt-1"
                        />
                    </div>
                    <Button onClick={handleCompare} className="flex items-center gap-2">
                        <ArrowDownWideNarrow className="h-4 w-4" />
                        Compare Supplier Costs
                    </Button>
                </div>

                <DataTable
                    query={query}
                    data={data?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />
            </div>
        </PageLoader>
    );
};

export default SupplierCostComparisonScreen;