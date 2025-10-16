import { Check, X } from 'lucide-react';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { useGetLoyaltyTransactions, FilterProps, LoyaltyTransactionDetails } from '@/api-queries/loyalty/transactions';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import moment from 'moment';

const LoyaltyTransactions = () => {
    const initialFilters = {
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
    } = useTableFilters<FilterProps>(initialFilters);

    const query = useGetLoyaltyTransactions({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: loyaltyTransactions, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const columns: ColumnDef<LoyaltyTransactionDetails>[] = [
        // {
        //     accessorKey: 'taxRateId',
        //     header: (data) => <TableHeaderToggle {...data}>Tax Rate ID</TableHeaderToggle>,
        //     cell: ({ row }) => <div>{row.getValue('taxRateId')}</div>,
        // },
        // {
        //     accessorKey: 'internalTaxId',
        //     header: (data) => <TableHeaderToggle {...data}>Internal Tax ID</TableHeaderToggle>,
        //     cell: ({ row }) => <div>{row.getValue('internalTaxId')}</div>,
        // },
        // {
        //     accessorKey: 'description',
        //     header: 'Description',
        //     cell: ({ row }) => {
        //         const value = row.getValue('description') as string;
        //         return <div>{value || 'N/A'}</div>;
        //     },
        // },
        // {
        //     accessorKey: 'taxRatePercent',
        //     header: 'Percent',
        //     cell: ({ row }) => {
        //         const taxRatePercent = row.original.taxRatePercent;
        //         return <div>{taxRatePercent ? taxRatePercent.toFixed(4) : 'N/A'}</div>;
        //     },
        // },
        // {
        //     accessorKey: 'taxOnly',
        //     header: () => <div className="text-center">Tax Only</div>,
        //     cell: ({ row }) => {
        //         const taxOnly = row.original.taxOnly;
        //         return (
        //             <div className="mx-auto w-max text-center">
        //                 {taxOnly ? (
        //                     <Check className="h-5 w-5 text-green-700" />
        //                 ) : (
        //                     <X className="h-5 w-5 text-red-600" />
        //                 )}
        //             </div>
        //         );
        //     },
        // },
        // {
        //     accessorKey: 'priorityRate',
        //     header: () => <div className="text-center">Priority</div>,
        //     cell: ({ row }) => {
        //         const priorityRate = row.original.priorityRate;
        //         return (
        //             <div className="mx-auto w-max text-center">
        //                 {priorityRate ? (
        //                     <Check className="h-5 w-5 text-green-700" />
        //                 ) : (
        //                     <X className="h-5 w-5 text-red-600" />
        //                 )}
        //             </div>
        //         );
        //     },
        // },
        // {
        //     accessorKey: 'userSelectable',
        //     header: () => <div className="text-center">Selectable</div>,
        //     cell: ({ row }) => {
        //         const userSelectable = row.original.userSelectable;
        //         return (
        //             <div className="mx-auto w-max text-center">
        //                 {userSelectable ? (
        //                     <Check className="h-5 w-5 text-green-700" />
        //                 ) : (
        //                     <X className="h-5 w-5 text-red-600" />
        //                 )}
        //             </div>
        //         );
        //     },
        // },
        // {
        //     accessorKey: 'default',
        //     header: () => <div className="text-center">Default</div>,
        //     cell: ({ row }) => {
        //         const isDefault = row.original.default;
        //         return (
        //             <div className="mx-auto w-max text-center">
        //                 {isDefault ? (
        //                     <Check className="h-5 w-5 text-green-700" />
        //                 ) : (
        //                     <X className="h-5 w-5 text-red-600" />
        //                 )}
        //             </div>
        //         );
        //     },
        // },
        // {
        //     accessorKey: 'taxAgencyId',
        //     header: 'Tax Agency',
        //     cell: ({ row }) => {
        //         const value = row.original.taxAgency.description;
        //         return <div>{value || 'N/A'}</div>;
        //     },
        // },
        // {
        //     accessorKey: 'startDate',
        //     header: 'Start Date',
        //     cell: ({ row }) => {
        //         const startDate = row.original.startDate;
        //         return <div>{startDate ? moment(startDate).format('DD MMM, YY') : 'N/A'}</div>;
        //     },
        // },
        // {
        //     accessorKey: 'endDate',
        //     header: 'End Date',
        //     cell: ({ row }) => {
        //         const endDate = row.original.endDate;
        //         return <div>{endDate ? moment(endDate).format('DD MMM, YY') : 'N/A'}</div>;
        //     },
        // },
    ];

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <DataTable
                    query={query}
                    data={loyaltyTransactions?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="flex items-center justify-between">
                        <div className="mt-2 flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by card name..."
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
                    </div>
                </DataTable>
            </div>
        </PageLoader>
    );
};

export default LoyaltyTransactions;
