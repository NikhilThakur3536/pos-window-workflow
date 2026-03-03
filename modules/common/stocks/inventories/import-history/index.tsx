import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Eye, Download, Printer } from 'lucide-react';
import moment from 'moment';
import { useRouter } from 'next/router';
import { useState } from 'react';
import { StockPrintLabelItem, StockPrintLabels } from '@/components/custom-components/print-labels';

interface ImportHistoryItem {
    id: string;
    importedBy: string;
    date: string;
    sheetName: string;
    fileUrl: string;
    successCount: number;
    failedCount: number;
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
    },
    {
        id: '2',
        importedBy: 'Rahul Verma',
        date: '2026-02-25T14:10:00',
        sheetName: 'Opening_Stock.xlsx',
        fileUrl: '#',
        successCount: 60,
        failedCount: 0,
    },
    {
        id: '3',
        importedBy: 'Neha Singh',
        date: '2026-02-20T09:15:00',
        sheetName: 'Warehouse_A_Update.xlsx',
        fileUrl: '#',
        successCount: 38,
        failedCount: 5,
    },
    {
        id: '4',
        importedBy: 'Vikram Mehta',
        date: '2026-02-18T16:45:00',
        sheetName: 'Batch_Adjustments.xlsx',
        fileUrl: '#',
        successCount: 22,
        failedCount: 2,
    },
    {
        id: '5',
        importedBy: 'Priya Nair',
        date: '2026-02-10T11:20:00',
        sheetName: 'New_Stock_Import.xlsx',
        fileUrl: '#',
        successCount: 75,
        failedCount: 1,
    },
    {
        id: '6',
        importedBy: 'Amit Kulkarni',
        date: '2026-02-05T13:05:00',
        sheetName: 'Stock_Correction_Feb.xlsx',
        fileUrl: '#',
        successCount: 50,
        failedCount: 7,
    },
];

export default function ImportHistory() {
    const router = useRouter();
    const [openPrint, setOpenPrint] = useState(false);
    const [printData, setPrintData] = useState<StockPrintLabelItem[]>([]);

    const testData = [
        {
            code: '3003',
            description: 'Cheese | Kg - Variable Weighted',
            price: 62.4,
            company: 'Demo Company',
        },
        {
            code: 'CREAMSODA12',
            description: 'Cream Soda Single Can',
            price: 6.24,
            company: 'Demo Company',
        },
        {
            code: 'CREAMSODA113',
            description: 'Milk 1L Full Cream',
            price: 3.5,
            company: 'Demo Company',
        },
        {
            code: '21213',
            description: 'Brown Bread Large',
            price: 2.75,
            company: 'Demo Company',
        },
        {
            code: '232323',
            description: 'Butter 500g Salted',
            price: 4.8,
            company: 'Demo Company',
        },
        {
            code: '3231231',
            description: 'Eggs Tray (12 pcs)',
            price: 5.4,
            company: 'Demo Company',
        },
        {
            code: '2003',
            description: 'Cheese | Kg - Variable Weighted',
            price: 62.4,
            company: 'Demo Company',
        },
        {
            code: 'CREAMSODA',
            description: 'Cream Soda Single Can',
            price: 6.24,
            company: 'Demo Company',
        },
        {
            code: '1001',
            description: 'Milk 1L Full Cream',
            price: 3.5,
            company: 'Demo Company',
        },
        {
            code: '1002',
            description: 'Brown Bread Large',
            price: 2.75,
            company: 'Demo Company',
        },
        {
            code: '1003',
            description: 'Butter 500g Salted',
            price: 4.8,
            company: 'Demo Company',
        },
        {
            code: '1004',
            description: 'Eggs Tray (12 pcs)',
            price: 5.4,
            company: 'Demo Company',
        },
        {
            code: '1005',
            description: 'Orange Juice 1L',
            price: 4.2,
            company: 'Demo Company',
        },
        {
            code: '1006',
            description: 'Chicken Breast | Kg',
            price: 9.6,
            company: 'Demo Company',
        },
        {
            code: '1007',
            description: 'Rice Basmati 5Kg',
            price: 18.9,
            company: 'Demo Company',
        },
        {
            code: '1008',
            description: 'Sugar 1Kg',
            price: 1.9,
            company: 'Demo Company',
        },
        {
            code: '1009',
            description: 'Salt 1Kg',
            price: 0.9,
            company: 'Demo Company',
        },
        {
            code: '1010',
            description: 'Potato | Kg',
            price: 1.5,
            company: 'Demo Company',
        },
        {
            code: '1011',
            description: 'Onion | Kg',
            price: 1.8,
            company: 'Demo Company',
        },
        {
            code: '1012',
            description: 'Tomato | Kg',
            price: 2.2,
            company: 'Demo Company',
        },
        {
            code: '1013',
            description: 'Coca Cola 1.5L Bottle',
            price: 3.25,
            company: 'Demo Company',
        },
    ];

    return (
        <div className="space-y-4 p-4">
            <h2 className="text-lg font-semibold">Inventory Import History</h2>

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
                                    <div className="flex items-center justify-end gap-2">
                                        <Button
                                            size="sm"
                                            onClick={() => router.push(`/stocks/inventory/import-history/${item.id}`)}
                                        >
                                            <Eye className="mr-1 h-4 w-4" />
                                            Details
                                        </Button>

                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => {
                                                setPrintData(testData);
                                                setOpenPrint(true);
                                            }}
                                        >
                                            <Printer className="mr-1 h-4 w-4" />
                                            Print Labels
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <StockPrintLabels open={openPrint} onClose={() => setOpenPrint(false)} labels={printData} />
        </div>
    );
}
