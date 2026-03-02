import { useState } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Eye, Download } from 'lucide-react';
import moment from 'moment';

interface ImportHistoryItem {
    id: string;
    importedBy: string;
    date: string;
    sheetName: string;
    fileUrl: string;
    successCount: number;
    failedCount: number;
    response: {
        successRecords: number;
        failedRecords: number;
        errors: { row: number; errors: string[] }[];
    };
}

const data: ImportHistoryItem[] = [
    {
        id: '1',
        importedBy: 'Ashish Sharma',
        date: '2026-03-01T10:30:00',
        sheetName: 'Stock_Inventory_March.xlsx',
        fileUrl: '#',
        successCount: 45,
        failedCount: 3,
        response: {
            successRecords: 45,
            failedRecords: 3,
            errors: [
                { row: 12, errors: ['Invalid warehouse code'] },
                { row: 18, errors: ['Batch number missing'] },
                { row: 27, errors: ['Negative stock not allowed'] },
            ],
        },
    },
    {
        id: '2',
        importedBy: 'Rahul Verma',
        date: '2026-02-25T14:10:00',
        sheetName: 'Opening_Stock.xlsx',
        fileUrl: '#',
        successCount: 60,
        failedCount: 0,
        response: {
            successRecords: 60,
            failedRecords: 0,
            errors: [],
        },
    },
    {
        id: '3',
        importedBy: 'Neha Singh',
        date: '2026-02-20T09:15:00',
        sheetName: 'Warehouse_A_Update.xlsx',
        fileUrl: '#',
        successCount: 38,
        failedCount: 5,
        response: {
            successRecords: 38,
            failedRecords: 5,
            errors: [
                { row: 5, errors: ['Item code not found'] },
                { row: 14, errors: ['Invalid expiry date format'] },
            ],
        },
    },
    {
        id: '4',
        importedBy: 'Vikram Mehta',
        date: '2026-02-18T16:45:00',
        sheetName: 'Batch_Adjustments.xlsx',
        fileUrl: '#',
        successCount: 22,
        failedCount: 2,
        response: {
            successRecords: 22,
            failedRecords: 2,
            errors: [
                { row: 9, errors: ['Batch already exists'] },
                { row: 17, errors: ['Location required'] },
            ],
        },
    },
    {
        id: '5',
        importedBy: 'Priya Nair',
        date: '2026-02-10T11:20:00',
        sheetName: 'New_Stock_Import.xlsx',
        fileUrl: '#',
        successCount: 75,
        failedCount: 1,
        response: {
            successRecords: 75,
            failedRecords: 1,
            errors: [{ row: 33, errors: ['Unit cost must be greater than 0'] }],
        },
    },
    {
        id: '6',
        importedBy: 'Amit Kulkarni',
        date: '2026-02-05T13:05:00',
        sheetName: 'Stock_Correction_Feb.xlsx',
        fileUrl: '#',
        successCount: 50,
        failedCount: 7,
        response: {
            successRecords: 50,
            failedRecords: 7,
            errors: [
                { row: 4, errors: ['Invalid product description'] },
                { row: 11, errors: ['Warehouse inactive'] },
                { row: 29, errors: ['Duplicate batch number'] },
            ],
        },
    },
];
export default function SimpleImportHistory() {
    const [selected, setSelected] = useState<ImportHistoryItem | null>(null);

    return (
        <>
            <div className="space-y-4 p-4">
                <h2 className="text-lg font-semibold">Import History</h2>

                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Imported By</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Sheet Name</TableHead>
                                <TableHead>Success / Failed</TableHead>
                                <TableHead>Download</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {data.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">{item.importedBy}</TableCell>

                                    <TableCell>{moment(item.date).format('DD MMM, YYYY - hh:mm A')}</TableCell>

                                    <TableCell>{item.sheetName}</TableCell>

                                    <TableCell>
                                        <div className="flex gap-2">
                                            <Badge className="bg-green-100 text-green-700">{item.successCount}</Badge>
                                            <Badge className="bg-red-100 text-red-700">{item.failedCount}</Badge>
                                        </div>
                                    </TableCell>

                                    <TableCell>
                                        <Button size="sm" variant="outline" asChild>
                                            <a href={item.fileUrl} download>
                                                <Download className="mr-1 h-4 w-4" />
                                                Sheet
                                            </a>
                                        </Button>
                                    </TableCell>

                                    <TableCell className="text-right">
                                        <Button size="sm" onClick={() => setSelected(item)}>
                                            <Eye className="mr-1 h-4 w-4" />
                                            Details
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>

            {/* Details Modal */}

            <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
                <DialogContent className="max-w-lg rounded-2xl">
                    <DialogHeader>
                        <DialogTitle>Import Details</DialogTitle>
                    </DialogHeader>

                    {selected && (
                        <div className="space-y-4">
                            {/* Summary */}
                            <div className="bg-muted/40 grid grid-cols-2 gap-4 rounded-xl p-4">
                                <div>
                                    <Label className="text-muted-foreground text-xs">Imported By</Label>
                                    <p className="text-sm font-medium">{selected.importedBy}</p>
                                </div>

                                <div>
                                    <Label className="text-muted-foreground text-xs">Date</Label>
                                    <p className="text-sm font-medium">
                                        {moment(selected.date).format('DD MMM, YYYY - hh:mm A')}
                                    </p>
                                </div>

                                <div className="col-span-2">
                                    <Label className="text-muted-foreground text-xs">Sheet Name</Label>
                                    <p className="text-sm font-medium">{selected.sheetName}</p>
                                </div>
                            </div>

                            {/* Response */}
                            <div className="space-y-3">
                                <Label className="text-muted-foreground">Response :-</Label>

                                <div className="flex gap-4">
                                    <Badge className="bg-green-100 text-green-700">
                                        Success Records: {selected.response.successRecords}
                                    </Badge>
                                    <Badge className="bg-red-100 text-red-700">
                                        Failed Records: {selected.response.failedRecords}
                                    </Badge>
                                </div>

                                {selected.response.errors.length > 0 && (
                                    <div className="bg-muted/30 max-h-[200px] space-y-2 overflow-y-auto rounded-lg border p-3">
                                        {selected.response.errors.map((error, i) => (
                                            <div
                                                key={i}
                                                className="bg-background rounded-md border p-2 text-xs shadow-sm"
                                            >
                                                <p className="text-destructive font-medium">Row {error.row}</p>
                                                <p className="text-muted-foreground">{error.errors.toString()}</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
