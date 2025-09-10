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
import DataTablePagination from '../list-only-table/data-table-pagination';
import { DataTableViewOptions } from './table-view-options';
import { ReactNode } from 'react';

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
    globalFilter?: string;
    viewColumns?: boolean;
    children?: ReactNode;
}

export function DataTable<TData, TQuery>({
    query,
    data = [],
    columns,
    onRowClick,
    pagination,
    setPagination,
    totalRowCount,
    globalFilter = '',
    viewColumns = true,
    children,
}: DataTableProps<TData, TQuery>) {
    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        onPaginationChange: setPagination,
        manualPagination: !!totalRowCount,
        pageCount: totalRowCount ? Math.ceil(totalRowCount / (pagination?.pageSize || 10)) : -1,
        state: {
            pagination,
            globalFilter,
        },
    });

    return (
        <>
            {children && children}

            <TableContent table={table} query={query} columns={columns} onRowClick={onRowClick} />

            <div className="flex items-center justify-between pb-4">
                <div>{viewColumns && <DataTableViewOptions table={table} />}</div>

                {totalRowCount != null && pagination && (
                    <div className="self-end">
                        <DataTablePagination table={table} />
                    </div>
                )}
            </div>
        </>
    );
}
