import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Settings, Trash2, Plus, UserCog } from 'lucide-react';
import UserGroupForm from './user-group-form';
import { TableHeaderToggle, TableSearch } from '@/components/table';
import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
import { useGetUserGroups, useRemoveUserGroup, UserGroupDetails } from '@/api-queries/user-groups';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import UserGroupSettings from './user-group-settings';

const UserGroups = () => {
    const [selectedItem, setSelectedItem] = useState<UserGroupDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);

    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [globalFilter, setGlobalFilter] = useState('');

    const query = useGetUserGroups({});
    const { data: userGroups, isLoading } = query;
    const totalRowCount = query?.data?.count || 0;

    const columns: ColumnDef<UserGroupDetails>[] = [
        {
            accessorKey: 'name',
            header: (data) => <TableHeaderToggle {...data}>Group Name</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('name')}</div>,
        },
        {
            accessorKey: 'groupCode',
            header: (data) => (
                <TableHeaderToggle {...data} className="w-full justify-center text-center">
                    Group Code
                </TableHeaderToggle>
            ),
            cell: ({ row }) => <div className="text-center">{row.getValue('groupCode') || 'N/A'}</div>,
        },
        {
            accessorKey: 'description',
            header: 'Description',
            cell: ({ row }) => <div>{row.getValue('description')}</div>,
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
                            e.stopPropagation();
                            onEditData(row.original);
                        }}
                        className="h-8 w-8 p-0"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleSettings(row.original);
                        }}
                        className="h-8 w-8 p-0"
                        title="Assign Module & Permissions"
                    >
                        <UserCog className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            e.preventDefault();
                            setSelectedItem(row.original);
                            setIsDeleteOpen(true);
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
    const [editData, setEditData] = useState<UserGroupDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: UserGroupDetails) => {
        setEditData(data);
        setSelectedItem(null);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(false);
    };

    const handleSettings = (group: UserGroupDetails) => {
        setSelectedItem(group);
        setIsSettingsOpen(true);
    };

    const handleSettingsClose = () => {
        setSelectedItem(null);
        setIsSettingsOpen(false);
    };

    const handleSearch = (searchValue: string) => {
        setGlobalFilter(searchValue);
    };

    const handleClear = () => {
        setGlobalFilter('');
    };

    const { mutate: removeUserGroup } = useRemoveUserGroup();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeUserGroup(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    toast.success('User Group deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response.data.message || 'Internal Server Error!');
                },
            });
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 px-2">
                {isSettingsOpen && selectedItem ? (
                    <UserGroupSettings
                        onSettingsClose={handleSettingsClose}
                        selectedUserGroup={selectedItem}
                        key={selectedItem?.id}
                    />
                ) : (
                    <>
                        <div className="flex items-center justify-between">
                            <TableSearch handleSearch={handleSearch} handleClear={handleClear} />

                            <Button onClick={onAddData} className="flex items-center gap-2">
                                <Plus className="h-4 w-4" />
                                Add Group
                            </Button>
                        </div>

                        <DataTable
                            query={query}
                            data={userGroups?.data || []}
                            columns={columns}
                            onRowClick={(row) => setSelectedItem(row.original)}
                            pagination={pagination}
                            setPagination={setPagination}
                            totalRowCount={totalRowCount}
                        />

                        <UserGroupForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                        <DeleteConfirmation
                            open={isDeleteOpen}
                            onClose={() => setIsDeleteOpen(false)}
                            title={`Are you sure you want to delete ${selectedItem?.name}`}
                            onConfirm={handleDelete}
                        />
                    </>
                )}
            </div>
        </PageLoader>
    );
};

export default UserGroups;
