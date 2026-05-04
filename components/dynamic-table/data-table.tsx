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
import { ReactNode, useMemo } from 'react';

interface DataTableProps<TData, TQuery> {
    data?: TData[];
    query: UseQueryResult<TQuery> | UseSuspenseQueryResult<TQuery>;
    columns: ColumnDef<TData, any>[];
    onRowClick?: (row: Row<TData>) => void;
    totalRowCount: number;
    pagination?: {
        pageIndex: number;
        pageSize: number;
    };
    setPagination?: React.Dispatch<
        React.SetStateAction<{
            pageIndex: number;
            pageSize: number;
        }>
    >;
    globalFilter?: string;
    viewColumns?: boolean;
    children?: ReactNode;
    rowClassName?: (rowData: TData, row: Row<TData>) => string;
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
    rowClassName,
    children,
}: DataTableProps<TData, TQuery>) {
    // Memoize the table state to prevent unnecessary re-renders
    const tableState = useMemo(
        () => ({
            pagination,
            ...(globalFilter ? { globalFilter } : {}),
        }),
        [pagination, globalFilter],
    );

    // Memoize the pageCount calculation
    const pageCount = useMemo(() => {
        return totalRowCount ? Math.ceil(totalRowCount / (pagination?.pageSize || 10)) : -1;
    }, [totalRowCount, pagination?.pageSize]);

    // Memoize the table configuration
    const tableConfig = useMemo(
        () => ({
            data,
            columns,
            getCoreRowModel: getCoreRowModel(),
            getSortedRowModel: getSortedRowModel(),
            getPaginationRowModel: getPaginationRowModel(),
            getFilteredRowModel: getFilteredRowModel(),
            onPaginationChange: setPagination,
            manualPagination: !!totalRowCount,
            pageCount,
            state: tableState,
        }),
        [data, columns, setPagination, totalRowCount, pageCount, tableState],
    );

    const table = useReactTable(tableConfig);

    // Memoize the pagination condition check
    const shouldShowPagination = useMemo(() => totalRowCount != null && pagination, [totalRowCount, pagination]);

    return (
        <>
            {children && children}

            <TableContent
                table={table}
                query={query}
                columns={columns}
                onRowClick={onRowClick}
                rowClassName={rowClassName}
            />

            <div className="flex items-center justify-between pb-4">
                <div>{viewColumns && <DataTableViewOptions table={table} />}</div>

                {shouldShowPagination && (
                    <div className="self-end">
                        <DataTablePagination table={table} />
                    </div>
                )}
            </div>
        </>
    );
}
