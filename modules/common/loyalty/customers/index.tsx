import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Eye, Plus, Trash2 } from 'lucide-react';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { toast } from 'sonner';
import { B2CCustomerDetails, FilterProps, useGetB2CCustomers, useRemoveB2CCustomer } from '@/api-queries/b2c-customers';
import CustomerForm from './customer-form';
import CustomerDetails from './customer-details';

const STATUS_FILTERS = [
    { label: 'All statuses', value: 'ALL' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
];

const Customers = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<B2CCustomerDetails | null>(null);
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [detailsData, setDetailsData] = useState<B2CCustomerDetails | null>(null);
    const [selectedItem, setSelectedItem] = useState<B2CCustomerDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

    const initialFilters = { search: '', status: 'ALL' };
    const {
        filters,
        setFilters,
        handleFilters,
        clearFilters,
        appliedFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<FilterProps & { status: string }>(initialFilters);

    const query = useGetB2CCustomers({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.status && appliedFilters.status !== 'ALL' ? { status: appliedFilters.status } : {}),
    });
    const { data: customers, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const canCreate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.CREATE,
    ]);
    const canUpdate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.UPDATE,
    ]);
    const canDelete = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.DELETE,
    ]);

    const columns: ColumnDef<B2CCustomerDetails>[] = [
        {
            accessorKey: 'name',
            header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle>,
            cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
        },
        {
            accessorKey: 'phone',
            header: 'Phone',
            cell: ({ row }) => <div>{row.original.phone || '—'}</div>,
        },
        {
            accessorKey: 'email',
            header: 'Email',
            cell: ({ row }) => <div>{row.original.email || '—'}</div>,
        },
        {
            accessorKey: 'address',
            header: 'Address',
            cell: ({ row }) => <div className="max-w-[220px] truncate">{row.original.address || '—'}</div>,
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    className={
                        row.original.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-700'
                    }
                >
                    {row.original.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                </Badge>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        title="View details"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            setDetailsData(row.original);
                            setDetailsOpen(true);
                        }}
                    >
                        <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Edit"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            if (!canUpdate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            setEditData(row.original);
                            setOpen(true);
                        }}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Delete"
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => {
                            if (!canDelete) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            setSelectedItem(row.original);
                            setIsDeleteOpen(true);
                        }}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const { mutate: removeCustomer } = useRemoveB2CCustomer();

    const handleDelete = () => {
        if (!selectedItem?.id) return;
        removeCustomer(selectedItem.id, {
            onSuccess: () => {
                toast.success('Customer deleted successfully');
                setIsDeleteOpen(false);
                setSelectedItem(null);
            },
            onError: (error: any) => {
                const message = error?.response?.data?.message || 'Internal Server Error!';
                setIsDeleteOpen(false);
                toast.error(message, {
                    description: /account|card|loyalty|assign/i.test(message)
                        ? 'This customer has a loyalty account. Deactivate the customer instead.'
                        : undefined,
                });
            },
        });
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') handleFilters(filters);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <DataTable
                    query={query}
                    data={customers?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by name or phone..."
                                value={filters.search || ''}
                                onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                                onKeyDown={handleKeyDown}
                                className="!max-w-sm"
                            />
                            <Select
                                value={filters.status || 'ALL'}
                                onValueChange={(value) => handleFilters({ ...filters, status: value })}
                            >
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    {STATUS_FILTERS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <FilterActionButtons
                                onApplyFilters={() => handleFilters(filters)}
                                onClearClick={clearFilters}
                                showClearButton={showClearButton}
                            />
                        </div>
                        <Button
                            className="flex items-center gap-2"
                            onClick={() => {
                                if (!canCreate) {
                                    setIsPermissionDeniedOpen(true);
                                    return;
                                }
                                setEditData(null);
                                setOpen(true);
                            }}
                        >
                            <Plus className="h-4 w-4" />
                            Add Customer
                        </Button>
                    </div>
                </DataTable>

                <CustomerForm
                    key={editData?.id || 'new'}
                    open={open}
                    editData={editData}
                    onClose={() => {
                        setOpen(false);
                        setEditData(null);
                    }}
                />
                <CustomerDetails
                    open={detailsOpen}
                    customer={detailsData}
                    onClose={() => setDetailsOpen(false)}
                    onEdit={(customer) => {
                        setEditData(customer);
                        setOpen(true);
                        setDetailsOpen(false);
                    }}
                />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete ${selectedItem?.name || 'this customer'}?`}
                    onConfirm={handleDelete}
                />
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to maintain loyalty customers." }}
            />
        </PageLoader>
    );
};

export default Customers;
