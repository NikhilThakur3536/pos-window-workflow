import { Button } from '@/components/ui/button';
import React from 'react';
import ConfirmDialog from '@/components/confirm-dialog';
import { CircleMinus } from 'lucide-react';

interface VoidSaleProps {
    onClick: () => void;
}

const VoidSale = ({ onClick }: VoidSaleProps) => {
    const VoidSaleButtonTrigger = (
        <Button className="bg-red-500 text-white hover:bg-red-600">
            <CircleMinus />
            Void Sale
        </Button>
    );

    return (
        <ConfirmDialog
            trigger={VoidSaleButtonTrigger}
            title="Void Sale Confirmation"
            description="Are you sure you want to void this sale? This action cannot be undone and all items in the cart will be removed."
            onConfirm={onClick}
            variant="destructive"
        />
    );
};

export default VoidSale;
