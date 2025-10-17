import { useGetReports, getReports, type FilterProps, type ReportsType } from '@/api-queries/reports';
import { DataTable } from '@/components/dynamic-table/data-table';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { typeHandler, type TypeHandlerReturnType } from './report-utils';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { Input } from '@/components/ui/input';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { SalesWiseStatsStrip } from './sales-wise-stats-strip';
import TableDateFilter from '@/components/table/table-date-filter';

const SalesReports = ({ type }: { type: ReportsType }) => {
    const initialFilters = {
        fromDate: '',
        toDate: '',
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
    } = useTableFilters<FilterProps>({ ...initialFilters, sortBy: 'asc' });

    const query = useGetReports({
        label: type,
        payload: {
            limit: pagination.pageSize,
            offset: pagination.pageIndex * pagination.pageSize,
            ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
            ...(appliedFilters?.fromDate ? { fromDate: appliedFilters?.fromDate } : {}),
            ...(appliedFilters?.toDate ? { toDate: appliedFilters?.toDate } : {}),
            ...(appliedFilters?.sortBy ? { sortBy: appliedFilters?.sortBy } : {}),
        },
    });

    const { data: reports, isLoading } = query;
    const totalRowCount = query?.data?.count || 0;

    async function downloadCSV() {
        getReports({
            label: type,
            payload: {
                isCsv: true,
                ...(appliedFilters?.fromDate ? { fromDate: appliedFilters?.fromDate } : {}),
                ...(appliedFilters?.toDate ? { toDate: appliedFilters?.toDate } : {}),
                ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
                ...(appliedFilters?.sortBy ? { sortBy: appliedFilters?.sortBy } : {}),
            },
        });
    }

    const { columns, title }: TypeHandlerReturnType = typeHandler(type);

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
                    data={reports?.data || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    {reports ? (
                        <SalesWiseStatsStrip data={reports}>
                            <h2 className="!m-0 !mb-2 text-2xl font-bold tracking-tight">{title}-wise Sales</h2>

                            <div>
                                <div className="flex w-full items-center gap-2">
                                    <Input
                                        placeholder={`Search by ${type?.replace('WiseSales', '')} name...`}
                                        value={filters.search || ''}
                                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                        onKeyDown={handleKeyDown}
                                        className="!max-w-sm"
                                    />

                                    <TableDateFilter filters={filters} setFilters={setFilters} />

                                    <FilterActionButtons
                                        onApplyFilters={handleApplyFilters}
                                        onClearClick={handleClearSearch}
                                        showClearButton={showClearButton}
                                    />

                                    <Button onClick={downloadCSV} variant="outline">
                                        <Download /> Download
                                    </Button>
                                </div>
                            </div>
                        </SalesWiseStatsStrip>
                    ) : null}
                </DataTable>
            </div>
        </PageLoader>
    );
};

export default SalesReports;
