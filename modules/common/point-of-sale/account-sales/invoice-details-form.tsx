import React, { useState } from 'react';
import { Controller } from 'react-hook-form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DebtorDialog } from '../hoc/debtor-dialog';
import { RepDialog } from '../hoc/rep-dialog';
import {
    RepresentativeDataType,
    WorkspaceType,
    StoreDepartmentType,
    WarehouseType,
} from '../cash-sales/cash-sales-types';
import { ChevronDown } from 'lucide-react';
import { STORES_LIST, WORKSPACES_LIST, WAREHOUSES_LIST } from '../../../dummy-data/cash-sales-dummy-data';
import { DebtorMaintenanceData } from '../../debtors/maintenance';
import type { Control, UseFormRegister, UseFormSetValue, UseFormWatch, FieldValues } from 'react-hook-form';
import { AccountSalesFormData } from '.';

interface InvoiceDetailsFormProps {
    register: UseFormRegister<AccountSalesFormData>;
    control: Control<AccountSalesFormData>;
    setValue: UseFormSetValue<AccountSalesFormData>;
    watch: UseFormWatch<AccountSalesFormData>;
}

const InvoiceDetailsForm = ({ register, control, setValue, watch }: InvoiceDetailsFormProps) => {
    const [isDebtorDialogOpen, setIsDebtorDialogOpen] = useState(false);
    const [isRepDialogOpen, setIsRepDialogOpen] = useState(false);

    const selectedRepValue = watch('repNumber');

    const handleSelectDebtor = (debtor: DebtorMaintenanceData) => {
        setValue('accountNo', debtor.account);
        setValue('nameAndAddressDetails', debtor.name);
        setValue('tel', debtor.telephone);
        setValue('email', debtor.email);
        setIsDebtorDialogOpen(false);
    };

    const handleSelectRep = (rep: RepresentativeDataType) => {
        setValue('repNumber', `${rep.name} - ${rep.repCode}`);
        setIsRepDialogOpen(false);
    };

    return (
        <>
            <div className="grid grid-cols-2 gap-4 overflow-y-auto px-4 py-2 md:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-gray-700">Document Details</h3>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="accountNo" className="w-28 shrink-0 text-xs">
                            Account No
                        </Label>
                        <div className="relative flex-grow">
                            <Input
                                id="accountNo"
                                {...register('accountNo')}
                                className="border-input h-7 w-full cursor-pointer rounded-md border bg-white px-2 py-1 pr-8 text-xs"
                                readOnly
                                onClick={() => setIsDebtorDialogOpen(true)}
                            />
                            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="nameAndAddressDetails" className="text-xs">
                            Name and Address Details
                        </Label>
                        <Textarea
                            id="nameAndAddressDetails"
                            {...register('nameAndAddressDetails')}
                            className="border-input h-16 rounded-md border bg-white text-xs"
                            readOnly
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="tel" className="w-28 shrink-0 text-xs">
                            Tel
                        </Label>
                        <Input
                            id="tel"
                            {...register('tel')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="email" className="w-28 shrink-0 text-xs">
                            Email
                        </Label>
                        <Input
                            id="email"
                            {...register('email')}
                            type="email"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="tax" className="w-28 shrink-0 text-xs">
                            Tax
                        </Label>
                        <Input
                            id="tax"
                            {...register('tax')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="invoiceDisc" className="w-28 shrink-0 text-xs">
                            Invoice Disc %
                        </Label>
                        <Input
                            id="invoiceDisc"
                            {...register('invoiceDisc', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-gray-700">Invoice Details</h3>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="invoiceDate" className="w-28 shrink-0 text-xs">
                            Invoice Date
                        </Label>
                        <Input
                            id="invoiceDate"
                            {...register('invoiceDate')}
                            readOnly
                            type="date"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="deliveryMethod" className="w-28 shrink-0 text-xs">
                            Delivery Method
                        </Label>
                        <Input
                            id="deliveryMethod"
                            {...register('deliveryMethod')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="invoiceNumber" className="w-28 shrink-0 text-xs">
                            Invoice Number
                        </Label>
                        <Input
                            id="invoiceNumber"
                            {...register('invoiceNumber')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="orderNumber" className="w-28 shrink-0 text-xs">
                            Order Number
                        </Label>
                        <Input
                            id="orderNumber"
                            {...register('orderNumber')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="repNumber" className="w-28 shrink-0 text-xs">
                            Rep Number
                        </Label>
                        <div className="relative flex-grow">
                            <Input
                                id="repNumber"
                                value={selectedRepValue}
                                className="border-input h-7 w-full cursor-pointer rounded-md border bg-white px-2 py-1 pr-8 text-xs"
                                readOnly
                                onClick={() => setIsRepDialogOpen(true)}
                            />
                            <ChevronDown className="pointer-events-none absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-500" />
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="invoiceMemo" className="w-28 shrink-0 text-xs">
                            Invoice Memo
                        </Label>
                        <Input
                            id="invoiceMemo"
                            {...register('invoiceMemo')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="deliveryNoteNo" className="w-28 shrink-0 text-xs">
                            Delivery Note No
                        </Label>
                        <Input
                            id="deliveryNoteNo"
                            {...register('deliveryNoteNo')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-gray-700">Additional Details</h3>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="storeDepartment" className="w-28 shrink-0 text-xs">
                            Store Department
                        </Label>
                        <Controller
                            name="storeDepartment"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs">
                                        <SelectValue placeholder="Select a store" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {STORES_LIST.map((store: StoreDepartmentType) => (
                                            <SelectItem key={store.value} value={store.value}>
                                                {store.label}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="sourceDocument" className="w-28 shrink-0 text-xs">
                            Source Document
                        </Label>
                        <Input
                            id="sourceDocument"
                            {...register('sourceDocument')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="workspace" className="w-28 shrink-0 text-xs">
                            Workspace
                        </Label>
                        <Controller
                            name="workspace"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs">
                                        <SelectValue placeholder="Select a workspace" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {WORKSPACES_LIST.map((ws: WorkspaceType) => (
                                            <SelectItem key={ws.code} value={ws.code}>
                                                {ws.name} - {ws.code}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                </div>

                <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-gray-700">Totals</h3>
                    <div className="flex items-center gap-2">
                        <Label className="w-28 shrink-0 text-xs">Invoice Inclusive</Label>
                        <Controller
                            name="invoiceInclusive"
                            control={control}
                            render={({ field }) => (
                                <RadioGroup
                                    onValueChange={field.onChange}
                                    value={field.value}
                                    className="flex space-x-4"
                                >
                                    <div className="flex items-center space-x-1">
                                        <RadioGroupItem value="Yes" id="invoiceInclusiveYes" className="h-4 w-4" />
                                        <Label htmlFor="invoiceInclusiveYes" className="text-xs">
                                            Yes
                                        </Label>
                                    </div>
                                    <div className="flex items-center space-x-1">
                                        <RadioGroupItem value="No" id="invoiceInclusiveNo" className="h-4 w-4" />
                                        <Label htmlFor="invoiceInclusiveNo" className="text-xs">
                                            No
                                        </Label>
                                    </div>
                                </RadioGroup>
                            )}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="warehouse" className="w-28 shrink-0 text-xs">
                            Warehouse
                        </Label>

                        <Controller
                            name="warehouse"
                            control={control}
                            render={({ field }) => (
                                <Select onValueChange={field.onChange} value={field.value}>
                                    <SelectTrigger className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs">
                                        <SelectValue placeholder="Select a warehouse" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {WAREHOUSES_LIST.map((ws: WarehouseType) => (
                                            <SelectItem key={ws.code} value={ws.code}>
                                                {ws.name} - {ws.code}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="internalOrderNo" className="w-28 shrink-0 text-xs">
                            Internal Order No
                        </Label>
                        <Input
                            id="internalOrderNo"
                            {...register('internalOrderNo')}
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="documentGP" className="w-28 shrink-0 text-xs">
                            Document GP %
                        </Label>
                        <Input
                            id="documentGP"
                            {...register('documentGP', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-right text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="goodsTotal" className="w-28 shrink-0 text-xs">
                            Goods Total
                        </Label>
                        <Input
                            id="goodsTotal"
                            {...register('goodsTotal', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-right text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="discountAmnt" className="w-28 shrink-0 text-xs">
                            Discount Amnt
                        </Label>
                        <Input
                            id="discountAmnt"
                            {...register('discountAmnt', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-right text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="taxAmount" className="w-28 shrink-0 text-xs">
                            Tax Amount
                        </Label>
                        <Input
                            id="taxAmount"
                            {...register('taxAmount', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-right text-xs"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <Label htmlFor="totalQuantity" className="w-28 shrink-0 text-xs">
                            Total Quantity
                        </Label>
                        <Input
                            id="totalQuantity"
                            {...register('totalQuantity', { valueAsNumber: true })}
                            type="number"
                            step="0.01"
                            className="border-input h-7 flex-grow rounded-md border bg-white px-2 py-1 text-right text-xs"
                        />
                    </div>
                </div>
            </div>

            <DebtorDialog
                isOpen={isDebtorDialogOpen}
                onClose={() => setIsDebtorDialogOpen(false)}
                onSelectDebtor={handleSelectDebtor}
            />
            <RepDialog
                isOpen={isRepDialogOpen}
                onClose={() => setIsRepDialogOpen(false)}
                onSelectRep={handleSelectRep}
            />
        </>
    );
};

export default InvoiceDetailsForm;
