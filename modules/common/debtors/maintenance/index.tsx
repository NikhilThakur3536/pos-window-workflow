'use client';

import { TableContent, TableHeaderToggle, TablePagination, TableSearch } from '@/components/table';
import { DataTable } from '@/components/dynamic-table/data-table';
import { Button } from '@/components/ui/button';
import { CompanyCreditor } from '@/types';
import {
    ColumnDef,
    ColumnFiltersState,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    SortingState,
    useReactTable,
    VisibilityState,
} from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { parseAsInteger, useQueryState } from 'nuqs';
import { useMemo, useState } from 'react';
import { StickyActionBar } from '../../creditors/maintenance/maintenance-actions/selected-options';
import MaintenanceModal from './maintenance-modal';
import { FilterProps, useDebtor, useDebtorList } from '@/api-queries/debtor';
import { useGetUserGroupPermissions } from '@/api-queries/user-groups/user-group-permissions';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { PageLoader } from '@/components/custom-components/PageLoader';

// Table Columns
const columns: ColumnDef<CompanyCreditor>[] = [
    { accessorKey: 'accountNumber', header: (data) => <TableHeaderToggle {...data}>Account</TableHeaderToggle> },
    { accessorKey: 'name', header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle> },
    { accessorKey: 'contact', header: (data) => <TableHeaderToggle {...data}>Contact</TableHeaderToggle> },
    { accessorKey: 'telephoneNumberOne', header: (data) => <TableHeaderToggle {...data}>Telephone</TableHeaderToggle> },
    { accessorKey: 'cellphoneNumber', header: (data) => <TableHeaderToggle {...data}>Cellphone</TableHeaderToggle> },
    { accessorKey: 'postalAddress', header: (data) => <TableHeaderToggle {...data}>Address</TableHeaderToggle> },
    { accessorKey: 'emailAddress', header: (data) => <TableHeaderToggle {...data}>Email</TableHeaderToggle> },
    {
        accessorKey: 'sellprice_no',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Sellprice No
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">{row.original?.taxNumber}</div>,
    },
    {
        accessorKey: 'normalrep',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Normal Rep
            </TableHeaderToggle>
        ),
        cell: () => <div className="text-center">—</div>,
    },
    {
        accessorKey: 'terms',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Terms
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">{row.original?.CompanyCreditorBankingInfo?.terms}</div>,
    },
    {
        accessorKey: 'crlimit',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                CR Limit
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-right">{row.original?.CompanyCreditorBankingInfo?.creditLimit}</div>,
    },
    {
        accessorKey: 'balance',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-right">
                Balance
            </TableHeaderToggle>
        ),
        cell: () => <div className="text-right">—</div>,
    },
];

const ITEMS_PER_PAGE = 10;
const initialDebtorListPayload: FilterProps = { limit: 10, offset: 0, status: '', search: '' };

const Maintenance = () => {
    const userGroupPermissions = useGetUserGroupPermissions({})?.data?.data?.rows;
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [pagination, setPagination] = useState<{ pageIndex: number; pageSize: number }>({
        pageIndex: 0,
        pageSize: ITEMS_PER_PAGE,
    });
    const [globalFilter, setGlobalFilter] = useState('');
    const [sorting, setSorting] = useState<SortingState>([]);
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [selectedDebtor, setSelectedDebtor] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [payload, setPayload] = useState<FilterProps>(initialDebtorListPayload);
    const [_, setSearch] = useQueryState('search', { defaultValue: '' });

    const query = useDebtorList(payload as FilterProps);
    const { data: debtor, isLoading } = useDebtor(selectedDebtor || '', !!selectedDebtor && isModalOpen);

    const data = query?.data?.rows || [];
    const totalRowCount = query?.data?.count || 0;

    const table = useReactTable({
        data,
        columns,
        onSortingChange: setSorting,
        onColumnFiltersChange: setColumnFilters,
        getCoreRowModel: getCoreRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onColumnVisibilityChange: setColumnVisibility,
        onGlobalFilterChange: setGlobalFilter,
        onPaginationChange: setPagination,
        rowCount: totalRowCount,
        state: { sorting, columnFilters, columnVisibility, globalFilter, pagination },
    });

    const handleSearch = (uiSearch: string) => {
        table.setGlobalFilter(uiSearch);
        setSearch(uiSearch);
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

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 bg-white px-2">
                <div className="flex items-center justify-between">
                    <TableSearch handleSearch={handleSearch} handleClear={() => handleSearch('')} />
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

                <DataTable
                    query={query}
                    data={data}
                    columns={columns}
                    onRowClick={(row: { original: CompanyCreditor }) => {
                        if (
                            hasPermission(userGroupPermissions, SYSTEM_MODULES.DEBTORS.MAINTENANCE.code, [
                                SYSTEM_PERMISSIONS.UPDATE,
                            ])
                        ) {
                            handleRowClick(row);
                        } else {
                            setIsPermissionDeniedOpen(true);
                        }
                    }}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />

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
                <StickyActionBar
                    table={table}
                    // onEdit={() => {}}
                    // onDelete={() => {}}
                    // onExport={() => {}}
                    // onAdvancedSort={() => {}}
                    // onGridEdit={() => {}}
                    // onCopy={() => {}}
                    // onFilter={() => {}}
                    // onSearch={() => {}}
                    // onDetails={() => {}}
                />
            </div>
        </PageLoader>
    );
};

export default Maintenance;
