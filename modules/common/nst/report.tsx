import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import SelectPopover from '@/components/select-popover';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
import { useDebtorList } from '@/api-queries/debtor';
import { NSTReportLine, useGetNSTReport, NST_DISPOSITION_TYPES, NST_STATUS } from '@/api-queries/nst';
import { Box, QrCode } from 'lucide-react';

const NSTReport = () => {
    const currencySymbol = 'R';
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

    const [filters, setFilters] = useState<{
        companyDebtorId: string;
        dateFrom: string;
        dateTo: string;
        dispositionType: string;
        status: string;
    }>({ companyDebtorId: '', dateFrom: '', dateTo: '', dispositionType: '', status: '' });
    const [appliedFilters, setAppliedFilters] = useState(filters);

    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;

    const query = useGetNSTReport({
        ...(appliedFilters.companyDebtorId ? { companyDebtorId: appliedFilters.companyDebtorId } : {}),
        ...(appliedFilters.dateFrom ? { dateFrom: appliedFilters.dateFrom } : {}),
        ...(appliedFilters.dateTo ? { dateTo: appliedFilters.dateTo } : {}),
        ...(appliedFilters.dispositionType ? { dispositionType: appliedFilters.dispositionType as any } : {}),
        ...(appliedFilters.status ? { status: appliedFilters.status } : {}),
    });

    const { data, isLoading } = query;
    const summary = data?.data;
    const rows = useMemo(() => summary?.rows || [], [summary?.rows]);
    const totalRowCount = rows.length;

    const columns: ColumnDef<NSTReportLine>[] = [
        {
            accessorKey: 'stock',
            header: (d) => <TableHeaderToggle {...d}>Product</TableHeaderToggle>,
            cell: ({ row }) => (
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Box className="!h-4 !w-4" />
                        {row.original.itemDescription || 'N/A'}
                    </div>
                    <div className="text-muted-foreground flex items-center gap-2 text-xs">
                        <QrCode className="!h-3 !w-3" /> {row.original.itemCode || 'N/A'}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'dispositionType',
            header: 'Type',
            cell: ({ row }) => <div>{row.original.dispositionType.replace(/_/g, ' ')}</div>,
        },
        {
            accessorKey: 'availableQuantity',
            header: 'Available',
            cell: ({ row }) => <div>{row.original.availableQuantity ?? 0}</div>,
        },
        {
            accessorKey: 'soldQuantity',
            header: 'Discounted Sold',
            cell: ({ row }) => <div>{row.original.soldQuantity ?? row.original.discountedQuantity ?? 0}</div>,
        },
        {
            accessorKey: 'originalValue',
            header: 'Original Value',
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {(row.original.originalValue ?? 0).toFixed(2)}
                </div>
            ),
        },
        {
            accessorKey: 'realisedValue',
            header: 'Realised Value',
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {(row.original.realisedValue ?? 0).toFixed(2)}
                </div>
            ),
        },
        {
            accessorKey: 'discountLoss',
            header: 'Discount Loss',
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {(row.original.discountLoss ?? 0).toFixed(2)}
                </div>
            ),
        },
        {
            accessorKey: 'returns',
            header: 'Returns',
            cell: ({ row }) => <div>{row.original.returns ?? row.original.returnedQuantity ?? 0}</div>,
        },
        {
            accessorKey: 'writeOffs',
            header: 'Write-offs',
            cell: ({ row }) => <div>{row.original.writeOffs ?? row.original.writtenOffQuantity ?? 0}</div>,
        },
    ];

    const summaryCards = [
        {
            label: 'Near-Expiry Available',
            value: summary?.totals?.nearExpiryAvailable ?? 0,
        },
        {
            label: 'Damaged Available',
            value: summary?.totals?.damagedAvailable ?? 0,
        },
        {
            label: 'Expired Available',
            value: summary?.totals?.expiredAvailable ?? 0,
        },
        {
            label: 'Discounted Qty Sold',
            value: summary?.totals?.discountedQuantitySold ?? 0,
        },
        {
            label: 'Original Value',
            value: `${currencySymbol} ${(summary?.totals?.originalValue ?? 0).toFixed(2)}`,
        },
        {
            label: 'Realised Value',
            value: `${currencySymbol} ${(summary?.totals?.realisedValue ?? 0).toFixed(2)}`,
        },
        {
            label: 'Discount Loss',
            value: `${currencySymbol} ${(summary?.totals?.discountLoss ?? 0).toFixed(2)}`,
        },
        {
            label: 'Returns',
            value: summary?.totals?.returnedQuantity ?? 0,
        },
        {
            label: 'Write-offs',
            value: summary?.totals?.writtenOffQuantity ?? 0,
        },
    ];

    const applyFilters = () => setAppliedFilters(filters);
    const clearFilters = () => {
        const cleared = {
            companyDebtorId: '',
            dateFrom: '',
            dateTo: '',
            dispositionType: '',
            status: '',
        };
        setFilters(cleared);
        setAppliedFilters(cleared);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-3 p-3">
                <div className="text-lg font-bold">NST Report</div>

                <div className="grid grid-cols-12 items-end gap-2 rounded-md border border-blue-500 bg-gray-100 p-3">
                    <div className="col-span-2 space-y-1">
                        <Label className="text-xs">Store / Debtor</Label>
                        <SelectPopover
                            title="debtor"
                            selectedValue={filters.companyDebtorId || null}
                            options={
                                debtors
                                    ? debtors.map((d) => ({ value: d?.id, label: `${d?.name} (${d?.accountNumber})` }))
                                    : []
                            }
                            onSelect={(v) => setFilters({ ...filters, companyDebtorId: v || '' })}
                        />
                    </div>
                    <div className="col-span-2 space-y-1">
                        <Label className="text-xs">From Date</Label>
                        <Input
                            type="date"
                            className="h-8 text-xs"
                            value={filters.dateFrom}
                            onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
                        />
                    </div>
                    <div className="col-span-2 space-y-1">
                        <Label className="text-xs">To Date</Label>
                        <Input
                            type="date"
                            className="h-8 text-xs"
                            value={filters.dateTo}
                            onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
                        />
                    </div>
                    <div className="col-span-2 space-y-1">
                        <Label className="text-xs">Type</Label>
                        <SelectPopover
                            title="type"
                            selectedValue={filters.dispositionType || null}
                            options={NST_DISPOSITION_TYPES.map((t) => ({ value: t, label: t.replace(/_/g, ' ') }))}
                            onSelect={(v) => setFilters({ ...filters, dispositionType: v || '' })}
                        />
                    </div>
                    <div className="col-span-2 space-y-1">
                        <Label className="text-xs">Status</Label>
                        <SelectPopover
                            title="status"
                            selectedValue={filters.status || null}
                            options={NST_STATUS.map((s) => ({ value: s, label: s.replace(/_/g, ' ') }))}
                            onSelect={(v) => setFilters({ ...filters, status: v || '' })}
                        />
                    </div>
                    <div className="col-span-2">
                        <FilterActionButtons
                            onApplyFilters={applyFilters}
                            onClearClick={clearFilters}
                            showClearButton={
                                !!appliedFilters.companyDebtorId ||
                                !!appliedFilters.dateFrom ||
                                !!appliedFilters.dateTo ||
                                !!appliedFilters.dispositionType ||
                                !!appliedFilters.status
                            }
                        />
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-3 lg:grid-cols-4 xl:grid-cols-5">
                    {summaryCards.map((card) => (
                        <Card key={card.label} className="border-blue-200">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-muted-foreground text-xs font-medium">
                                    {card.label}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-xl font-bold text-blue-700">{card.value}</div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {rows.length ? (
                    <DataTable
                        query={query as any}
                        data={rows}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                        totalRowCount={totalRowCount}
                    />
                ) : null}
            </div>
        </PageLoader>
    );
};

export default NSTReport;
