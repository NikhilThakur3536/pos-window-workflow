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

interface PaymentSettingsFormData {
    bankName?: string;
    bankAccount?: string;
    bankSubAccount?: string;
    bankBranchCode?: string;
    bankEftNumber?: string;
    bankAccountType: string;
    currency: string;
    bankProofOfPayment?: string;
    groupAccount?: string;
    terms?: string;
    creditLimit: number;
    insuredCreditLimit: number;
    interestRiskProfile?: string;
    enforceCreditLimitChecking: boolean;
    excludeFromInterest: boolean;
}

const PaymentSettings = ({ creditor }: { creditor: UpdatedCompanyCreditor | null }) => {
    const { CompanyCreditorBankingInfo } = creditor || {};

    const { register, handleSubmit, control, reset } = useForm<PaymentSettingsFormData>({
        defaultValues: {
            bankName: CompanyCreditorBankingInfo?.bankName || '',
            bankAccount: CompanyCreditorBankingInfo?.bankAccount || '',
            bankSubAccount: CompanyCreditorBankingInfo?.bankSubAccount || '',
            bankBranchCode: CompanyCreditorBankingInfo?.bankBranchCode || '',
            bankEftNumber: CompanyCreditorBankingInfo?.bankEftNumber || '',
            bankAccountType: CompanyCreditorBankingInfo?.bankAccountType || '',
            currency: CompanyCreditorBankingInfo?.currencyId || '',
            bankProofOfPayment: CompanyCreditorBankingInfo?.bankProofOfPayment || '',
            groupAccount: CompanyCreditorBankingInfo?.groupAccountId || '',
            terms: CompanyCreditorBankingInfo?.terms || '',
            creditLimit: CompanyCreditorBankingInfo?.creditLimit || 0,
            insuredCreditLimit: 0,
            interestRiskProfile: '',
            enforceCreditLimitChecking: false,
            excludeFromInterest: false,
        },
    });

    const { mutate: updateCreditorFn } = useUpdateCreditorFn();

    useEffect(() => {
        reset({
            bankName: CompanyCreditorBankingInfo?.bankName || '',
            bankAccount: CompanyCreditorBankingInfo?.bankAccount || '',
            bankSubAccount: CompanyCreditorBankingInfo?.bankSubAccount || '',
            bankBranchCode: CompanyCreditorBankingInfo?.bankBranchCode || '',
            bankEftNumber: CompanyCreditorBankingInfo?.bankEftNumber || '',
            bankAccountType: CompanyCreditorBankingInfo?.bankAccountType || '',
            currency: CompanyCreditorBankingInfo?.currencyId || '',
            bankProofOfPayment: CompanyCreditorBankingInfo?.bankProofOfPayment || '',
            groupAccount: CompanyCreditorBankingInfo?.groupAccountId || '',
            terms: CompanyCreditorBankingInfo?.terms || '',
            creditLimit: CompanyCreditorBankingInfo?.creditLimit || 0,
            insuredCreditLimit: 0,
            interestRiskProfile: '',
            enforceCreditLimitChecking: false,
            excludeFromInterest: false,
        });
    }, [creditor, reset]);

    const onSubmit = (data: PaymentSettingsFormData) => {
        if (creditor) {
            updateCreditorFn({
                ...creditor,
                creditorId: creditor.id,
                bankingInfo: { ...data },
            });
        }
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for Payment Settings');
    };

    const handleAccept = () => {
        handleSubmit(onSubmit)();
    };

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
            <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-2 gap-3 p-2">
                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Banking Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankName" className="text-sm">
                                    Bank Name
                                </Label>
                                <Input id="bankName" {...register('bankName')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankAccount" className="text-sm">
                                    Bank Account
                                </Label>
                                <Input id="bankAccount" {...register('bankAccount')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankSubAccount" className="text-sm">
                                    Bank Sub Account
                                </Label>
                                <Input id="bankSubAccount" {...register('bankSubAccount')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankBranchCode" className="text-sm">
                                    Bank Branch Code
                                </Label>
                                <Input id="bankBranchCode" {...register('bankBranchCode')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankEftNumber" className="text-sm">
                                    Bank EFT Number
                                </Label>
                                <Input id="bankEftNumber" {...register('bankEftNumber')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankAccountType" className="text-sm">
                                    Bank Account Type
                                </Label>
                                <Controller
                                    name="bankAccountType"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select account type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Cheque">Cheque</SelectItem>
                                                <SelectItem value="Savings">Savings</SelectItem>
                                                <SelectItem value="Credit">Credit</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="currency" className="text-sm">
                                    Currency
                                </Label>
                                <Controller
                                    name="currency"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Currency" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="ZAR">ZAR</SelectItem>
                                                <SelectItem value="USD">USD</SelectItem>
                                                <SelectItem value="EUR">EUR</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Bank Proof of Payment</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="bankProofOfPayment"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={!!field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Credit Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid grid-cols-1 gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="groupAccount" className="text-sm">
                                    Group Account
                                </Label>
                                <Controller
                                    name="groupAccount"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select group account" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="N/A">N/A</SelectItem>
                                                <SelectItem value="Group A">Group A</SelectItem>
                                                <SelectItem value="Group B">Group B</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="terms" className="text-sm">
                                    Terms
                                </Label>
                                <Controller
                                    name="terms"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select terms" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="N/A">N/A</SelectItem>
                                                <SelectItem value="30 Days">30 Days</SelectItem>
                                                <SelectItem value="60 Days">60 Days</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="creditLimit" className="text-sm">
                                    Credit Limit
                                </Label>
                                <Input
                                    id="creditLimit"
                                    type="number"
                                    {...register('creditLimit', { valueAsNumber: true })}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="insuredCreditLimit" className="text-sm">
                                    Insured Credit Limit
                                </Label>
                                <Input
                                    id="insuredCreditLimit"
                                    type="number"
                                    {...register('insuredCreditLimit', { valueAsNumber: true })}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="interestRiskProfile" className="text-sm">
                                    Interest Risk Profile
                                </Label>
                                <Input
                                    id="interestRiskProfile"
                                    {...register('interestRiskProfile')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Enforce Credit Limit Checking</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="enforceCreditLimitChecking"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Exclude from Interest</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="excludeFromInterest"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                </div>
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

export default PaymentSettings;
