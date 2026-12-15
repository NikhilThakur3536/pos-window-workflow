import { ReactNode } from 'react';
import moment from 'moment';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Block, num, text } from './values';

export interface RecordColumn {
    label: string;
    numeric?: boolean;
    render: (row: Block) => ReactNode;
}

export const money = (symbol: string, value: unknown) => {
    const n = num(value);
    return n === undefined ? '—' : `${symbol} ${n.toFixed(2)}`;
};

export const plain = (value: unknown) => text(value) || '—';

export const dateTime = (value: unknown) => {
    const raw = text(value);
    if (!raw) return '—';
    const parsed = moment(raw);
    return parsed.isValid() ? parsed.format('DD MMM YYYY, HH:mm') : raw;
};

export function RecordTable({ columns, rows, empty }: { columns: RecordColumn[]; rows: Block[]; empty?: string }) {
    return (
        <div className="max-h-80 overflow-auto rounded-md border bg-white">
            <Table>
                <TableHeader>
                    <TableRow>
                        {columns.map((column) => (
                            <TableHead key={column.label} className={column.numeric ? 'text-right' : ''}>
                                {column.label}
                            </TableHead>
                        ))}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {rows.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={columns.length} className="text-center text-gray-500">
                                {empty || 'No records.'}
                            </TableCell>
                        </TableRow>
                    ) : (
                        rows.map((row, index) => (
                            <TableRow key={text(row.id) || index}>
                                {columns.map((column) => (
                                    <TableCell
                                        key={column.label}
                                        className={column.numeric ? 'text-right tabular-nums' : ''}
                                    >
                                        {column.render(row)}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))
                    )}
                </TableBody>
            </Table>
        </div>
    );
}
