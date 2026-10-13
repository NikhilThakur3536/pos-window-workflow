import React, { useState } from 'react';
import { UseFormSetValue, UseFormWatch } from 'react-hook-form';
import { PromotionCreateSchema, PromotionUpdateSchema } from '@/api-queries/promotions';
import { Button } from '@/components/ui/button';
import { ProductSelection } from '@/modules/common/hoc/product-selection';
import { useNetworkStore } from '@/stores/network.store';
import { toast } from 'sonner';
import { StockDetails } from '@/api-queries/company/stock-details';
import BarcodeScanner from '@/modules/common/hoc/bar-code-scanner';
import { Plus, Trash2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useAuthUser } from '@/stores/auth-user.store';

// Buy-X-Get-Y reward items (e.g. B1G1). The reward item is handed over free, so every
// line added here is marked isFree. For "buy 1 get 1 of the same item" add the same
// product that was added to the qualifying items.
interface RewardItemsSelection {
    watch: UseFormWatch<PromotionCreateSchema | PromotionUpdateSchema>;
    setValue: UseFormSetValue<PromotionCreateSchema | PromotionUpdateSchema>;
}

const RewardItemsSelection = ({ watch, setValue }: RewardItemsSelection) => {
    const isOnline = useNetworkStore((state) => state?.online);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const [isProductSelectionOpen, setIsProductSelectionOpen] = useState(false);
    const [scannedBarcode, setScannedBarcode] = useState<string>('');

    const rewardItems = watch('rewardItems');

    const handleScannedProduct = (barcode: string) => {
        setIsProductSelectionOpen(true);
        setScannedBarcode(String(barcode));
    };

    function onProductSelectionClose() {
        setIsProductSelectionOpen(false);
        setScannedBarcode('');
    }

    const handleSelectItem = (product: StockDetails) => {
        const currentItems = rewardItems || [];

        const itemExists = currentItems.some((item) => item.companyStockDetailId === product.id);

        if (itemExists) {
            toast.error('Item already added');
            setIsProductSelectionOpen(false);
            setScannedBarcode('');
            return;
        }

        const defaultPricing = product.pricingTypes?.find((pricing) => (pricing.priceInclusive ?? 0) > 0);

        const newItem = {
            companyStockDetailId: product.id,
            code: product.itemCode,
            description: product.description,
            onHand: product.stockOnHand,
            price: product.priceInclusive ?? defaultPricing?.priceInclusive,
            priceExclusive: product.priceExclusive ?? defaultPricing?.priceExclusive,
            quantity: 1,
            isFree: true,
            companyTaxRateId: product.companyTaxRateId || undefined,
        };

        setValue('rewardItems', [...currentItems, newItem] as PromotionCreateSchema['rewardItems']);
        setIsProductSelectionOpen(false);
        setScannedBarcode('');
    };

    const handleRemoveItem = (index: number) => {
        const currentItems = rewardItems || [];
        setValue('rewardItems', currentItems.filter((_, i) => i !== index) as PromotionCreateSchema['rewardItems']);
    };

    const handleUpdateQuantity = (index: number, quantity: number) => {
        const currentItems = [...(rewardItems || [])];
        currentItems[index] = { ...currentItems[index], quantity };
        setValue('rewardItems', currentItems as PromotionCreateSchema['rewardItems']);
    };

    return (
        <>
            <table className="w-full text-xs">
                <thead className="sticky top-0 border-b bg-gray-50">
                    <tr>
                        <th className="w-1/4 p-1 px-2 text-left font-medium">Code</th>
                        <th className="w-2/4 p-1 px-2 text-left font-medium">Description</th>
                        <th className="p-1 px-2 text-left font-medium">Value (incl.)</th>
                        <th className="p-1 px-2 text-left font-medium">Free Qty</th>
                        <th className="w-10 p-1 px-2 text-right font-medium">
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-max !p-0 text-xs"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setIsProductSelectionOpen(true);
                                }}
                            >
                                <Plus className="h-3 w-3" />
                                Add Reward
                            </Button>
                        </th>
                    </tr>
                </thead>

                <tbody>
                    {!rewardItems || rewardItems.length === 0 ? (
                        <tr>
                            <td colSpan={5} className="p-4 text-center">
                                <p className="text-xs text-gray-500 italic">No reward items added yet</p>
                                <Button
                                    type="button"
                                    className="mt-2 rounded bg-blue-600 px-3 py-1 text-xs text-white hover:bg-blue-700"
                                    onClick={(e) => {
                                        e.preventDefault();
                                        setIsProductSelectionOpen(true);
                                    }}
                                >
                                    Add Reward Items
                                </Button>
                            </td>
                        </tr>
                    ) : (
                        rewardItems.map((item, index) => (
                            <tr key={index} className="border-b bg-white hover:bg-gray-50">
                                <td className="p-1 px-2 text-xs">{(item as any).code}</td>
                                <td className="p-1 px-2 text-xs">{(item as any).description}</td>
                                <td className="p-1 px-2 text-xs">
                                    {currencySymbol}{' '}
                                    {((item as any)?.price != null ? Number((item as any).price) : 0).toFixed(2)}
                                </td>
                                <td className="p-1 px-2">
                                    <Input
                                        type="number"
                                        step={1}
                                        min={0}
                                        className="h-5 w-20 text-[11px]"
                                        value={item.quantity || 0}
                                        onChange={(e) => handleUpdateQuantity(index, e.target.valueAsNumber || 0)}
                                    />
                                </td>
                                <td className="p-1 px-2 text-right">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleRemoveItem(index)}
                                        className="h-6 w-6 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                                    >
                                        <Trash2 className="h-3 w-3" />
                                    </Button>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>

            {isProductSelectionOpen && (
                <ProductSelection
                    isOpen={isProductSelectionOpen}
                    onClose={onProductSelectionClose}
                    isOnline={isOnline}
                    onSelectProduct={handleSelectItem}
                    scannedBarcode={scannedBarcode}
                    setScannedBarcode={setScannedBarcode}
                />
            )}

            <BarcodeScanner onScan={handleScannedProduct} active={true} />
        </>
    );
};

export default RewardItemsSelection;
