import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { User, Code, ArrowLeft, Box, QrCode, Mail, Phone } from 'lucide-react';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import moment from 'moment';
import { useRouter } from 'next/router';
import { useGetStockInventoryLogs, FilterProps, StockInventoryLogDetails } from '@/api-queries/company/stock-logs';
import { useAuthUser } from '@/stores/auth-user.store';

interface StockInventoriesProps {
    stockId?: string;
    inventoryId?: string;
    backHref?: string;
}

const StockInventoryLogs = ({ stockId, inventoryId, backHref }: StockInventoriesProps) => {
    const router = useRouter();
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const initialFilters = {
        search: '',
    };

    const { pagination, setPagination } = useTableFilters<FilterProps>(initialFilters);

    // Same endpoint both ways: stock-scoped rows filter on companyStockDetailId,
    // inventory-scoped rows on companyStockInventoryId.
    const query = useGetStockInventoryLogs({
        ...(stockId ? { companyStockDetailId: stockId } : {}),
        ...(inventoryId ? { companyStockInventoryId: inventoryId } : {}),
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
    });

    const { data: stockInventoryLogs, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;
    const tableData = useMemo(() => stockInventoryLogs?.data?.rows || [], [stockInventoryLogs?.data?.rows]);

    const columns: ColumnDef<StockInventoryLogDetails>[] = [
        {
            accessorKey: 'CompanyStockDetail.description',
            header: 'Stock Details',
            cell: ({ row }: { row: { original: StockInventoryLogDetails } }) => {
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
            accessorKey: 'createdByUser.name',
            header: 'Created By',
            cell: ({ row }) => {
                const user = row?.original?.createdByUser;
                const name = user?.firstName ? `${user?.firstName} ${user?.surname || ''}` : 'N/A';
                const email = user?.email || 'N/A';
                const address = user?.addressOne
                    ? `${user?.addressOne} ${user?.addressTwo ? `, ${user?.addressTwo}` : ''}  ${
                          user?.postCode ? `, ${user?.postCode}` : ''
                      }`
                    : 'N/A';

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <User className="!h-4 !w-4" />
                            {name}
                        </div>
                        <div className="flex items-center gap-2">
                            <Mail className="!h-4 !w-4" /> {email}
                        </div>
                        <div className="flex items-center gap-2">
                            <Phone className="!h-4 !w-4" /> {address}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'batchNumber',
            header: 'Batch Number',
            cell: ({ row }) => <div>{row.getValue('batchNumber')}</div>,
        },
        {
            accessorKey: 'unitCost',
            header: 'Unit Cost',
            cell: ({ row }) => {
                const value = row.original.unitCost;
                return (
                    <div>
                        {currencySymbol} {value ? value.toFixed(2) : '0.00'}
                    </div>
                );
            },
        },
        {
            accessorKey: 'totalValue',
            header: 'Total Value',
            cell: ({ row }) => {
                const value = row.original.totalValue;
                return (
                    <div>
                        {currencySymbol} {value ? value.toFixed(2) : '0.00'}
                    </div>
                );
            },
        },
        {
            accessorKey: 'totalValue',
            header: 'Total Value',
            cell: ({ row }) => {
                const value = row.original.totalValue;
                return (
                    <div>
                        {currencySymbol} {value ? value.toFixed(2) : 0}
                    </div>
                );
            },
        },
        {
            accessorKey: 'totalValue',
            header: 'Stock Counts',
            cell: ({ row }) => {
                const quantity = row.original.quantity;
                const previousStock = row.original.previousStock;
                const newStock = row.original.newStock;
                return (
                    <div>
                        <div>
                            <span className="font-semibold">Quantity : </span>
                            {quantity || 0}
                        </div>

                        <div>
                            <span className="font-semibold">Previous Stock : </span>
                            {previousStock || 0}
                        </div>

                        <div>
                            <span className="font-semibold">New Stock : </span>
                            {newStock || 0}
                        </div>
                    </div>
                );
            },
        },
    ];

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                {stockInventoryLogs && (
                    <DataTable
                        query={query}
                        data={tableData || []}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                        totalRowCount={totalRowCount}
                    >
                        <div className="flex items-center justify-between">
                            <div className="text-lg font-bold">Stock Inventory Logs</div>

                            <Button
                                variant="secondary"
                                onClick={() => router.push(backHref || '/stocks')}
                                className="flex items-center gap-2"
                            >
                                <ArrowLeft className="h-4 w-4" /> Back
                            </Button>
                        </div>
                    </DataTable>
                )}
            </div>
        </PageLoader>
    );
};

export default StockInventoryLogs;
