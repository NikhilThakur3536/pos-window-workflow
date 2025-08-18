import { useCompanyStockDetailById } from '@/api/company/stock-details';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StockDetailsForm from '@/modules/common/stocks/stock-detail-form';
import StockItemSupplier from '@/modules/common/stocks/stock-item-supplier';
import StockPricingForm from '@/modules/common/stocks/stock-pricing-form';
import { useQueryState } from 'nuqs';

type StockDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

const items = [
    {
        label: 'Stock Details',
        value: 'stock-details',
        isInitialDataRequired: false,
        Comp: StockDetailsForm,
    },
    {
        label: 'Stock Pricing',
        value: 'stock-pricing',
        isInitialDataRequired: true,
        Comp: StockPricingForm,
    },
    {
        label: 'Items Suppliers',
        value: 'stock-item-supplier',
        isInitialDataRequired: true,
        Comp: StockItemSupplier,
    },
];

export default function StockDialog({ open, onOpenChange }: StockDialogProps) {
    const [stockId, setStockId] = useQueryState('stockId', { defaultValue: '' });
    const stockDetails = useCompanyStockDetailById(stockId);
    const initialDataAvailable = !!stockDetails.data?.data;

    return (
        <Dialog
            open={open}
            onOpenChange={(val) => {
                setStockId('');
                onOpenChange(val);
            }}
        >
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <div className="size-full overflow-auto p-2">
                    <Tabs defaultValue="stock-details">
                        <TabsList>
                            {items.map((item) => (
                                <TabsTrigger
                                    disabled={item.isInitialDataRequired && !initialDataAvailable}
                                    key={item.value}
                                    value={item.value}
                                >
                                    {item.label}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        {items.map((item) => (
                            <TabsContent key={item.value} value={item.value}>
                                <item.Comp />
                            </TabsContent>
                        ))}
                    </Tabs>
                </div>
            </DialogContent>
        </Dialog>
    );
}
