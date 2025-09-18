import type React from 'react';
import {
    type StockDetails,
    type StockDetailsQuery,
    useCompanyStockDetailsList,
    useCompanyStockDetailsOffline,
} from '@/api-queries/company/stock-details';
import { type CartItemPricingType, useGetStockPrices } from '@/api-queries/point-of-sale';
import ConfirmDialog from '@/components/confirm-dialog';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, Loader2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { cn } from '@/lib/utils';

interface ProductSearchSelectionProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectProduct: (product: StockDetails, companyStockPrice: CartItemPricingType) => void;
    companyDebtorId: string | null;
    trigger?: React.ReactNode;
    placeholder?: string;
    selectedProduct?: StockDetails | null;
    isOnline: boolean;
}

const categoryOptions = [
    { value: 'electronics', label: 'Electronics' },
    { value: 'clothing', label: 'Clothing' },
    { value: 'home-garden', label: 'Home & Garden' },
    { value: 'sports', label: 'Sports & Outdoors' },
    { value: 'books', label: 'Books' },
    { value: 'automotive', label: 'Automotive' },
    { value: 'health-beauty', label: 'Health & Beauty' },
    { value: 'toys-games', label: 'Toys & Games' },
];

const subcategoryOptions = [
    { value: 'smartphones', label: 'Smartphones' },
    { value: 'laptops', label: 'Laptops' },
    { value: 'headphones', label: 'Headphones' },
    { value: 'mens-clothing', label: "Men's Clothing" },
    { value: 'womens-clothing', label: "Women's Clothing" },
    { value: 'shoes', label: 'Shoes' },
    { value: 'furniture', label: 'Furniture' },
    { value: 'kitchen', label: 'Kitchen' },
    { value: 'fitness', label: 'Fitness Equipment' },
    { value: 'outdoor-gear', label: 'Outdoor Gear' },
    { value: 'fiction', label: 'Fiction' },
    { value: 'non-fiction', label: 'Non-Fiction' },
];

const initialFilters = {
    search: '',
};

export function ProductSearchSelection({
    isOpen,
    onClose,
    onSelectProduct,
    companyDebtorId,
    trigger,
    selectedProduct: externalSelectedProduct,
    isOnline,
}: ProductSearchSelectionProps) {
    const [selectedProduct, setSelectedProduct] = useState<StockDetails | null>(null);
    const [selectedDefectiveProduct, setSelectedDefectiveProduct] = useState<StockDetails | null>(null);
    const [internalOpen, setInternalOpen] = useState(false);

    const { filters, setFilters, handleFilters, clearFilters, appliedFilters, showClearButton } =
        useTableFilters<StockDetailsQuery>(initialFilters);

    const [showItemOnHoldDialog, setShowItemOnHoldDialog] = useState(false);
    const [showEmptyStockDialog, setShowEmptyStockDialog] = useState(false);

    const { data: products, isLoading } = isOnline
        ? useCompanyStockDetailsList({
              limit: 100,
              offset: 0,
              ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
          })
        : useCompanyStockDetailsOffline(isOnline);

    const { data: priceData, isLoading: isPriceLoading } = useGetStockPrices(
        {
            companyStockDetailId: selectedProduct?.id,
            ...(companyDebtorId ? { companyDebtorId } : {}),
        },
        !!selectedProduct?.id,
    );

    const fallbackPriceType: CartItemPricingType = {
        id: '',
        priceExclusive: 0,
        priceInclusive: 0,
        type: { name: 'Default' },
    };

    useEffect(() => {
        if (!selectedProduct || isPriceLoading || !isOnline) return;

        let defaultPriceType = fallbackPriceType;

        const rows = priceData?.data?.rows || [];
        defaultPriceType =
            rows.length > 0 && rows[0].pricingTypes.length > 0 ? rows[0].pricingTypes[0] : fallbackPriceType;

        onSelectProduct(selectedProduct, defaultPriceType);
        setPopoverOpen(false);
    }, [priceData, isPriceLoading, selectedProduct, onSelectProduct, isOnline]);

    const popoverOpen = isOpen || internalOpen;

    const setPopoverOpen = (open: boolean) => {
        if (isPriceLoading && !open) return;
        setInternalOpen(open);
        if (!open) onClose();
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
        if (e.key === 'Escape') setPopoverOpen(false);
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    useEffect(() => {
        if (popoverOpen) {
            clearFilters();
        }
    }, [popoverOpen]);

    const handleSelectAndClose = (product: StockDetails) => {
        if (!product) return;

        if (product.itemOnHold) {
            setSelectedDefectiveProduct(product);
            setShowItemOnHoldDialog(true);
            return;
        }

        if (product.stockOnHand <= 0) {
            setSelectedDefectiveProduct(product);
            setShowEmptyStockDialog(true);
            return;
        }

        if (isOnline) {
            setSelectedProduct(null);
            setTimeout(() => setSelectedProduct(product), 0);
        } else {
            let defaultPriceType = fallbackPriceType;

            const rows = products?.data?.rows?.find((row) => row.id === product?.id)?.pricingTypes;

            defaultPriceType =
                rows && rows?.length > 0 ? rows?.find((type) => type?.isDefault) || rows?.[0] : fallbackPriceType;

            onSelectProduct(product, defaultPriceType);
            setPopoverOpen(false);
        }
    };

    return (
        <>
            <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                {trigger && <PopoverTrigger asChild>{trigger}</PopoverTrigger>}

                <PopoverContent className="w-[400px] !border-r-0 p-0" align="start">
                    <div className="flex flex-col p-0">
                        <div className="border-b p-1">
                            <div className="flex items-center gap-2">
                                <Input
                                    placeholder="Search by code, description or barcode"
                                    value={filters.search || ''}
                                    onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                    onKeyDown={handleKeyDown}
                                />

                                <FilterActionButtons
                                    onApplyFilters={handleApplyFilters}
                                    onClearClick={handleClearSearch}
                                    showClearButton={showClearButton}
                                />
                            </div>
                        </div>

                        <div className="h-[300px] overflow-auto">
                            {isLoading || isPriceLoading ? (
                                <div className="flex items-center justify-center p-4">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span className="text-muted-foreground ml-2 text-sm">
                                        {isPriceLoading ? 'Loading pricing...' : 'Loading products...'}
                                    </span>
                                </div>
                            ) : products?.data?.rows && products.data.rows.length > 0 ? (
                                <div className="p-0">
                                    {products.data.rows.map((product) => (
                                        <div
                                            key={product.id}
                                            className={cn(
                                                'hover:bg-accent hover:text-accent-foreground flex cursor-pointer items-center justify-between border-b-1 px-2 py-1 text-sm',
                                                selectedProduct?.id === product.id &&
                                                    'bg-accent text-accent-foreground',
                                            )}
                                            onClick={() => handleSelectAndClose(product)}
                                        >
                                            <div className="flex-1">
                                                <div className="font-medium">
                                                    {product.description} ({product.itemCode})
                                                </div>

                                                <div className="item-center flex justify-between">
                                                    <div
                                                        className={`text-xs font-semibold ${product.stockOnHand <= 5 ? 'text-red-500' : 'text-green-700'}`}
                                                    >
                                                        {product.stockOnHand} in inventory
                                                    </div>

                                                    {product.barcode && (
                                                        <div className="text-muted-foreground text-xs">
                                                            {product.barcode}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            {externalSelectedProduct?.id === product.id && (
                                                <Check className="h-4 w-4" />
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-muted-foreground p-4 text-center text-sm">No product found</div>
                            )}
                        </div>
                    </div>
                </PopoverContent>
            </Popover>

            {showItemOnHoldDialog && (
                <ConfirmDialog
                    open={showItemOnHoldDialog}
                    title="Item on Hold"
                    description={`Item with code ${selectedDefectiveProduct?.itemCode} is on hold. Please try different item.`}
                    setOpen={setShowItemOnHoldDialog}
                    onConfirm={() => {
                        setShowItemOnHoldDialog(false);
                        setSelectedDefectiveProduct(null);
                    }}
                    confirmBtnTitle="Ok"
                    hideCancel={true}
                />
            )}

            {showEmptyStockDialog && (
                <ConfirmDialog
                    open={showEmptyStockDialog}
                    title="Empty Stock"
                    description={`Item with code ${selectedDefectiveProduct?.itemCode} is not available. Please try again after restocking this item.`}
                    setOpen={setShowEmptyStockDialog}
                    onConfirm={() => {
                        setShowEmptyStockDialog(false);
                        setSelectedDefectiveProduct(null);
                    }}
                    confirmBtnTitle="Ok"
                    hideCancel={true}
                    variant="destructive"
                />
            )}
        </>
    );
}
