import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Plus, Power } from 'lucide-react';
import MembershipForm from './membership-form';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    useGetMemberships,
    FilterProps,
    useRemoveMembership,
    useUpdateMembership,
    MembershipDetails,
    describeMembershipRules,
} from '@/api-queries/loyalty/memberships';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';

const STATUS_FILTERS = [
    { label: 'All statuses', value: 'ALL' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
];

const Memberships = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [selectedItem, setSelectedItem] = useState<MembershipDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

    const initialFilters = {
        search: '',
        status: 'ALL',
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
    } = useTableFilters<FilterProps & { status: string }>(initialFilters);

    const query = useGetMemberships({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.status && appliedFilters.status !== 'ALL' ? { status: appliedFilters.status } : {}),
    });
    const { data: memberships, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const canUpdate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.UPDATE,
    ]);
    const canCreate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.CREATE,
    ]);
    const canDelete = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.DELETE,
    ]);

    const { mutate: updateMembership } = useUpdateMembership();

    const columns: ColumnDef<MembershipDetails>[] = [
        {
            accessorKey: 'name',
            header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('name')}</div>,
        },
        {
            accessorKey: 'code',
            header: (data) => <TableHeaderToggle {...data}>Code</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('code')}</div>,
        },
        {
            accessorKey: 'pointsPerSpending',
            header: 'Spend per point',
            cell: ({ row }) => {
                const value = Number(row.original.pointsPerSpending);
                return <div>{value > 0 ? value : 'Disabled'}</div>;
            },
        },
        {
            accessorKey: 'redeemRate',
            header: 'Value per point',
            cell: ({ row }) => {
                const value = Number(row.original.redeemRate);
                return <div>{value > 0 ? value : 'Disabled'}</div>;
            },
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
            id: 'rules',
            header: 'Rules',
            cell: ({ row }) => {
                const rules = describeMembershipRules(row.original);
                return (
                    <div
                        title={rules}
                        className="line-clamp-2 min-w-0 max-w-[280px] break-words whitespace-normal text-xs leading-5 text-gray-600"
                    >
                        {rules}
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: ({}) => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        title={row.original.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        onClick={(e) => {
                            if (!canUpdate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            e.stopPropagation();
                            updateMembership(
                                {
                                    id: row.original.id,
                                    status: row.original.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                },
                                {
                                    onSuccess: () => toast.success('Membership status updated'),
                                    onError: (error: any) =>
                                        toast.error(error?.response?.data?.message || 'Internal Server Error!'),
                                },
                            );
                        }}
                        className="h-8 w-8 p-0"
                    >
                        <Power className="h-4 w-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (canUpdate) {
                                e.stopPropagation();
                                onEditData(row.original);
                            } else {
                                setIsPermissionDeniedOpen(true);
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
                            if (canDelete) {
                                e.preventDefault();
                                setSelectedItem(row.original);
                                setIsDeleteOpen(true);
                            } else {
                                setIsPermissionDeniedOpen(true);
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
    const [editData, setEditData] = useState<MembershipDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: MembershipDetails) => {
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

    const { mutate: removeMembership } = useRemoveMembership();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeMembership(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    setIsDeleteOpen(false);
                    toast.success('Membership deleted successfully');
                },
                onError: (error: any) => {
                    // Assigned plans cannot be deleted; surface the backend message and
                    // point the user at deactivation instead of guessing.
                    const message = error?.response?.data?.message || 'Internal Server Error!';
                    setIsDeleteOpen(false);
                    toast.error(message, {
                        description: /assign|use|referenc/i.test(message)
                            ? 'Deactivate the plan instead of deleting it.'
                            : undefined,
                    });
                },
            });
    };

    const onClosePermissionDenied = () => {
        setIsPermissionDeniedOpen(false);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <DataTable
                    query={query}
                    data={memberships?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by membership name..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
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
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                        <Button
                            onClick={() => {
                                if (canCreate) {
                                    onAddData();
                                } else {
                                    setIsPermissionDeniedOpen(true);
                                }
                            }}
                            className="flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Add Membership
                        </Button>
                    </div>
                </DataTable>

                <MembershipForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete ${selectedItem?.name}`}
                    onConfirm={handleDelete}
                />
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={onClosePermissionDenied}
                options={{ description: "You don't have access to add/update the loyalty modules." }}
            />
        </PageLoader>
    );
};

export default Memberships;
