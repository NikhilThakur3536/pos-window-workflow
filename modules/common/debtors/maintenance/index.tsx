import { TableHeaderToggle } from '@/components/table';
import { DataTable } from '@/components/dynamic-table/data-table';
import { Button } from '@/components/ui/button';
import { CompanyCreditor } from '@/types';
import { ColumnDef } from '@tanstack/react-table';
import { Edit, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import MaintenanceModal from './maintenance-modal';
import { debtorListFn, FilterProps, useDebtor, useDebtorList, useDeleteDebtorFn } from '@/api-queries/debtor';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { PageLoader } from '@/components/custom-components/PageLoader';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { Input } from '@/components/ui/input';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import ImportModule from '@/components/import-sheets/import-module';
import ExportSheets from '@/components/export-sheets';

const Maintenance = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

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

    const [isModalOpen, setIsModalOpen] = useState(false);

    const query = useDebtorList({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const data = query?.data?.data?.rows || [];
    const totalRowCount = query?.data?.data?.count || 0;

    const [selectedDebtor, setSelectedDebtor] = useState<string | null>(null);
    const { data: debtor, isLoading } = useDebtor(selectedDebtor || '', !!selectedDebtor && isModalOpen);

    const [selectedItem, setSelectedItem] = useState<CompanyCreditor | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

    const columns: ColumnDef<CompanyCreditor>[] = [
        { accessorKey: 'accountNumber', header: (data) => <TableHeaderToggle {...data}>Account</TableHeaderToggle> },
        { accessorKey: 'name', header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle> },
        { accessorKey: 'contact', header: (data) => <TableHeaderToggle {...data}>Contact</TableHeaderToggle> },
        {
            accessorKey: 'telephoneNumberOne',
            header: (data) => <TableHeaderToggle {...data}>Telephone</TableHeaderToggle>,
        },
        {
            accessorKey: 'cellphoneNumber',
            header: (data) => <TableHeaderToggle {...data}>Cellphone</TableHeaderToggle>,
        },
        { accessorKey: 'postalAddress', header: (data) => <TableHeaderToggle {...data}>Address</TableHeaderToggle> },
        { accessorKey: 'emailAddress', header: (data) => <TableHeaderToggle {...data}>Email</TableHeaderToggle> },
        // {
        //     accessorKey: 'sellprice_no',
        //     header: (data) => (
        //         <TableHeaderToggle {...data} className="text-center">
        //             Sellprice No
        //         </TableHeaderToggle>
        //     ),
        //     cell: ({ row }) => <div className="text-center">{row.original?.taxNumber}</div>,
        // },
        // {
        //     accessorKey: 'normalrep',
        //     header: (data) => (
        //         <TableHeaderToggle {...data} className="text-center">
        //             Normal Rep
        //         </TableHeaderToggle>
        //     ),
        //     cell: () => <div className="text-center">—</div>,
        // },
        // {
        //     accessorKey: 'terms',
        //     header: (data) => (
        //         <TableHeaderToggle {...data} className="text-center">
        //             Terms
        //         </TableHeaderToggle>
        //     ),
        //     cell: ({ row }) => <div className="text-center">{row.original?.CompanyCreditorBankingInfo?.terms}</div>,
        // },
        // {
        //     accessorKey: 'crlimit',
        //     header: (data) => (
        //         <TableHeaderToggle {...data} className="text-center">
        //             CR Limit
        //         </TableHeaderToggle>
        //     ),
        //     cell: ({ row }) => (
        //         <div className="text-right">{row.original?.CompanyCreditorBankingInfo?.creditLimit}</div>
        //     ),
        // },
        // {
        //     accessorKey: 'balance',
        //     header: (data) => (
        //         <TableHeaderToggle {...data} className="text-right">
        //             Balance
        //         </TableHeaderToggle>
        //     ),
        //     cell: () => <div className="text-right">—</div>,
        // },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(userGroupPermissions, SYSTEM_MODULES.DEBTORS.MAINTENANCE.code, [
                                    SYSTEM_PERMISSIONS.UPDATE,
                                ])
                            ) {
                                e.stopPropagation();
                                handleRowClick(row);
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
                                hasPermission(userGroupPermissions, SYSTEM_MODULES.DEBTORS.MAINTENANCE.code, [
                                    SYSTEM_PERMISSIONS.DELETE,
                                ])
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

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    const handleRowClick = (row: any) => {
        if (row.original?.id) {
            setSelectedDebtor(row.original.id);
            setIsModalOpen(true);
        }
    };

    const handleAdd = () => {
        setSelectedDebtor(null);
        setIsModalOpen(true);
    };

    const { mutate: removeDebtor } = useDeleteDebtorFn();

    const handleDelete = () => {
        if (selectedItem?.id) {
            removeDebtor(
                { debtorId: selectedItem?.id },
                {
                    onSuccess: () => {
                        setSelectedItem(null);
                        toast.success('Debtor deleted successfully');
                    },
                    onError: (error) => {
                        // @ts-ignore
                        toast.error(error?.response.data.message || 'Internal Server Error!');
                    },
                },
            );
        }
    };

    // Export

    async function downloadCSV() {
        debtorListFn({
            isCsv: true,
            csvLabel: 'Debtors',
            ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        });
    }

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 bg-white px-2 pt-4">
                <DataTable
                    query={query}
                    data={data || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by account, name, cellphone or telephone"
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
                            <ExportSheets downloadCSV={downloadCSV} />

                            <ImportModule
                                module="Debtors"
                                route="companyDebtor"
                                noLabel
                                hasPermission={hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES.DEBTORS.MAINTENANCE.code,
                                    [SYSTEM_PERMISSIONS.CREATE],
                                )}
                            />

                            <Button
                                onClick={() => {
                                    if (
                                        hasPermission(userGroupPermissions, SYSTEM_MODULES.DEBTORS.MAINTENANCE.code, [
                                            SYSTEM_PERMISSIONS.CREATE,
                                        ])
                                    ) {
                                        handleAdd();
                                    } else {
                                        setIsPermissionDeniedOpen(true);
                                    }
                                }}
                                className="flex items-center gap-2"
                            >
                                <Plus className="h-4 w-4" />
                                Add Debtor
                            </Button>
                        </div>
                    </div>
                </DataTable>

                <MaintenanceModal
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    debtor={isModalOpen && debtor ? debtor : null}
                    isLoading={isLoading}
                />

                <ViewAccessDeniedDialog
                    open={isPermissionDeniedOpen}
                    onClose={() => setIsPermissionDeniedOpen(false)}
                    options={{ description: "You don't have access to add/update debtors." }}
                />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete ${selectedItem?.name}`}
                    onConfirm={handleDelete}
                />
            </div>
        </PageLoader>
    );
};

export default Maintenance;
