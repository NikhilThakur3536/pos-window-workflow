import { useForm } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { X, Check } from 'lucide-react';
import type { CustomerDetailsFormData } from '../cash-sales-types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface CustomerDetailsFormProps {
    onSubmit: (data: CustomerDetailsFormData) => void;
    onCancel: () => void;
}

const CustomerDetailsForm = ({ onSubmit, onCancel }: CustomerDetailsFormProps) => {
    const { register, handleSubmit } = useForm<CustomerDetailsFormData>({
        defaultValues: {
            orderNumber: '',
            name: '',
            address1: '',
            address2: '',
            address3: '',
            telNumber: '',
            vatNumber: '',
            email: '',
        },
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <Card className="mx-auto max-h-[60vh] w-full overflow-auto rounded-none py-0 pb-2">
                <CardContent className="grid justify-center gap-2 p-4 py-2">
                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="orderNumber" className="text-right text-sm">
                            Order Number
                        </Label>
                        <Input id="orderNumber" {...register('orderNumber')} className="col-span-2 h-8" />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="name" className="text-right text-sm">
                            Name
                        </Label>
                        <Input id="name" {...register('name')} className="col-span-2 h-8" />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="address1" className="text-right text-sm">
                            Address 1
                        </Label>
                        <Input id="address1" {...register('address1')} className="col-span-2 h-8" />
                    </div>

                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="address2" className="text-right text-sm">
                            Address 2
                        </Label>
                        <Input id="address2" {...register('address2')} className="col-span-2 h-8" />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="address3" className="text-right text-sm">
                            Address 3
                        </Label>
                        <Input id="address3" {...register('address3')} className="col-span-2 h-8" />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="telNumber" className="text-right text-sm">
                            Tel Number
                        </Label>
                        <Input id="telNumber" {...register('telNumber')} className="col-span-2 h-8" />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="vatNumber" className="text-right text-sm">
                            Vat Number
                        </Label>
                        <Input id="vatNumber" {...register('vatNumber')} className="col-span-2 h-8" />
                    </div>
                    <div className="grid grid-cols-3 items-center gap-2">
                        <Label htmlFor="email" className="text-right text-sm">
                            Email
                        </Label>
                        <Input id="email" {...register('email')} className="col-span-2 h-8" />
                    </div>
                </CardContent>
            </Card>

            <div className="flex flex-none justify-between gap-2 bg-white p-3">
                <Button
                    type="button"
                    onClick={onCancel}
                    className="flex items-center gap-1 bg-red-600 text-white hover:bg-red-700"
                >
                    <X className="h-4 w-4" />
                    Cancel
                </Button>
                <Button type="submit" className="flex items-center gap-1 bg-green-600 text-white hover:bg-green-700">
                    <Check className="h-4 w-4" />
                    Accept
                </Button>
            </div>
        </form>
    );
};

export default CustomerDetailsForm;
