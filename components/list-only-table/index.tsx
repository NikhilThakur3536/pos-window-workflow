'use client';

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import type * as React from 'react';

interface Column {
    key: string;
    label: string;
    className?: string;
    render?: (row: any, index: number) => React.ReactNode;
}

interface ListOnlyTableProps {
    columns: Column[];
    data: any[];
    onRowClick?: (row: any, index: number) => void;
    onRowDoubleClick?: (row: any, index: number) => void;
    selectedRowKey?: string | number | null;
    rowKeyExtractor?: (row: any) => string | number;
    showLineComments?: boolean;
    lineCommentExtractor?: (row: any) => string;
}

export function ListOnlyTable({
    columns,
    data,
    onRowClick,
    onRowDoubleClick,
    selectedRowKey,
    rowKeyExtractor = (row) => row.code,
    showLineComments = false,
    lineCommentExtractor = (row) => row.lineComment,
}: ListOnlyTableProps) {
    return (
        <div className="overflow-hidden rounded-md border bg-white">
            <Table>
                <TableHeader>
                    <TableRow>
                        {columns.map((col) => (
                            <TableHead key={col.key} className={`text-xs font-semibold ${col.className || ''}`}>
                                {col.label}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {data.map((row, index) => {
                        const rowKey = rowKeyExtractor(row);
                        const isSelected = selectedRowKey !== undefined && rowKey === selectedRowKey;
                        const lineComment = showLineComments ? lineCommentExtractor(row) : null;

                        return (
                            <>
                                <TableRow
                                    key={rowKey}
                                    className={`cursor-pointer text-xs hover:bg-gray-50 ${isSelected ? 'bg-blue-50 hover:bg-blue-100' : ''} ${lineComment ? 'border-b-0 pb-0' : ''}`}
                                    onClick={(e) => {
                                        if (e.detail === 1) {
                                            onRowClick?.(row, index);
                                        }
                                    }}
                                    onDoubleClick={(e) => {
                                        onRowDoubleClick?.(row, index);
                                    }}
                                >
                                    {columns.map((col) => (
                                        <TableCell key={col.key} className={col.className || ''}>
                                            {col.key === 'description' && typeof row[col.key] === 'string' ? (
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <span className="block truncate">{row[col.key]}</span>
                                                        </TooltipTrigger>
                                                        <TooltipContent className="max-w-xs">
                                                            <p>{row[col.key]}</p>
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            ) : col.render ? (
                                                col.render(row, index)
                                            ) : (
                                                (row[col.key] ?? '').toString()
                                            )}
                                        </TableCell>
                                    ))}
                                </TableRow>

                                {lineComment && (
                                    <TableRow key={`${rowKey}-comment`}>
                                        <TableCell colSpan={columns.length} className="py-0 text-sm font-semibold">
                                            {lineComment}
                                        </TableCell>
                                    </TableRow>
                                )}
                            </>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
