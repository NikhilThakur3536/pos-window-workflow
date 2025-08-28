import {
    ColumnDef,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    useReactTable,
    Row,
} from '@tanstack/react-table';
import { TableContent, TablePagination } from '@/components/table';
import { UseQueryResult, UseSuspenseQueryResult } from '@tanstack/react-query';

interface DataTableProps<TData, TQuery> {
    data?: TData[];
    query: UseQueryResult<TQuery> | UseSuspenseQueryResult<TQuery>;
    columns: ColumnDef<TData, any>[];
    onRowClick?: (row: Row<TData>) => void;
    totalRowCount: number;
    pagination: {
        pageIndex: number;
        pageSize: number;
    };
    setPagination: React.Dispatch<
        React.SetStateAction<{
            pageIndex: number;
            pageSize: number;
        }>
    >;
}

export function DataTable<TData, TQuery>({
    query,
    data = [],
    columns,
    onRowClick,
    pagination,
    setPagination,
    totalRowCount,
}: DataTableProps<TData, TQuery>) {
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onPaginationChange: setPagination,
        state: {
            pagination,
        },
    });

    return (
        <>
            <TableContent table={table} query={query} columns={columns} onRowClick={onRowClick} />
            <TablePagination table={table} pagination={pagination} totalRowCount={totalRowCount} />
        </>
    );
}
