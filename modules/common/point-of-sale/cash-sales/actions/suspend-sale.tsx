import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import React, { useState } from 'react';
import { CartItem } from '../cash-sales-types';
import { toast } from 'sonner';

export interface CustomerData {
    name: string;
    phone: string;
}

interface SuspendSaleProps {
    onClick: (customerData: CustomerData) => void;
    cartItems: CartItem[];
}

const SuspendSale = ({ onClick, cartItems }: SuspendSaleProps) => {
    const [open, setOpen] = useState(false);
    const [customerData, setCustomerData] = useState<CustomerData>({
        name: '',
        phone: '',
    });
    const [errors, setErrors] = useState<CustomerData>({
        name: '',
        phone: '',
    });

    const validatePhoneNumber = (phone: string): boolean => {
        const cleanPhone = phone.replace(/\D/g, '');

        if (cleanPhone.length < 10 || cleanPhone.length > 15) {
            return false;
        }

        const phonePattern = /^[\+]?[\s\-\(\)]?[\d\s\-\(\)]{10,}$/;
        return phonePattern.test(phone);
    };

    const validateForm = (): boolean => {
        const newErrors: CustomerData = { name: '', phone: '' };
        let isValid = true;

        if (!customerData.name.trim()) {
            newErrors.name = 'Customer name is required';
            isValid = false;
        } else if (customerData.name.trim().length < 2) {
            newErrors.name = 'Customer name must be at least 2 characters';
            isValid = false;
        }

        if (!customerData.phone.trim()) {
            newErrors.phone = 'Phone number is required';
            isValid = false;
        } else if (!validatePhoneNumber(customerData.phone)) {
            newErrors.phone = 'Please enter a valid phone number (10-15 digits)';
            isValid = false;
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleCartEmptyError = () => {
        toast.error('Cart is empty. No items to suspend.');
        return;
    };

    const handleButtonClick = () => {
        setOpen(true);
    };

    const handleSuspend = () => {
        if (!validateForm()) {
            return;
        }

        onClick(customerData);

        setOpen(false);
        setCustomerData({ name: '', phone: '' });
        setErrors({ name: '', phone: '' });
    };

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value;
        value = value.replace(/[^0-9\s\-\(\)\+]/g, '');

        setCustomerData((prev) => ({ ...prev, phone: value }));

        if (errors.phone) {
            setErrors((prev) => ({ ...prev, phone: '' }));
        }
    };

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setCustomerData((prev) => ({ ...prev, name: e.target.value }));

        if (errors.name) {
            setErrors((prev) => ({ ...prev, name: '' }));
        }
    };

    if (cartItems.length === 0)
        return (
            <Button className="flex-1 bg-red-600 text-white hover:bg-red-700" size="lg" onClick={handleCartEmptyError}>
                Suspend
            </Button>
        );

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className="flex-1 bg-red-600 text-white hover:bg-red-700" size="lg" onClick={handleButtonClick}>
                    Suspend
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Suspend Sale</DialogTitle>
                    <DialogDescription>
                        Enter customer details to suspend this sale for later completion.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-6 py-6">
                    <div className="flex items-start gap-4">
                        <Label htmlFor="customerName" className="mt-2 min-w-[120px] text-sm font-medium">
                            Customer Name:
                        </Label>
                        <div className="flex-1">
                            <Input
                                id="customerName"
                                value={customerData.name}
                                onChange={handleNameChange}
                                className={`${errors.name ? 'border-red-500' : ''}`}
                                placeholder="Enter customer name"
                            />
                            {errors.name && <p className="mt-1 text-xs text-red-500">{errors.name}</p>}
                        </div>
                    </div>
                    <div className="flex items-start gap-4">
                        <Label htmlFor="phoneNumber" className="mt-2 min-w-[120px] text-sm font-medium">
                            Phone Number:
                        </Label>
                        <div className="flex-1">
                            <Input
                                id="phoneNumber"
                                value={customerData.phone}
                                onChange={handlePhoneChange}
                                className={`${errors.phone ? 'border-red-500' : ''}`}
                                placeholder="Enter phone number"
                                type="tel"
                            />
                            {errors.phone && <p className="mt-1 text-xs text-red-500">{errors.phone}</p>}
                        </div>
                    </div>
                </div>
                <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={handleSuspend} className="bg-red-600 hover:bg-red-700">
                        Suspend Sale
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default SuspendSale;
