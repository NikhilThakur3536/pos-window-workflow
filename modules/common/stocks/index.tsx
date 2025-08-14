import { useCompanyStockDetailsList } from '@/api/company/stock-details';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StockDialog from '@/modules/common/stocks/stock-dialog';
import { PlusIcon } from 'lucide-react';
import { useQueryState } from 'nuqs';
import { useState } from 'react';

export default function StocksList() {
    const [_stockId, setStockId] = useQueryState('stockId', { defaultValue: '' });
    const [stockDialogOpen, setStockDialogOpen] = useState(false);
    const stocksList = useCompanyStockDetailsList({});
    const data = stocksList.data?.data.rows || [];
    const largestPriceListCount = data.reduce((max, item) => Math.max(max, item.CompanyStockPricing?.length || 0), 0);

    return (
        <div className="p-2">
            <div className="mb-3 flex justify-end">
                <Button onClick={() => setStockDialogOpen(true)} variant="outline" className="h-auto px-6">
                    <PlusIcon className="h-5 w-5" />
                    <span className="text-xs">Add</span>
                </Button>
            </div>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[100px]">Code</TableHead>
                        <TableHead>Description</TableHead>
                        {Array.from({ length: largestPriceListCount }).map((_, index) => (
                            <TableHead key={index} className="text-right">
                                Price {index + 1}
                            </TableHead>
                        ))}
                        <TableHead className="text-right">On Hand</TableHead>
                        <TableHead className="text-right">OnHold</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {data.map((item) => (
                        <TableRow
                            key={item.id}
                            onClick={() => {
                                setStockDialogOpen(true);
                                setStockId(item.id);
                            }}
                        >
                            <TableCell>{item.itemCode}</TableCell>
                            <TableCell>{item.description}</TableCell>
                            {Array.from({ length: largestPriceListCount }).map((_, index) => (
                                <TableCell key={index} className="text-right">
                                    {item.CompanyStockPricing?.[index]?.priceInclusive}
                                </TableCell>
                            ))}
                            <TableCell className="text-right">0.00</TableCell>
                            <TableCell className="text-right">{item.itemOnHold ? '✅' : '❌'}</TableCell>
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
            <StockDialog open={stockDialogOpen} onOpenChange={setStockDialogOpen} />
        </div>
    );
}
