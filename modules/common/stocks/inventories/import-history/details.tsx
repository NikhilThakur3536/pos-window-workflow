import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import moment from 'moment';
import { User, Code, ArrowLeft, Box, QrCode } from 'lucide-react';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import {
    StockInventoryDetails,
    FilterProps,
    getStockInventories,
    useGetStockInventories,
} from '@/api-queries/company/stock-inventories';
import { useRouter } from 'next/router';
import SelectPopover from '@/components/select-popover';
import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import ExportSheets from '@/components/export-sheets';
import { useAuthUser } from '@/stores/auth-user.store';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { IMPORT_RESULTS_STATUSES } from '@/api-queries/global-types';

interface ImportDetailsItem {
    id: string;
    importedBy: string;
    date: string;
    sheetName: string;
    fileUrl: string;
    successCount: number;
    failedCount: number;
    response: {
        successRecords: number;
        failedRecords: number;
        errors: { row: number; errors: string[] }[];
    };
}

const data: ImportDetailsItem = {
    id: '1',
    importedBy: 'Ashish Sharma',
    date: '2026-03-01T10:30:00',
    sheetName: 'Stock_Inventory_March.xlsx',
    fileUrl: '#',
    successCount: 45,
    failedCount: 3,
    response: {
        successRecords: 45,
        failedRecords: 3,
        errors: [
            { row: 12, errors: ['Invalid warehouse code'] },
            { row: 18, errors: ['Batch number missing'] },
            { row: 27, errors: ['Negative stock not allowed'] },
        ],
    },
};

export default function ImportDetails({ importId }: { importId: string }) {
    const router = useRouter();
    console.log('Import ID:', importId);

    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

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

    const query = useGetStockInventories({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.companyStockDetailId ? { companyStockDetailId: appliedFilters?.companyStockDetailId } : {}),
        ...(appliedFilters?.importStatus ? { importStatus: appliedFilters?.importStatus } : {}),
    });

    const stockDetails = useCompanyStockDetailsList({})?.data?.data?.rows;

    const { data: stockInventories, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const columns: ColumnDef<StockInventoryDetails>[] = [
        {
            accessorKey: 'CompanyStockDetail.description',
            header: 'Stock Details',
            cell: ({ row }: { row: { original: StockInventoryDetails } }) => {
                const name = row?.original?.CompanyStockDetail?.description || 'N/A';
                const itemCode = row?.original?.CompanyStockDetail?.itemCode || 'N/A';
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Box className="!h-4 !w-4" />
                            {name || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <QrCode className="!h-4 !w-4" /> {itemCode || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'warehouse',
            header: 'Warehouse Details',
            cell: ({ row }) => {
                const name = row?.original?.warehouse?.name || 'N/A';
                const groupCode = row?.original?.warehouse?.groupCode || 'N/A';
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <User className="!h-4 !w-4" />
                            {name || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Code className="!h-4 !w-4" /> {groupCode || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'location',
            header: 'Location',
            cell: ({ row }) => <div>{row.getValue('location') || 'N/A'}</div>,
        },
        {
            accessorKey: 'batchNumber',
            header: 'Batch Number',
            cell: ({ row }) => <div>{row.getValue('batchNumber')}</div>,
        },
        {
            accessorKey: 'expiryDate',
            header: 'Expiry Date',
            cell: ({ row }) => {
                const expiry = row?.original?.expiryDate;
                return <div>{expiry ? moment(expiry).format('DD MMM, YY') : 'N/A'}</div>;
            },
        },
        {
            accessorKey: 'stockCounts',
            header: 'Stock Counts',
            cell: ({ row }) => {
                const onHandStock = row?.original?.stockOnHand || 0;
                const availableStock = row?.original?.availableStock || 0;
                const reservedStock = row?.original?.reservedStock || 0;

                return (
                    <div className="space-y-1">
                        <div
                            className={`flex items-center gap-2 font-semibold ${onHandStock <= 5 ? 'text-red-600' : 'text-green-700'}`}
                        >
                            On Hand : {onHandStock}
                        </div>
                        <div
                            className={`flex items-center gap-2 font-semibold ${availableStock <= 5 ? 'text-red-600' : 'text-green-700'}`}
                        >
                            Available : {availableStock}
                        </div>
                        <div
                            className={`flex items-center gap-2 font-semibold ${reservedStock <= 5 ? 'text-red-600' : 'text-green-700'}`}
                        >
                            Reserved : {reservedStock}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'physicalCounts',
            header: 'Physical Counts',
            cell: ({ row }) => {
                const lastPhysicalCount = row?.original?.lastPhysicalCount || 0;
                const lastVariance = row?.original?.lastVariance || 0;
                const lastPhysicalCountDate = row?.original?.lastPhysicalCountDate || 0;

                return (
                    <div className="space-y-1">
                        <div className={`flex items-center gap-2 font-semibold`}>
                            Physical Count : {lastPhysicalCount}
                        </div>
                        <div className={`flex items-center gap-2 font-semibold`}>Variance : {lastVariance}</div>
                        <div className={`flex items-center gap-2 font-semibold`}>
                            Last Count Date :{' '}
                            {lastPhysicalCountDate ? moment(lastPhysicalCountDate).format('DD MMM, YY') : 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'levels',
            header: 'Levels',
            cell: ({ row }) => {
                const minLevel = row?.original?.minimumStockLevel || 'N/A';
                const maxLevel = row?.original?.maximumStockLevel || 'N/A';
                const orderLevel = row?.original?.orderLevel || 'N/A';

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">Min : {minLevel}</div>
                        <div className="flex items-center gap-2">Max : {maxLevel}</div>
                        <div className="flex items-center gap-2">Order : {orderLevel}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'orders',
            header: 'Orders',
            cell: ({ row }) => {
                const unitCost = row?.original?.unitCost || 'N/A';
                const totalValue = row?.original?.totalValue || 0;
                const orderQuantity = row?.original?.orderQuantity || 0;

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2 font-semibold">Unit Cost : {unitCost}</div>
                        <div className="flex items-center gap-2 font-semibold">
                            Total Value : {currencySymbol} {totalValue}
                        </div>
                        <div className="flex items-center gap-2 font-semibold">Order Quantity : {orderQuantity}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'lastRestockDate',
            header: 'Last Restock / Sale',
            cell: ({ row }) => {
                const lastRestockDate = row.original.lastRestockDate;
                const lastSaleDate = row.original.lastSaleDate;
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            Last Restock : {lastRestockDate ? moment(lastRestockDate).format('DD MMM, YY') : 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            Last Sale : {lastSaleDate ? moment(lastSaleDate).format('DD MMM, YY') : 'N/A'}
                        </div>
                    </div>
                );
            },
        },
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

    // Export

    async function downloadCSV() {
        const csvObject = {
            isCsv: true,
            csvLabel: 'Company_Stock_Inventory',
        };

        getStockInventories({
            ...csvObject,
            ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
            ...(appliedFilters?.companyStockDetailId
                ? { companyStockDetailId: appliedFilters?.companyStockDetailId }
                : {}),
        });
    }

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 p-4">
                <h2 className="text-lg font-semibold">Inventory Import Details</h2>
                <div className="flex items-center justify-between">
                    <div className="flex w-full items-center gap-2">
                        <Input
                            placeholder="Search stock inventory..."
                            value={filters.search || ''}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="!max-w-sm"
                        />

                        <SelectPopover
                            title="product"
                            selectedValue={filters.companyStockDetailId}
                            options={
                                stockDetails
                                    ? stockDetails?.map((stock) => ({
                                          value: stock?.id,
                                          label: `${stock?.description} (${stock?.itemCode})`,
                                      }))
                                    : []
                            }
                            onSelect={(val) => setFilters({ ...filters, companyStockDetailId: val })}
                        />

                        <Select
                            value={filters.importStatus}
                            onValueChange={(val) => setFilters({ ...filters, importStatus: val })}
                        >
                            <SelectTrigger className="!w-40 capitalize">
                                <SelectValue placeholder="Select Result Status" />
                            </SelectTrigger>
                            <SelectContent>
                                {IMPORT_RESULTS_STATUSES.map((option) => (
                                    <SelectItem key={option} value={option} className="capitalize">
                                        {option?.toLowerCase()}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <FilterActionButtons
                            onApplyFilters={handleApplyFilters}
                            onClearClick={handleClearSearch}
                            showClearButton={showClearButton}
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="secondary"
                            onClick={() => router.push('/stocks/inventory/import-history')}
                            className="flex items-center gap-2"
                        >
                            <ArrowLeft className="h-4 w-4" /> Back
                        </Button>

                        <ExportSheets downloadCSV={downloadCSV} />
                    </div>
                </div>

                <div className="space-y-4">
                    <div className="bg-background space-y-4 rounded-lg border p-4">
                        <div className="grid grid-cols-4 gap-x-6 gap-y-3 text-sm">
                            <div>
                                <p className="text-muted-foreground text-xs">Imported By</p>
                                <p className="font-medium">{data.importedBy}</p>
                            </div>

                            <div>
                                <p className="text-muted-foreground text-xs">Date</p>
                                <p className="font-medium">{moment(data.date).format('DD MMM YYYY, hh:mm A')}</p>
                            </div>

                            <div>
                                <p className="text-muted-foreground text-xs">Sheet Name</p>
                                <p className="truncate font-medium">{data.sheetName}</p>
                            </div>

                            <div className="space-y-1">
                                <p className="text-muted-foreground text-xs">Import Results</p>
                                <p className="flex gap-2 truncate font-medium">
                                    <Badge className="bg-green-100 text-green-700">Success : {data.successCount}</Badge>
                                    <Badge className="bg-red-100 text-red-700">Failed : {data.failedCount}</Badge>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                {stockInventories ? (
                    <DataTable
                        query={query}
                        data={stockInventories?.data?.rows || []}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                        totalRowCount={totalRowCount}
                        rowClassName={(data) =>
                            data.isSuccess ? 'bg-emerald-50 hover:bg-emerald-100' : 'bg-emerald-50 hover:bg-emerald-100'
                        }
                    />
                ) : null}
            </div>
        </PageLoader>
    );
}
