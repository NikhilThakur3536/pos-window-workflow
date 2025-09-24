import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// APIs & Types

import {
    StockInventoryDetails,
    StockInventoryCreateSchema,
    StockInventoryUpdateSchema,
    stockInventoryCreateSchema,
    stockInventoryUpdateSchema,
    useCreateStockInventory,
    useUpdateStockInventory,
} from '@/api-queries/company/stock-inventories';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAuthUser } from '@/stores/auth-user.store';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { useGetWarehouses, WarehouseDetails } from '@/api-queries/warehouse';
import { useDebtorList } from '@/api-queries/debtor';
import { CompanyCreditor } from '@/types';

interface StockInventoryFormProps {
    open: boolean;
    onClose: () => void;
    companyStockDetailId: string;
    editData: StockInventoryDetails | null;
}

const StockInventoryForm = ({ open, editData, onClose, companyStockDetailId }: StockInventoryFormProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const warehouses = useGetWarehouses({})?.data?.data;
    const debtors = useDebtorList({})?.data?.data?.rows;

    const createItemData = useCreateStockInventory();
    const updateItemData = useUpdateStockInventory();
    const companyId = useAuthUser((state) => state?.user?.companyId);
    const domainId = useAuthUser((state) => state?.user?.domainId);

    const isEditing = !!editData;

    const form = useForm<StockInventoryCreateSchema | StockInventoryUpdateSchema>({
        resolver: zodResolver(isEditing ? stockInventoryUpdateSchema : stockInventoryCreateSchema),
        defaultValues: {
            companyStockDetailId,
            warehouseId: editData?.warehouseId || '',
            companyDebtorId: editData?.companyDebtorId || '',
            location: editData?.location || '',
            batchNumber: editData?.batchNumber || '',
            expiryDate: editData?.expiryDate ? moment(editData.expiryDate).format('YYYY-MM-DD') : '',
            lastRestockDate: editData?.lastRestockDate ? moment(editData.lastRestockDate).format('YYYY-MM-DD') : '',
            lastSaleDate: editData?.lastSaleDate ? moment(editData.lastSaleDate).format('YYYY-MM-DD') : '',

            stockOnHand: editData?.stockOnHand || 0,
            reservedStock: editData?.reservedStock || 0,
            availableStock: editData?.availableStock || 0,
            minimumStockLevel: editData?.minimumStockLevel || 0,
            maximumStockLevel: editData?.maximumStockLevel || 0,

            unitCost: editData?.unitCost || 0,
            totalValue: editData?.totalValue || 0,

            ...(editData ? { id: editData.id } : { timezone: moment.tz.guess(), companyId, domainId }),
        },
    });

    const { handleSubmit, control } = form;

    function onSubmit(values: StockInventoryCreateSchema | StockInventoryUpdateSchema) {
        if (editData) {
            if (!editData.id) return toast.error('Stock ID is required');

            return updateItemData.mutate(values as StockInventoryUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Stock Inventory updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('Stock Inventory updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(values as StockInventoryCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Stock Inventory added successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Stock Inventory addition failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response.data.message || 'Internal Server Error!');
            },
        });
    }

    function onOpenChange() {
        form.reset();
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[820px]">
                <DialogHeader>
                    <DialogTitle className="font-semibold">
                        {isEditing ? 'Edit Inventory' : 'Add New Inventory'}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-3 rounded-md border border-blue-500 bg-gray-100 p-3 text-xs"
                    >
                        <div className="max-h-[70vh] space-y-2 overflow-auto">
                            <div className="grid grid-cols-3 items-start gap-3">
                                <FormField
                                    control={control}
                                    name="companyDebtorId"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Debtor <MandatoryField />
                                            </Label>

                                            <FormControl>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <SelectTrigger className="!h-7 text-xs">
                                                        <SelectValue placeholder="Select debtor" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {debtors &&
                                                            debtors.map((data: CompanyCreditor) => (
                                                                <SelectItem key={data.id} value={data.id}>
                                                                    {data.name} ({data.accountNumber})
                                                                </SelectItem>
                                                            ))}
                                                    </SelectContent>
                                                </Select>
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="warehouseId"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Warehouse <MandatoryField />
                                            </Label>

                                            <FormControl>
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <SelectTrigger className="!h-7 text-xs">
                                                        <SelectValue placeholder="Select warehouse" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {warehouses &&
                                                            warehouses.map((data: WarehouseDetails) => (
                                                                <SelectItem key={data.id} value={data.id}>
                                                                    {data.description} ({data.groupCode})
                                                                </SelectItem>
                                                            ))}
                                                    </SelectContent>
                                                </Select>
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="batchNumber"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Batch Number <MandatoryField />
                                            </Label>

                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    className="h-7 text-xs"
                                                    placeholder="Enter Batch Number"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="unitCost"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Unit Cost (in {currencySymbol}) <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="totalValue"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Total Value <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="location"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Location <MandatoryField />
                                            </Label>

                                            <FormControl>
                                                <Input
                                                    {...field}
                                                    className="h-7 text-xs"
                                                    placeholder="Enter city, state..."
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid grid-cols-3 items-start gap-3">
                                <FormField
                                    control={control}
                                    name="stockOnHand"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Stock on hand <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="reservedStock"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Reserved Stock <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="availableStock"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Available Stock <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="minimumStockLevel"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Minimum Stock Level <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="maximumStockLevel"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">
                                                Maximum Stock Level <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    {...field}
                                                    value={field.value ?? ''}
                                                    onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                    className="h-7 text-xs"
                                                />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <div className="grid grid-cols-3 items-start gap-3">
                                <FormField
                                    control={control}
                                    name="expiryDate"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">Expiry</Label>
                                            <FormControl>
                                                <Input type="date" {...field} className="h-7 text-xs" />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="lastRestockDate"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">Last Restock</Label>
                                            <FormControl>
                                                <Input type="date" {...field} className="h-7 text-xs" />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="lastSaleDate"
                                    render={({ field }) => (
                                        <FormItem className="gap-1">
                                            <Label className="gap-1 text-xs">Last Sale</Label>
                                            <FormControl>
                                                <Input type="date" {...field} className="h-7 text-xs" />
                                            </FormControl>
                                            <FormMessage className="text-[10px]" />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700">
                                {isEditing ? 'Update Inventory' : 'Add Inventory'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default StockInventoryForm;
