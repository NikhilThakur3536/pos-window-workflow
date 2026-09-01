'use client';

import { useState, type ComponentType } from 'react';
import { type ColumnDef, type PaginationState, type UseQueryResult } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import ExportSheets from '@/components/export-sheets';
import { InvoiceCheckingFilter } from '@/api-queries/invoice-checking';

export interface InvoiceCheckingColumn {
    key: string;
    header: string;
    render?: (row: Record<string, unknown>) => React.ReactNode;
}

export interface InvoiceCheckingDateFilter extends InvoiceCheckingFilter {
    fromDate?: string;
    toDate?: string;
}

interface InvoiceCheckingReportProps {
    title: string;
    useReport: (props: InvoiceCheckingDateFilter) => UseQueryResult<any, unknown>;
    getReport: (params: InvoiceCheckingFilter) => void;
    columns: InvoiceCheckingColumn[];
}

const InvoiceCheckingReport = ({ title, useReport, getReport, columns }: InvoiceCheckingReportProps) => {
    const initialFilters: InvoiceCheckingDateFilter = { search: '', fromDate: '', toDate: '' };

    const { filters, setFilters, handleFilters, clearFilters, appliedFilters, showClearButton } =
        useTableFilters<InvoiceCheckingDateFilter>(initialFilters);

    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

    const query = useReport({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.fromDate ? { fromDate: appliedFilters?.fromDate } : {}),
        ...(appliedFilters?.toDate ? { toDate: appliedFilters?.toDate } : {}),
    });

    const totalRowCount = query?.data?.data?.count || 0;

    const colDefs: ColumnDef<Record<string, unknown>>[] = columns.map((col) => ({
        accessorKey: col.key,
        header: col.header,
        cell: ({ row }) => {
            if (col.render) return col.render(row.original);
            const value = row.original[col.key];
            if (value === null || value === undefined) return '—';
            if (typeof value === 'boolean') return value ? 'Yes' : 'No';
            return String(value);
        },
    }));

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleFilters(filters);
    };

    function downloadCSV() {
        getReport({
            isCsv: true,
            csvLabel: title,
            ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
            ...(appliedFilters?.fromDate ? { fromDate: appliedFilters?.fromDate } : {}),
            ...(appliedFilters?.toDate ? { toDate: appliedFilters?.toDate } : {}),
        });
    }

    return (
        <PageLoader isLoading={query?.isLoading}>
            <div className="space-y-2 p-3">
                <DataTable
                    query={query}
                    data={query?.data?.data?.rows || []}
                    columns={colDefs}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <Input
                            placeholder="Search..."
                            value={filters.search || ''}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="!max-w-sm"
                        />
                        <FilterActionButtons
                            onApplyFilters={() => handleFilters(filters)}
                            onClearClick={clearFilters}
                            showClearButton={showClearButton}
                        />
                        <div className="flex items-center gap-2">
                            <Input
                                type="date"
                                className="h-8 w-40 text-xs"
                                value={filters.fromDate || ''}
                                onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
                            />
                            <span className="text-xs text-muted-foreground">to</span>
                            <Input
                                type="date"
                                className="h-8 w-40 text-xs"
                                value={filters.toDate || ''}
                                onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
                            />
                        </div>
                        <div className="ml-auto flex items-center">
                            <ExportSheets downloadCSV={downloadCSV} title={title} />
                        </div>
                    </div>
                </DataTable>
            </div>
        </PageLoader>
    );
};

export default InvoiceCheckingReport;
