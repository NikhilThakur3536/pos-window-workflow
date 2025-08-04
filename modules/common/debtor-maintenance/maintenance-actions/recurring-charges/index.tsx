import { useForm, useFieldArray, Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import FooterActions from '../footer-actions';
import { Trash2Icon } from 'lucide-react';

interface RecurringChargeRow {
    id: string;
    description: string;
    print: boolean;
    email: boolean;
    export: boolean;
}

interface RecurringChargesFormData {
    charges: RecurringChargeRow[];
}

const RecurringCharges = () => {
    const { handleSubmit, control } = useForm<RecurringChargesFormData>({
        defaultValues: {
            charges: [
                { id: '1 month', description: 'Monthly Subscription', print: true, email: true, export: false },
                { id: '3 months', description: 'Quarterly Service', print: false, email: true, export: true },
                { id: '6 months', description: 'Bi-Annual Maintenance', print: true, email: false, export: true },
                { id: '12 months', description: 'Annual License Fee', print: false, email: false, export: false },
            ],
        },
    });

    const { fields, remove } = useFieldArray({
        control,
        name: 'charges',
    });

    const onSubmit = (data: RecurringChargesFormData) => {
        console.log('Recurring Charges Submitted:', data);
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for Recurring Charges');
    };

    const handleAccept = () => {
        handleSubmit(onSubmit)();
    };

    return (
        <div onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
            <div className="flex-1 overflow-auto p-2">
                <div className="rounded-md border bg-white">
                    <div className="grid grid-cols-[100px_1fr_50px_50px_50px_40px] items-center gap-2 border-b p-2 text-xs font-semibold">
                        <div className="text-sm">Invoice ID</div>
                        <div className="text-sm">Description</div>
                        <div className="text-center text-sm">Print</div>
                        <div className="text-center text-sm">Email</div>
                        <div className="text-center text-sm">Export</div>
                        <div className="text-sm"></div>
                    </div>
                    {fields.map((field, index) => (
                        <div
                            key={field.id}
                            className="grid grid-cols-[100px_1fr_50px_50px_50px_40px] items-center gap-2 border-b px-2 py-1 text-xs last:border-b-0"
                        >
                            <div className="truncate">{field.id}</div>
                            <div className="truncate">{field.description}</div>
                            <div className="flex justify-center">
                                <Controller
                                    name={`charges.${index}.print`}
                                    control={control}
                                    render={({ field: checkboxField }) => (
                                        <Checkbox
                                            checked={checkboxField.value}
                                            onCheckedChange={checkboxField.onChange}
                                            className="h-4 w-4"
                                        />
                                    )}
                                />
                            </div>
                            <div className="flex justify-center">
                                <Controller
                                    name={`charges.${index}.email`}
                                    control={control}
                                    render={({ field: checkboxField }) => (
                                        <Checkbox
                                            checked={checkboxField.value}
                                            onCheckedChange={checkboxField.onChange}
                                            className="h-4 w-4"
                                        />
                                    )}
                                />
                            </div>
                            <div className="flex justify-center">
                                <Controller
                                    name={`charges.${index}.export`}
                                    control={control}
                                    render={({ field: checkboxField }) => (
                                        <Checkbox
                                            checked={checkboxField.value}
                                            onCheckedChange={checkboxField.onChange}
                                            className="h-4 w-4"
                                        />
                                    )}
                                />
                            </div>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => remove(index)}
                                className="h-7 w-7"
                            >
                                <Trash2Icon className="h-4 w-4 text-red-500" />
                            </Button>
                        </div>
                    ))}
                </div>
            </div>

            <div className="mt-4 flex-none">
                <FooterActions onShowHints={handleShowHints} onAccept={handleAccept} />
            </div>
        </div>
    );
};

export default RecurringCharges;
