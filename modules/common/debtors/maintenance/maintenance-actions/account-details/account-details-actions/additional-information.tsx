import { useForm, Controller } from 'react-hook-form';
import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import { UpdatedCompanyCreditor } from '@/types/creditor.types';
import { useUpdateDebtorFn } from '@/api-queries/debtor';
import { useGetActiveDebtorGroups, debtorGroupLabel } from '@/api-queries/debtor/company-debtor-group';
import { toast } from 'sonner';

interface AdditionalInformationFormData {
    debtorGroup?: string;
    debtorSubGroup?: string;
    onHold: boolean;
    onHoldDays?: number;
    status?: string;
    expiryDate?: string;
    defaultPrintLayout?: string;
    defaultEmailLayout?: string;
    notification?: string;
    loyaltyAccount?: string;
    emailDocuments: boolean;
    autoEmailInvoices: boolean;
    autoEmailCreditNotes: boolean;
    smsMarketing: boolean;
    requireInvOrderNo: boolean;
    autoDeleteBackOrder: boolean;
    paymentMethod?: string;
    exportStatus?: string;
    invoiceDisc: number;
    settlementDisc: number;
    applyAsLineDiscount: boolean;
    allowCashSale: boolean;
    sellPrice?: string;
    ownPriceList?: number;
    defaultSellPrice?: string;
    normalRep?: number;
}

const AdditionalInformation = ({ debtor, onClose }: { debtor: any | null; onClose: () => void }) => {
    const { register, handleSubmit, control, reset } = useForm<AdditionalInformationFormData>({
        defaultValues: {
            debtorGroup:
                debtor?.companyDebtorGroupId ||
                debtor?.CompanyCreditorSetting?.companyDebtorGroupId ||
                debtor?.CompanyCreditorSetting?.debtorGroupId ||
                '',
            debtorSubGroup: debtor?.CompanyCreditorSetting?.debtorSubGroupId || '',
            onHold: debtor?.CompanyCreditorSetting?.onHold || false,
            onHoldDays: debtor?.CompanyCreditorSetting?.dormantDays || 0,
            status: debtor?.CompanyCreditorSetting?.status || '',
            expiryDate: debtor?.CompanyCreditorSetting?.expiryDate || '',
            defaultPrintLayout: debtor?.CompanyCreditorSetting?.defaultLayoutId || '',
            defaultEmailLayout: debtor?.CompanyCreditorSetting?.defaultLayoutId || '',
            notification: debtor?.CompanyCreditorSetting?.smsRecipient || '',
            loyaltyAccount: '',
            emailDocuments: debtor?.CompanyCreditorSetting?.emailDocuments || false,
            autoEmailInvoices: false,
            autoEmailCreditNotes: true,
            smsMarketing: false,
            requireInvOrderNo: debtor?.CompanyCreditorSetting?.requireGRVOrder || false,
            autoDeleteBackOrder: debtor?.CompanyCreditorSetting?.autoDeleteBackOrder || false,
            paymentMethod: debtor?.CompanyCreditorSetting?.paymentMethod || '',
            exportStatus: '',
            invoiceDisc: debtor?.CompanyCreditorSetting?.rebatePercentage || 0,
            settlementDisc: debtor?.CompanyCreditorSetting?.settlementDiscountPercentage || 0,
            applyAsLineDiscount: true,
            allowCashSale: false,
            sellPrice: 'Own pricelist',
            ownPriceList: 0,
            defaultSellPrice: 'Retail Price',
            normalRep: 0,
        },
    });

    const { mutate: updateDebtorFn } = useUpdateDebtorFn();

    // 3022 - group payment allocation resolves invoices from the debtor's group,
    // so the groups come from the Debtor Group master rather than a fixed list.
    const debtorGroupsQuery = useGetActiveDebtorGroups();
    const debtorGroups = useMemo(() => debtorGroupsQuery.data?.data?.rows || [], [debtorGroupsQuery.data]);
    // A debtor can sit in a group that is no longer ACTIVE; keep it selectable so the
    // saved value does not silently fall back to "No Group" on the next edit.
    const currentGroupId = debtor?.companyDebtorGroupId || debtor?.CompanyCreditorSetting?.companyDebtorGroupId || '';

    const onSubmit = (data: AdditionalInformationFormData) => {
        if (debtor) {
            const { debtorGroup, ...settingsData } = data;
            const resolvedGroupId = !debtorGroup || debtorGroup === '__none__' ? null : debtorGroup;
            updateDebtorFn(
                {
                    ...debtor,
                    debtorId: debtor.id,
                    // 3022 - debtor group field lives on the Company Debtor itself
                    companyDebtorGroupId: resolvedGroupId,
                    settings: {
                        ...settingsData,
                        // keep legacy creditor-setting mapping intact
                        debtorGroupId: resolvedGroupId,
                        companyDebtorGroupId: resolvedGroupId,
                    },
                },
                {
                    onSuccess: () => {
                        toast.success('Debtor Info updated successfully');
                        reset();
                        onClose();
                    },
                    onError: (error: any) => {
                        // @ts-ignore
                        toast.error(error?.response.data.message || 'Internal Server Error!');
                    },
                },
            );
        }
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for Additional Information');
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
            <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-1 gap-3 p-2 lg:grid-cols-2">
                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Additional Settings</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="debtorGroup" className="text-sm">
                                    Creditor Group
                                </Label>
                                <Controller
                                    name="debtorGroup"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select debtor group" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="__none__">No Group</SelectItem>
                                                {debtorGroups.map((group) => (
                                                    <SelectItem key={group.id} value={group.id}>
                                                        {debtorGroupLabel(group)}
                                                    </SelectItem>
                                                ))}
                                                {currentGroupId &&
                                                    !debtorGroups.some((group) => group.id === currentGroupId) && (
                                                        <SelectItem value={currentGroupId}>
                                                            {currentGroupId} (inactive group)
                                                        </SelectItem>
                                                    )}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="debtorSubGroup" className="text-sm">
                                    Creditor Sub Group
                                </Label>
                                <Input id="debtorSubGroup" {...register('debtorSubGroup')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">On Hold</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="onHold"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                    <Input
                                        id="onHoldDays"
                                        type="number"
                                        placeholder="Days"
                                        className="h-8 w-20"
                                        {...register('onHoldDays', { valueAsNumber: true })}
                                        disabled={!control._formValues.onHold}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="status" className="text-sm">
                                    Status
                                </Label>
                                <Controller
                                    name="status"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Active">Active</SelectItem>
                                                <SelectItem value="Inactive">Inactive</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="expiryDate" className="text-sm">
                                    Expiry Date
                                </Label>
                                <Input
                                    id="expiryDate"
                                    type="date"
                                    {...register('expiryDate')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="defaultPrintLayout" className="text-sm">
                                    Default Print Layout
                                </Label>
                                <Controller
                                    name="defaultPrintLayout"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select layout" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Layout 1">Layout 1</SelectItem>
                                                <SelectItem value="Layout 2">Layout 2</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="defaultEmailLayout" className="text-sm">
                                    Default Email Layout
                                </Label>
                                <Controller
                                    name="defaultEmailLayout"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select layout" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Layout 1">Layout 1</SelectItem>
                                                <SelectItem value="Layout 2">Layout 2</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="notification" className="text-sm">
                                    Notification
                                </Label>
                                <Controller
                                    name="notification"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select notification" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="REMINDER">REMINDER</SelectItem>
                                                <SelectItem value="ALERT">ALERT</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="loyaltyAccount" className="text-sm">
                                    Loyalty Account
                                </Label>
                                <Input id="loyaltyAccount" {...register('loyaltyAccount')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">E-Mail Documents</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="emailDocuments"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Auto Email Invoices</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="autoEmailInvoices"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Auto Email Credit Notes</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="autoEmailCreditNotes"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">SMS Marketing</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="smsMarketing"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Require Inv Order No</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="requireInvOrderNo"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Auto Delete BackOrder</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="autoDeleteBackOrder"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Sale and Discount Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="paymentMethod" className="text-sm">
                                    Payment Method
                                </Label>
                                <Controller
                                    name="paymentMethod"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select payment method" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Not Selected">Not Selected</SelectItem>
                                                <SelectItem value="Cash">Cash</SelectItem>
                                                <SelectItem value="Card">Card</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="exportStatus" className="text-sm">
                                    Export Status
                                </Label>
                                <Input id="exportStatus" {...register('exportStatus')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="invoiceDisc" className="text-sm">
                                    Invoice Disc%
                                </Label>
                                <Input
                                    id="invoiceDisc"
                                    type="number"
                                    step="0.01"
                                    {...register('invoiceDisc', { valueAsNumber: true })}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="settlementDisc" className="text-sm">
                                    Settlement Disc%
                                </Label>
                                <Input
                                    id="settlementDisc"
                                    type="number"
                                    step="0.01"
                                    {...register('settlementDisc', { valueAsNumber: true })}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Apply as Line Discount</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="applyAsLineDiscount"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Allow Cash Sale</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="allowCashSale"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="sellPrice" className="text-sm">
                                    Sell Price
                                </Label>
                                <Controller
                                    name="sellPrice"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select sell price" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Own pricelist">Own pricelist</SelectItem>
                                                <SelectItem value="Standard">Standard</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="ownPriceList" className="text-sm">
                                    Own Price List
                                </Label>
                                <Input
                                    id="ownPriceList"
                                    type="number"
                                    {...register('ownPriceList', { valueAsNumber: true })}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="defaultSellPrice" className="text-sm">
                                    Default Sell Price
                                </Label>
                                <Controller
                                    name="defaultSellPrice"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select default sell price" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Retail Price">Retail Price</SelectItem>
                                                <SelectItem value="Wholesale Price">Wholesale Price</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="normalRep" className="text-sm">
                                    Normal Rep
                                </Label>
                                <Input
                                    id="normalRep"
                                    type="number"
                                    {...register('normalRep', { valueAsNumber: true })}
                                    className="col-span-2 h-8"
                                />
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <div className="mt-4 flex-none">
                <AcceptHintActions onShowHints={handleShowHints} onAccept={handleSubmit(onSubmit)} />
            </div>
        </form>
    );
};

export default AdditionalInformation;
