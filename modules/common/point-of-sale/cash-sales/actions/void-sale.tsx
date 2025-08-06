import { Button } from '@/components/ui/button';
import React from 'react';
import { CartItem } from '../cash-sales-types';
import ConfirmDialog from '@/components/confirm-dialog';

interface VoidSaleProps {
    cartItems: CartItem[];
    onClick: () => void;
}

const VoidSale = ({ cartItems, onClick }: VoidSaleProps) => {
    const VoidSaleButtonTrigger = <Button className="bg-red-500 text-white hover:bg-red-600">Void Sale</Button>;

    return cartItems.length !== 0 ? (
        <ConfirmDialog
            trigger={VoidSaleButtonTrigger}
            title="Void Sale Confirmation"
            description="Are you sure you want to void this sale? This action cannot be undone and all items in the cart will be removed."
            onConfirm={onClick}
            variant="destructive"
        />
    ) : null;
};

export default VoidSale;
