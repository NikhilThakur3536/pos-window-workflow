import {
    StockDetails,
    StockDetailsQuery,
    useCompanyStockDetailsList,
    useCompanyStockDetailsOffline,
} from '@/api-queries/company/stock-details';
import { CartItemPricingType, useGetStockPrices } from '@/api-queries/point-of-sale';
import ConfirmDialog from '@/components/confirm-dialog';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { ListOnlyTable } from '@/components/list-only-table';
// import MultiSelectPopover from '@/components/multi-select-popover';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Check, Eye, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ProductDetailsDialog } from '../point-of-sale/cash-sales/product-details';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { PageLoader } from '@/components/custom-components/PageLoader';

interface ProductSelectionProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectProduct: (product: StockDetails, companyStockPrice: CartItemPricingType) => void;
    companyDebtorId: string | null;
    // onSelectSerialNumber?: (serialNumber: SerialNumber, selectedProductForSerialNumber: StockDetails) => void;
    // isSerialNumberOpen?: boolean;
    // setIsSerialNumberOpen?: Dispatch<SetStateAction<boolean>>;
    isOnline: boolean;
    isEmptyStockValidation?: boolean;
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
    // selectedCategories: [] as string[],
    // selectedSubcategories: [] as string[],
};

export function ProductSelection({
    isOpen,
    onClose,
    onSelectProduct,
    companyDebtorId,
    // isSerialNumberOpen,
    // setIsSerialNumberOpen,
    // onSelectSerialNumber,
    isOnline,
    isEmptyStockValidation = false,
}: ProductSelectionProps) {
    const [selectedProductInModal, setSelectedProductInModal] = useState<StockDetails | null>(null);

    const {
        filters,
        setFilters,
        handleFilters,
        clearFilters,
        appliedFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<StockDetailsQuery>(initialFilters);

    const productSelectionColumns = useMemo(
        () => [
            { key: 'itemCode', label: 'Item Code', className: 'w-[80px]' },
            { key: 'generalCode', label: 'General Code', className: 'w-[80px]' },
            { key: 'description', label: 'Description', className: 'max-w-[200px] truncate' },
            {
                key: 'stock',
                label: 'Stock',
                className: 'text-center',
                render: (item: StockDetails) => {
                    const stockOnHand = +item?.stockOnHand;
                    return (
                        <div className={`font-semibold ${stockOnHand <= 5 ? 'text-red-600' : 'text-green-700'}`}>
                            {stockOnHand}
                        </div>
                    );
                },
            },
            { key: 'barcode', label: 'Barcode', className: 'w-[100px]' },
        ],
        [],
    );

    const [showItemOnHoldDialog, setShowItemOnHoldDialog] = useState(false);
    const [showEmptyStockDialog, setShowEmptyStockDialog] = useState(false);

    const { data: products, isLoading } = isOnline
        ? useCompanyStockDetailsList({
              limit: pagination.pageSize,
              offset: pagination.pageIndex * pagination.pageSize,
              ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
          })
        : useCompanyStockDetailsOffline(isOnline);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    useEffect(() => {
        if (isOpen) {
            clearFilters();
        }
    }, [isOpen]);

    const { refetch } = useGetStockPrices(
        {
            companyStockDetailId: selectedProductInModal?.id,
            ...(companyDebtorId ? { companyDebtorId } : {}),
        },
        false,
    );

    const handleSelectAndClose = () => {
        if (!selectedProductInModal) return;

        if (selectedProductInModal.itemOnHold) {
            setShowItemOnHoldDialog(true);
            return;
        }

        if (isEmptyStockValidation && selectedProductInModal.stockOnHand <= 0) {
            setShowEmptyStockDialog(true);
            return;
        }

        const fallbackPriceType: CartItemPricingType = {
            id: '',
            priceExclusive: 0,
            priceInclusive: 0,
            type: {
                name: 'Default',
            },
        };

        if (isOnline) {
            refetch()
                .then((res) => {
                    const rows = res.data?.data?.rows || [];
                    const defaultPriceType =
                        rows.length > 0 && rows[0].pricingTypes.length > 0
                            ? rows[0].pricingTypes[0]
                            : fallbackPriceType;

                    onSelectProduct(selectedProductInModal, defaultPriceType);
                })
                .catch(() => {
                    onSelectProduct(selectedProductInModal, fallbackPriceType);
                });
        } else {
            let defaultPriceType = fallbackPriceType;

            const rows = products?.data?.rows?.find((row) => row.id === selectedProductInModal?.id)?.pricingTypes;

            defaultPriceType =
                rows && rows?.length > 0 ? rows?.find((type) => type?.isDefault) || rows?.[0] : fallbackPriceType;

            onSelectProduct(selectedProductInModal, defaultPriceType);
        }
    };

    // Product Details
    const [isProductDetailsModalOpen, setIsProductDetailsModalOpen] = useState(false);
    const [productDetailsModalContent, setProductDetailsModalContent] = useState<StockDetails | null>(null);

    const handleOpenProductDetailsModal = useCallback((product: StockDetails) => {
        setProductDetailsModalContent(product);
        setIsProductDetailsModalOpen(true);
    }, []);

    const handleViewDetailsAndKeepOpen = () => {
        if (selectedProductInModal) {
            handleOpenProductDetailsModal(selectedProductInModal);
        }
    };

    // Serial Number
    // const [selectedProductForSerialNumber, setSelectedProductForSerialNumber] = useState<StockDetails | null>(null);

    // const handleSelectSerialNumber = useCallback(
    //     (serialNumber: SerialNumber) => {
    //         if (selectedProductForSerialNumber && setIsSerialNumberOpen && onSelectSerialNumber) {
    //             onSelectSerialNumber(serialNumber, selectedProductForSerialNumber);
    //             setIsSerialNumberOpen(false);
    //             setSelectedProductForSerialNumber(null);
    //         }
    //     },
    //     [selectedProductForSerialNumber],
    // );

    // useEffect(() => {
    //     if (isSerialNumberOpen) {
    //         setSelectedProductForSerialNumber(selectedProductInModal);
    //     }
    // }, [isSerialNumberOpen]);

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                    <PageLoader isLoading={isLoading} width="w-[80vw]" height="h-[95vh]">
                        <DialogHeader className="mb-2 p-4 pb-0">
                            <DialogTitle>Select Product</DialogTitle>

                            <div className="mt-2 space-y-2">
                                <div className="flex items-center gap-2">
                                    {/* <MultiSelectPopover
                                    title="Select Categories"
                                    options={categoryOptions}
                                    selectedValue={filters?.selectedCategories}
                                    onSelect={(value) =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            selectedCategories: value,
                                        }))
                                    }
                                /> */}

                                    {/* <MultiSelectPopover
                                    title="Select Subcategories"
                                    options={subcategoryOptions}
                                    selectedValue={filters?.selectedSubcategories}
                                    onSelect={(value) =>
                                        setFilters((prev) => ({
                                            ...prev,
                                            selectedSubcategories: value,
                                        }))
                                    }
                                /> */}
                                </div>

                                <div className="flex items-center gap-2">
                                    <Input
                                        placeholder="Search by code, description, barcode"
                                        value={filters.search || ''}
                                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                        onKeyDown={handleKeyDown}
                                        className="max-w-sm"
                                    />

                                    <FilterActionButtons
                                        onApplyFilters={handleApplyFilters}
                                        onClearClick={handleClearSearch}
                                        showClearButton={showClearButton}
                                    />
                                </div>
                            </div>
                        </DialogHeader>

                        <div className="flex-1 overflow-hidden px-4">
                            <div className="h-full overflow-y-auto">
                                <ListOnlyTable
                                    columns={productSelectionColumns}
                                    data={products?.data?.rows || []}
                                    onRowClick={setSelectedProductInModal}
                                    onRowDoubleClick={handleOpenProductDetailsModal}
                                    selectedRowKey={selectedProductInModal?.id}
                                    rowKeyExtractor={(row) => row.id}
                                    pagination={pagination}
                                    setPagination={setPagination}
                                    totalCount={products?.data?.count}
                                />
                            </div>
                        </div>

                        {showItemOnHoldDialog && (
                            <ConfirmDialog
                                open={showItemOnHoldDialog}
                                title="Item on Hold"
                                description={`Item with code ${selectedProductInModal?.itemCode} is on hold. Please try different item.`}
                                setOpen={setShowItemOnHoldDialog}
                                onConfirm={() => setShowItemOnHoldDialog(false)}
                                confirmBtnTitle="Ok"
                                hideCancel={true}
                            />
                        )}

                        {showEmptyStockDialog && (
                            <ConfirmDialog
                                open={showEmptyStockDialog}
                                title="No Stock Alert"
                                description={`Item with code ${selectedProductInModal?.itemCode} is not available. Please try again after restocking this item.`}
                                setOpen={setShowEmptyStockDialog}
                                onConfirm={() => setShowEmptyStockDialog(false)}
                                confirmBtnTitle="Ok"
                                hideCancel={true}
                                variant="destructive"
                            />
                        )}

                        <DialogFooter className="flex justify-between px-6 pt-2 pb-6">
                            <Button variant="outline" onClick={onClose} className="h-8 gap-2 px-6 text-base">
                                <X className="h-5 w-5" />
                                Cancel
                            </Button>

                            <div className="flex gap-3">
                                <Button
                                    onClick={handleViewDetailsAndKeepOpen}
                                    disabled={!selectedProductInModal}
                                    className="h-8 gap-2 px-6 text-base"
                                >
                                    <Eye className="h-5 w-5" />
                                    See Details
                                </Button>

                                <Button
                                    onClick={handleSelectAndClose}
                                    disabled={!selectedProductInModal}
                                    className="h-8 gap-2 px-6 text-base"
                                >
                                    <Check className="h-5 w-5" />
                                    Select Item
                                </Button>
                            </div>
                        </DialogFooter>
                    </PageLoader>
                </DialogContent>
            </Dialog>

            {isProductDetailsModalOpen && (
                <ProductDetailsDialog
                    isOpen={isProductDetailsModalOpen}
                    onClose={() => setIsProductDetailsModalOpen(false)}
                    product={productDetailsModalContent}
                />
            )}

            {/* {isSerialNumberOpen && setIsSerialNumberOpen && (
                <SerialNumberSelection
                    isOpen={isSerialNumberOpen}
                    setIsOpen={setIsSerialNumberOpen}
                    onRowClick={handleSelectSerialNumber}
                />
            )} */}
        </>
    );
}
