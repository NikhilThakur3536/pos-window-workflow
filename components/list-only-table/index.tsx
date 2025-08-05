import * as React from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Column {
    key: string;
    label: string;
    className?: string;
    render?: (row: any, index: number) => React.ReactNode;
}

interface ListOnlyTableProps {
    columns: Column[];
    data: any[];
    onEdit?: (row: any) => void;
    onDelete?: (id: string | number) => void;
}

export function ListOnlyTable({ columns, data, onEdit, onDelete }: ListOnlyTableProps) {
    return (
        <div className="rounded-md border bg-white">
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
                    {data.map((row, index) => (
                        <TableRow key={index} className="text-xs">
                            {columns.map((col) => (
                                <TableCell key={col.key} className={col.className || ''}>
                                    {col.render ? col.render(row, index) : (row[col.key] ?? '').toString()}
                                </TableCell>
                            ))}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </div>
    );
}
