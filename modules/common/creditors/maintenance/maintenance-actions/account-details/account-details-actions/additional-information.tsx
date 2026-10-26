import { useForm, Controller } from 'react-hook-form';
import { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import { UpdatedCompanyCreditor } from '@/types/creditor.types';
import { useUpdateCreditorFn } from '@/api-queries/creditor';
import { toast } from 'sonner';
import { cleanDataPayload } from '@/utils/helpers';

interface AdditionalInformationFormData {
    creditorGroup?: string;
    creditorSubGroup?: string;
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

const AdditionalInformation = ({
    creditor,
    onClose,
    createMode = false,
    onDraftChange,
    onAccept,
}: {
    creditor: UpdatedCompanyCreditor | null;
    onClose: () => void;
    createMode?: boolean;
    onDraftChange?: (settings: Record<string, unknown>) => void;
    onAccept?: () => void;
}) => {
    const { register, handleSubmit, control, reset, watch, getValues } = useForm<AdditionalInformationFormData>({
        defaultValues: {
            creditorGroup: creditor?.CompanyCreditorSetting?.creditorGroupId || '',
            creditorSubGroup: creditor?.CompanyCreditorSetting?.creditorSubGroupId || '',
            onHold: creditor?.CompanyCreditorSetting?.onHold || false,
            onHoldDays: creditor?.CompanyCreditorSetting?.dormantDays || 0,
            status: creditor?.CompanyCreditorSetting?.status
                ? String(creditor.CompanyCreditorSetting.status).toUpperCase()
                : '',
            expiryDate: creditor?.CompanyCreditorSetting?.expiryDate || '',
            defaultPrintLayout: creditor?.CompanyCreditorSetting?.defaultLayoutId || '',
            defaultEmailLayout: creditor?.CompanyCreditorSetting?.defaultLayoutId || '',
            notification: creditor?.CompanyCreditorSetting?.smsRecipient || '',
            loyaltyAccount: '',
            emailDocuments: creditor?.CompanyCreditorSetting?.emailDocuments || false,
            autoEmailInvoices: false,
            autoEmailCreditNotes: true,
            smsMarketing: false,
            requireInvOrderNo: creditor?.CompanyCreditorSetting?.requireGRVOrder || false,
            autoDeleteBackOrder: creditor?.CompanyCreditorSetting?.autoDeleteBackOrder || false,
            paymentMethod: creditor?.CompanyCreditorSetting?.paymentMethod || '',
            exportStatus: '',
            invoiceDisc: creditor?.CompanyCreditorSetting?.rebatePercentage || 0,
            settlementDisc: creditor?.CompanyCreditorSetting?.settlementDiscountPercentage || 0,
            applyAsLineDiscount: true,
            allowCashSale: false,
            sellPrice: 'Own pricelist',
            ownPriceList: 0,
            defaultSellPrice: 'Retail Price',
            normalRep: 0,
        },
    });

    const { mutate: updateCreditorFn } = useUpdateCreditorFn();

    const buildDraftSettings = (values: AdditionalInformationFormData) =>
        cleanDataPayload({
            ...values,
            status: values.status ? String(values.status).toUpperCase() : values.status,
        });

    // In add mode there is no creditor row to save against yet, so keep the parent's
    // create extras in sync while the user types in this tab.
    useEffect(() => {
        if (!createMode || !onDraftChange) return;
        onDraftChange(buildDraftSettings(getValues()));
        const subscription = watch((values) =>
            onDraftChange(buildDraftSettings(values as AdditionalInformationFormData)),
        );
        return () => subscription.unsubscribe();
    }, [createMode, onDraftChange]);

    const onSubmit = (data: AdditionalInformationFormData) => {
        if (creditor) {
            const settings = {
                ...data,
                status: data.status ? String(data.status).toUpperCase() : data.status,
            };
            // Banking is owned by the Payment Settings tab: never send its row id or
            // ownership columns from this tab.
            const {
                bankingInfo: _bankingInfo,
                CompanyCreditorBankingInfo: _banking,
                CompanyCreditorSetting: _setting,
                ...record
            } = creditor;
            const payload = {
                ...record,
                creditorId: creditor.id,
                // Keep a top-level status for APIs that read it from the record
                // instead of the settings block.
                status: settings.status || creditor.CompanyCreditorSetting?.status || null,
                settings,
            };

            updateCreditorFn(
                payload,
                {
                    onSuccess: () => {
                        toast.success('Creditor Info updated successfully');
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
                                <Label htmlFor="creditorGroup" className="text-sm">
                                    Creditor Group
                                </Label>
                                <Controller
                                    name="creditorGroup"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select creditor group" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="No Group">No Group</SelectItem>
                                                <SelectItem value="Group A">Group A</SelectItem>
                                                <SelectItem value="Group B">Group B</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="creditorSubGroup" className="text-sm">
                                    Creditor Sub Group
                                </Label>
                                <Input
                                    id="creditorSubGroup"
                                    {...register('creditorSubGroup')}
                                    className="col-span-2 h-8"
                                />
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
                                                <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                                                <SelectItem value="INACTIVE">INACTIVE</SelectItem>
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
                                                <SelectItem value="EFT">EFT</SelectItem>
                                                <SelectItem value="Cheque">Cheque</SelectItem>
                                                <SelectItem value="Bank Transfer">Bank Transfer</SelectItem>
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
                <AcceptHintActions
                    onShowHints={handleShowHints}
                    onAccept={onAccept ?? handleSubmit(onSubmit)}
                />
            </div>
        </form>
    );
};

export default AdditionalInformation;
