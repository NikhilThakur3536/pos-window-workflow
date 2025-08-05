import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

interface Product {
    code: string;
    description: string;
    barcode: string;
    supplierCode: string;
    onhand: number;
    retailPrice: number;
    hasSerialNumber: boolean;
}

interface ProductDetailsDialogProps {
    isOpen: boolean;
    onClose: () => void;
    product: Product | null;
}

export function ProductDetailsDialog({ isOpen, onClose, product }: ProductDetailsDialogProps) {
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Product Details: {product?.description}</DialogTitle>
                    <DialogDescription>Detailed information about the selected product.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    {product ? (
                        <>
                            <p>
                                <strong>Code:</strong> {product.code}
                            </p>
                            <p>
                                <strong>Barcode:</strong> {product.barcode}
                            </p>
                            <p>
                                <strong>Supplier Code:</strong> {product.supplierCode}
                            </p>
                            <p>
                                <strong>On Hand:</strong> {product.onhand}
                            </p>
                            <p>
                                <strong>Retail Price:</strong> ${product.retailPrice.toFixed(2)}
                            </p>
                            <p>
                                <strong>Has Serial Number:</strong> {product.hasSerialNumber ? 'Yes' : 'No'}
                            </p>
                        </>
                    ) : (
                        <p>No product selected.</p>
                    )}
                </div>
                <DialogFooter>
                    <Button onClick={onClose}>Close</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
