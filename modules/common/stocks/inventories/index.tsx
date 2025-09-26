import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Plus, Check, X, User, Mail, Code, CreditCard, ArrowLeft } from 'lucide-react';
import StockInventoryForm from './stock-inventory-form';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { useGetUserGroupPermissions } from '@/api-queries/user-groups/user-group-permissions';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import moment from 'moment';
import {
    StockInventoryDetails,
    useGetStockInventoryByStockId,
    useRemoveStockInventory,
    FilterPropsByStock,
} from '@/api-queries/company/stock-inventories';
import { useRouter } from 'next/router';

interface StockInventoriesProps {
    stockId: string;
}

const StockInventories = ({ stockId }: StockInventoriesProps) => {
    const userGroupPermissions = useGetUserGroupPermissions({})?.data?.data?.rows;
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const router = useRouter();

    const [selectedItem, setSelectedItem] = useState<StockInventoryDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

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
    } = useTableFilters<FilterPropsByStock>(initialFilters);

    const query = useGetStockInventoryByStockId({
        ...(stockId ? { companyStockDetailId: stockId } : {}),
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: stockInventories, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;
    const tableData = useMemo(() => stockInventories?.data?.rows || [], [stockInventories?.data?.rows]);

    const columns: ColumnDef<StockInventoryDetails>[] = [
        {
            accessorKey: 'companyDebtor',
            header: 'Debtor Details',
            cell: ({ row }) => {
                const name = `${row.original.companyDebtor.name}`;
                const email = `${row.original.companyDebtor.emailAddress}`;
                const accountNumber = `${row.original.companyDebtor.accountNumber}`;
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <User className="!h-4 !w-4" />
                            {name || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Mail className="!h-4 !w-4" /> {email || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <CreditCard className="!h-4 !w-4" /> {accountNumber || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'warehouse',
            header: 'Warehouse Details',
            cell: ({ row }) => {
                const name = `${row.original.warehouse.name}`;
                const groupCode = `${row.original.warehouse.groupCode}`;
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
            cell: ({ row }) => <div>{row.getValue('location')}</div>,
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
                const expiry = row.original.expiryDate;
                return <div>{expiry ? moment(expiry).format('DD MMM, YY') : 'N/A'}</div>;
            },
        },
        {
            accessorKey: 'stockOnHand',
            header: 'Stock on Hand',
            cell: ({ row }) => <div>{row.getValue('stockOnHand')}</div>,
        },
        {
            accessorKey: 'reservedStock',
            header: 'Reserved Stock',
            cell: ({ row }) => <div>{row.getValue('reservedStock')}</div>,
        },
        {
            accessorKey: 'availableStock',
            header: 'Available Stock',
            cell: ({ row }) => <div>{row.getValue('availableStock')}</div>,
        },
        {
            accessorKey: 'minimumStockLevel',
            header: 'Min Level',
            cell: ({ row }) => <div>{row.getValue('minimumStockLevel')}</div>,
        },
        {
            accessorKey: 'maximumStockLevel',
            header: 'Max Level',
            cell: ({ row }) => <div>{row.getValue('maximumStockLevel')}</div>,
        },
        {
            accessorKey: 'unitCost',
            header: 'Unit Cost',
            cell: ({ row }) => {
                const value = row.original.unitCost;
                return <div>{value ? value.toFixed(2) : '0.00'}</div>;
            },
        },
        {
            accessorKey: 'totalValue',
            header: 'Total Value',
            cell: ({ row }) => {
                const value = row.original.totalValue;
                return <div>{value ? value.toFixed(2) : '0.00'}</div>;
            },
        },
        {
            accessorKey: 'lastRestockDate',
            header: 'Last Restock',
            cell: ({ row }) => {
                const date = row.original.lastRestockDate;
                return <div>{date ? moment(date).format('DD MMM, YY') : 'N/A'}</div>;
            },
        },
        {
            accessorKey: 'lastSaleDate',
            header: 'Last Sale',
            cell: ({ row }) => {
                const date = row.original.lastSaleDate;
                return <div>{date ? moment(date).format('DD MMM, YY') : 'N/A'}</div>;
            },
        },
        {
            id: 'actions',
            header: ({ column }) => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES?.STOCK.MAINTENANCE.STOCK_INVENTORY.code,
                                    [SYSTEM_PERMISSIONS.UPDATE],
                                )
                            ) {
                                e.stopPropagation();
                                onEditData(row.original);
                            } else {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                        }}
                        className="h-8 w-8 p-0"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES?.STOCK.MAINTENANCE.STOCK_INVENTORY.code,
                                    [SYSTEM_PERMISSIONS.DELETE],
                                )
                            ) {
                                e.preventDefault();
                                setSelectedItem(row.original);
                                setIsDeleteOpen(true);
                            } else {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                        }}
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<StockInventoryDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: StockInventoryDetails) => {
        setEditData(data);
        setSelectedItem(null);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };
    const { mutate: removeStockInventorys } = useRemoveStockInventory();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeStockInventorys(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    toast.success('Stock inventory deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response.data.message || 'Internal Server Error!');
                },
            });
    };

    const onClosePermissionDenied = () => {
        setIsPermissionDeniedOpen(false);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                {stockInventories && (
                    <DataTable
                        query={query}
                        data={tableData || []}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                        totalRowCount={totalRowCount}
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex w-full items-center gap-2">
                                <Input
                                    placeholder="Search stock inventory..."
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

                            <div className="flex items-center gap-2">
                                <Button
                                    variant="secondary"
                                    onClick={() => router.push('/stocks')}
                                    className="flex items-center gap-2"
                                >
                                    <ArrowLeft className="h-4 w-4" /> Back
                                </Button>

                                <Button
                                    onClick={() => {
                                        if (
                                            hasPermission(
                                                userGroupPermissions,
                                                SYSTEM_MODULES?.STOCK.MAINTENANCE.STOCK_INVENTORY.code,
                                                [SYSTEM_PERMISSIONS.CREATE],
                                            )
                                        ) {
                                            onAddData();
                                        } else {
                                            setIsPermissionDeniedOpen(true);
                                            return;
                                        }
                                    }}
                                    className="flex items-center gap-2"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add Inventory
                                </Button>
                            </div>
                        </div>
                    </DataTable>
                )}
            </div>

            {open && (
                <StockInventoryForm
                    open={open}
                    onClose={onClose}
                    editData={editData}
                    companyStockDetailId={stockId}
                    key={editData?.id || null}
                />
            )}

            {isDeleteOpen && (
                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete this stock inventory`}
                    onConfirm={handleDelete}
                />
            )}

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={onClosePermissionDenied}
                options={{ description: "You don't have access to add/update the inventories." }}
            />
        </PageLoader>
    );
};

export default StockInventories;
