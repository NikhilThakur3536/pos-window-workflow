import { useCompanyStockDetailById } from '@/api-queries/company/stock-details';
import { useCompanyStockPricingList } from '@/api-queries/company/stock-pricing';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StockDetailsForm from '@/modules/common/stocks/stock-detail-form';
import StockItemSupplier from '@/modules/common/stocks/stock-item-supplier';
import StockPricingForm from '@/modules/common/stocks/stock-pricing-form';
import { parseAsBoolean, useQueryState } from 'nuqs';
import { useMemo } from 'react';

type StockDialogProps = {
    stockId: string | null;
    setStockId: (stockId: string | null) => void;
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

export default function StockDialog({ open, onOpenChange, stockId, setStockId }: StockDialogProps) {
    // const [stockId, setStockId] = useState<string | null>(null);
    const [action, setAction] = useQueryState('action', parseAsBoolean.withDefault(open));
    // const [stockId, setStockId] = useQueryState('stockId', { defaultValue: '' });
    void useCompanyStockPricingList(stockId!);
    const { data, isLoading } = useCompanyStockDetailById(stockId!);

    const initialDataAvailable = !!data?.data;

    const tabItems = useMemo(
        () =>
            items.map((item) => ({
                ...item,
                isDisabled: item.isInitialDataRequired && !initialDataAvailable,
            })),
        [initialDataAvailable],
    );

    function handleOpenChange(val: boolean) {
        setStockId('');
        setAction(!action);
        onOpenChange(val);
    }

    return (
        <Dialog open={action} onOpenChange={handleOpenChange}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <div className="size-full overflow-auto p-2">
                    <Tabs defaultValue="stock-details">
                        <TabsList>
                            {tabItems.map((item) => (
                                <TabsTrigger key={item.value} value={item.value} disabled={item.isDisabled}>
                                    {item.label}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        {stockId && isLoading
                            ? null
                            : tabItems.map((item) => (
                                  <TabsContent key={item.value} value={item.value}>
                                      {/* @ts-ignore */}
                                      <item.Comp stockId={stockId} />
                                  </TabsContent>
                              ))}
                    </Tabs>
                </div>
            </DialogContent>
        </Dialog>
    );
}
