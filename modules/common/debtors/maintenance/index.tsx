import { TableContent, TableHeaderToggle, TablePagination, TableSearch } from '@/components/table';
import { queryOptions, useQuery } from '@tanstack/react-query';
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
    Row,
} from '@tanstack/react-table';
import { parseAsInteger, useQueryState } from 'nuqs';
import { useMemo, useState } from 'react';
import MaintenanceModal from './maintenance-modal';
import { Checkbox } from '@/components/ui/checkbox';
import { StickyActionBar } from '../../creditors/maintenance/maintenance-actions/selected-options';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';

export interface DebtorMaintenanceData {
    account: string;
    name: string;
    contact: string;
    telephone: string;
    cellphone: string;
    address: string;
    email: string;
    sellprice_no: number;
    normalrep: number;
    terms: number;
    crlimit: number;
    balance: number;
}

export const listData: DebtorMaintenanceData[] = [
    {
        account: '57',
        name: '',
        contact: '',
        telephone: '',
        cellphone: '',
        address: '',
        email: '',
        sellprice_no: 7,
        normalrep: 1,
        terms: 0,
        crlimit: 0,
        balance: 0,
    },
    {
        account: '588',
        name: 'Joe',
        contact: '',
        telephone: '0123456789',
        cellphone: '0987654321',
        address: '123 Street',
        email: 'joe@example.com',
        sellprice_no: 7,
        normalrep: 1,
        terms: 0,
        crlimit: 0,
        balance: 1200.5,
    },
    {
        account: '848',
        name: 'Debtor2',
        contact: 'John',
        telephone: '011223344',
        cellphone: '099887766',
        address: '456 Avenue',
        email: 'debtor2@example.com',
        sellprice_no: 7,
        normalrep: 1,
        terms: 0,
        crlimit: 5000,
        balance: -200.0,
    },
    {
        account: 'DEBTOR1',
        name: 'Debtor1',
        contact: '',
        telephone: '',
        cellphone: '',
        address: '',
        email: '',
        sellprice_no: 7,
        normalrep: 1,
        terms: 0,
        crlimit: 0,
        balance: 58951.0,
    },
    {
        account: 'DEBTOR2',
        name: 'Debtor2',
        contact: 'Jane',
        telephone: '045678123',
        cellphone: '0789123456',
        address: '789 Road',
        email: 'debtor2@example.com',
        sellprice_no: 7,
        normalrep: 1,
        terms: 0,
        crlimit: 2000,
        balance: 2500.5,
    },
    {
        account: '900',
        name: 'Mark',
        contact: 'Sam',
        telephone: '0123987654',
        cellphone: '097653421',
        address: '456 St',
        email: 'mark@example.com',
        sellprice_no: 5,
        normalrep: 2,
        terms: 30,
        crlimit: 10000,
        balance: 0,
    },
    {
        account: '901',
        name: 'Lucy',
        contact: 'Ella',
        telephone: '021345678',
        cellphone: '091234567',
        address: 'Central Blvd',
        email: 'lucy@example.com',
        sellprice_no: 6,
        normalrep: 3,
        terms: 15,
        crlimit: 15000,
        balance: 450.75,
    },
    {
        account: '902',
        name: 'Tom',
        contact: 'Jerry',
        telephone: '031234567',
        cellphone: '093456789',
        address: 'Market Street',
        email: 'tom@example.com',
        sellprice_no: 4,
        normalrep: 1,
        terms: 45,
        crlimit: 8000,
        balance: -50,
    },
    {
        account: '903',
        name: 'Anna',
        contact: '',
        telephone: '',
        cellphone: '',
        address: 'Ocean Drive',
        email: 'anna@example.com',
        sellprice_no: 7,
        normalrep: 1,
        terms: 0,
        crlimit: 0,
        balance: 9000,
    },
    {
        account: '904',
        name: 'Paul',
        contact: 'Mike',
        telephone: '041234567',
        cellphone: '094567890',
        address: 'Sunset Blvd',
        email: 'paul@example.com',
        sellprice_no: 7,
        normalrep: 1,
        terms: 60,
        crlimit: 2500,
        balance: -500,
    },
];

const columns: ColumnDef<DebtorMaintenanceData>[] = [
    {
        id: 'select',
        header: ({ table }) => (
            <Checkbox
                checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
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
    { accessorKey: 'account', header: (data) => <TableHeaderToggle {...data}>Account</TableHeaderToggle> },
    { accessorKey: 'name', header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle> },
    { accessorKey: 'contact', header: (data) => <TableHeaderToggle {...data}>Contact</TableHeaderToggle> },
    { accessorKey: 'telephone', header: (data) => <TableHeaderToggle {...data}>Telephone</TableHeaderToggle> },
    { accessorKey: 'cellphone', header: (data) => <TableHeaderToggle {...data}>Cellphone</TableHeaderToggle> },
    { accessorKey: 'address', header: (data) => <TableHeaderToggle {...data}>Address</TableHeaderToggle> },
    { accessorKey: 'email', header: (data) => <TableHeaderToggle {...data}>Email</TableHeaderToggle> },
    {
        accessorKey: 'sellprice_no',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Sellprice_No
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">{row.original.sellprice_no}</div>,
    },
    {
        accessorKey: 'normalrep',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Normal Rep
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">{row.original.normalrep}</div>,
    },
    {
        accessorKey: 'terms',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                Terms
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-center">{row.original.terms}</div>,
    },
    {
        accessorKey: 'crlimit',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-center">
                CRLIMIT
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-right">{row.original.crlimit}</div>,
    },
    {
        accessorKey: 'balance',
        header: (data) => (
            <TableHeaderToggle {...data} className="text-right">
                Balance
            </TableHeaderToggle>
        ),
        cell: ({ row }) => <div className="text-right">{row.original.balance}</div>,
    },
];

const ITEMS_PER_PAGE = 10;

const listDataQueryOptions = ({ limit = 10, offset = 0, searchKey = '' } = {}) =>
    queryOptions({
        queryKey: ['list-data', { limit, offset, searchKey }],
        queryFn: async () => {
            await new Promise((resolve) => setTimeout(resolve, 300));
            return listData;
        },
    });

const Maintenance = () => {
    const [page, setPage] = useQueryState('page', parseAsInteger.withDefault(1));
    const [_, setSearch] = useQueryState('search', { defaultValue: '' });
    const [sorting, setSorting] = useState<SortingState>([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
    const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
    const [rowSelection, setRowSelection] = useState({});
    const [selectedDebtor, setSelectedDebtor] = useState<DebtorMaintenanceData | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const hasSelectedRows = Object.keys(rowSelection).length > 0;

    const pagination = useMemo(
        () => ({
            pageIndex: page - 1,
            pageSize: ITEMS_PER_PAGE,
        }),
        [page],
    );

    const listDataApi = useQuery(listDataQueryOptions({}));
    const data = listDataApi.data || [];
    const totalRowCount = data.length;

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
        setSelectedDebtor(row.original);
        setIsModalOpen(true);
    };


    const handleAdd = () => {
        setSelectedDebtor(null);
        setIsModalOpen(true);
    };


    return (
        <div className="w-full bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
                <TableSearch handleSearch={handleSearch} handleClear={handleClear} />
                <Button
                    onClick={handleAdd}
                    className="flex items-center gap-1 bg-green-600 p-2 text-white hover:bg-green-700"
                    aria-label="Add new item"
                >
                    <Plus className="h-5 w-5" />
                    <span className="text-xs">Add</span>
                </Button>
            </div>

            <TableContent table={table} query={listDataApi} columns={columns} onRowClick={handleRowClick} />
            <TablePagination table={table} pagination={pagination} totalRowCount={totalRowCount} />

            <MaintenanceModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} data={selectedDebtor} />
            <StickyActionBar
                hasSelectedRows={hasSelectedRows}
                selectedCount={Object.keys(rowSelection).length}
                onEdit={() => {}}
                onDelete={() => {}}
                onExport={() => {}}
                onAdvancedSort={() => {}}
                onGridEdit={() => {}}
            />
        </div>
    );
};

export default Maintenance;
