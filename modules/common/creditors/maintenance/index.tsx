import { TableContent, TableHeaderToggle, TablePagination, TableSearch, SelectionStatus } from '@/components/table';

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
import { parseAsInteger, useQueryState } from 'nuqs';
import { useMemo, useState } from 'react';
import MaintenanceModal from './maintenance-modal';
import { Checkbox } from '@/components/ui/checkbox';
import { useCreditorList } from '@/api/creditor';
import { CompanyCreditor } from '@/types';



const columns: ColumnDef<CompanyCreditor>[] = [
    {
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && 'indeterminate')
                }
                onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                aria-label="Select all"
            />
        ),
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label="Select row"
                onClick={(e) => e.stopPropagation()}
            />
        ),
        enableSorting: false,
        enableHiding: false,
    },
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
                Sellprice_No
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">{row.original?.taxNumber}</div>,    //selleprice number aayaga yaha
    },
    {
        accessorKey: 'normalrep',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Normal Rep
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">__</div>,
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
                CRLIMIT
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
        cell: ({ row }) => <div className="text-right">__</div>,
    },
];


const ITEMS_PER_PAGE = 10;


export interface CreditorListPayload {
    limit: number,
    offset: number,
    filters: {
        status:string,
        search:string,
    }
}

const initialCreditorListPayload: CreditorListPayload = {
    limit: 10,
    offset: 0,
    filters: {
        status: '',
        search: '',
    }
}

const Maintenance = () => {
    const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
    const [_, setSearch] = useQueryState('search', { defaultValue: '' });
    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});
    const [selectedCreditor, setSelectedCreditor] = useState<CompanyCreditor | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    
    const [payload, setPayload] = useState<CreditorListPayload>(initialCreditorListPayload);

    const query = useCreditorList(payload as CreditorListPayload);

    const data = query?.data?.rows || [];
    const totalRowCount = query?.data?.count || 0;


    const hasSelectedRows = Object.keys(rowSelection).length > 0;

    const pagination = useMemo(
        () => ({
            pageIndex: page - 1,
            pageSize: ITEMS_PER_PAGE,
        }),
        [page],
    );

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
        onRowSelectionChange: setRowSelection,
        onGlobalFilterChange: setGlobalFilter,
        onPaginationChange: (updater) => {
            const newPagination = typeof updater === 'function' ? updater(pagination) : updater;
            const newPage = newPagination.pageIndex + 1;
            setPage(newPage);
        },
        rowCount: totalRowCount,
        state: {
            sorting,
            columnFilters,
            columnVisibility,
            rowSelection,
            globalFilter,
            pagination,
        },
    });

   
    const getSelectedRowIds = () => {
        return Object.keys(rowSelection);
    };

    const clearSelection = () => {
        setRowSelection({});
    };

    const handleSearch = (uiSearch: string) => {
        table.setGlobalFilter(uiSearch);
        setSearch(uiSearch);
    };

    const handleClear = () => {
        table.setGlobalFilter('');
        setSearch('');
    };

    const handleRowClick = (row: any) => {
        setSelectedCreditor(row.original);
        setIsModalOpen(true);
    };

    return (
        <div className="w-full bg-white p-4">
            <SelectionStatus
                rowSelection={rowSelection}
                onClearSelection={clearSelection}
            />
            <TableSearch handleSearch={handleSearch} handleClear={handleClear} />
            <TableContent table={table} query={query} columns={columns} onRowClick={handleRowClick} />
            <TablePagination table={table} pagination={pagination} totalRowCount={totalRowCount} />

            <MaintenanceModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} data={selectedCreditor} />
        </div>
    );
};

export default Maintenance;
