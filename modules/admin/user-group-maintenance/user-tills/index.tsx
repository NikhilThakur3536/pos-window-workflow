import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Plus, ArrowLeft } from 'lucide-react';
import UserTillForm from './user-till-form';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { toast } from 'sonner';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import { useGetUserTills, FilterProps, UserTillDetails, useRemoveUserTill } from '@/api-queries/user/user-tills';
import { UserDetails } from '@/api-queries/user';

interface UserTillsProp {
    user: UserDetails;
    onBack: () => void;
}

const UserTills = ({ user, onBack }: UserTillsProp) => {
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

    const query = useGetUserTills({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        userId: user.id,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: userTills, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;
    const tableData = useMemo(() => userTills?.data?.rows || [], [userTills?.data?.rows]);

    const columns: ColumnDef<UserTillDetails>[] = [
        {
            accessorKey: 'till',
            header: 'Till Number',
            cell: ({ row }) => <div>{row?.original?.till?.tillNumber}</div>,
        },
        {
            accessorKey: 'name',
            header: 'Till Name',
            cell: ({ row }) => <div>{row?.original?.till?.name}</div>,
        },
        {
            accessorKey: 'terminalId',
            header: 'Terminal ID',
            cell: ({ row }) => <div>{row?.original?.till?.terminalId}</div>,
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button variant="ghost" size="sm" onClick={(e) => onEditData(row.original)} className="h-8 w-8 p-0">
                        <Edit className="h-4 w-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(row.original.id)}
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<UserTillDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setOpen(true);
    };

    const onEditData = (data: UserTillDetails) => {
        setEditData(data);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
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

    const { mutate: removeUserTills } = useRemoveUserTill();

    const handleDelete = (id: string) => {
        if (id)
            removeUserTills(id, {
                onSuccess: () => {
                    toast.success('User Till deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response.data.message || 'Internal Server Error!');
                },
            });
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2">
                <DataTable
                    query={query}
                    data={tableData || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by till name, code or terminal id..."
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

                        <div className="flex gap-2">
                            <Button className="d-flex items-center gap-2" variant="secondary" onClick={onBack}>
                                <ArrowLeft /> Back
                            </Button>

                            <Button onClick={onAddData} className="flex items-center gap-2">
                                <Plus className="h-4 w-4" />
                                Assign Till to {user?.firstName}
                            </Button>
                        </div>
                    </div>
                </DataTable>

                {open && (
                    <UserTillForm
                        open={open}
                        onClose={onClose}
                        userId={user?.id}
                        userType={user?.userType}
                        companyDebtorId={user?.companyDebtorId}
                        editData={editData}
                        key={editData?.id || null}
                    />
                )}
            </div>
        </PageLoader>
    );
};

export default UserTills;
