'use client';

import { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ListOnlyTable } from '@/components/list-only-table';
import { Eye, X, Check } from 'lucide-react';

interface Product {
    code: string;
    description: string;
    barcode: string;
    supplierCode: string;
    onhand: number;
    retailPrice: number;
    hasSerialNumber: boolean;
}

interface ProductSelectionProps {
    isOpen: boolean;
    onClose: () => void;
    products: Product[];
    onSelectProduct: (product: Product) => void;
    onViewProductDetails: (product: Product) => void;
}

export function ProductSelection({
    isOpen,
    onClose,
    products,
    onSelectProduct,
    onViewProductDetails,
}: ProductSelectionProps) {
    const [selectedProductInModal, setSelectedProductInModal] = useState<Product | null>(null);

    const productSelectionColumns = useMemo(
        () => [
            { key: 'code', label: 'Code', className: 'w-[80px]' },
            { key: 'description', label: 'Description', className: 'max-w-[200px] truncate' },
            { key: 'barcode', label: 'Barcode', className: 'w-[100px]' },
            { key: 'supplierCode', label: 'Supplier', className: 'w-[100px] hidden md:table-cell' },
            { key: 'onhand', label: 'On Hand', className: 'w-[80px] text-right' },
            {
                key: 'retailPrice',
                label: 'Price',
                className: 'w-[80px] text-right',
                render: (row: Product) => `$${row.retailPrice.toFixed(2)}`,
            },
        ],
        [],
    );

    const handleSelectAndClose = () => {
        if (selectedProductInModal) {
            onSelectProduct(selectedProductInModal);
            onClose();
        }
    };

    const handleViewDetailsAndKeepOpen = () => {
        if (selectedProductInModal) {
            onViewProductDetails(selectedProductInModal);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="mb-2 p-4 pb-0">
                    <DialogTitle>Select Product</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-hidden px-4">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable
                            columns={productSelectionColumns}
                            data={products}
                            onRowClick={setSelectedProductInModal}
                            onRowDoubleClick={onViewProductDetails}
                            selectedRowKey={selectedProductInModal?.code}
                            rowKeyExtractor={(row) => row.code}
                        />
                    </div>
                </div>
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
            </DialogContent>
        </Dialog>
    );
}
