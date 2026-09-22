import { useForm, Controller } from 'react-hook-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import { useEffect, useState } from 'react';
import { COMPANY_DEBTOR_TYPES, CompanyDebtorType, TaxStatus, UpdatedCompanyCreditor } from '@/types/creditor.types';
import { useCreateDebtorFn, useUpdateDebtorFn } from '@/api-queries/debtor';
import { toast } from 'sonner';
import moment from 'moment-timezone';
import { cleanDataPayload } from '@/utils/helpers';
import { getCompanies, Company } from '@/api-queries/company-details';
import BankAccountTypeSelect from '@/components/custom-components/bank-account-type-select';

interface AccountInformationFormData {
    accountNumber: string;
    name: string;
    alternativeName?: string;
    tradingAs?: string;
    companyRegistrationNumber?: string;
    taxNumber?: string;
    taxStatus: TaxStatus;
    preferredTaxRate: string;
    title?: string;
    initials?: string;
    idNumber?: string;
    contact?: string;
    birthday?: string;
    cellphoneNumber?: string;
    emailAddress?: string;
    faxNumber?: string;
    telephoneNumberOne?: string;
    telephoneNumberTwo?: string;
    country?: string;
    area?: string;
    postalAddress?: string;
    postalCode?: string;
    deliveryAddress?: string;
    deliveryAddressPostalCode?: string;
    deliveryRoute?: string;
    picture?: FileList | null;
    companyDebtorType: CompanyDebtorType;
    useAlternateBillingCompany?: boolean;
    billingCompanyId?: string | null;
    terms: string;
    requireTenderOnAccountSale: boolean;
    bankName?: string;
    bankAccount?: string;
    bankBranchCode?: string;
    bankAccountType?: string;
    bankEftNumber?: string;
}

const AccountInformation = ({ debtor, onClose }: { debtor: UpdatedCompanyCreditor | null; onClose: () => void }) => {
    // Get company data from localStorage
    const getCompanyData = () => {
        try {
            const authStore = localStorage.getItem('pos-auth-store');
            if (!authStore) return { id: '', name: '' };
            
            const parsed = JSON.parse(authStore);
            return {
                id: parsed?.state?.company?.id || '',
                name: parsed?.state?.company?.companyName || ''
            };
        } catch (e) {
            console.error('Failed to read company data from pos-auth-store', e);
            return { id: '', name: '' };
        }
    };

    const companyData = getCompanyData();
    const [companies, setCompanies] = useState<Company[]>([]);
    const [loadingCompanies, setLoadingCompanies] = useState(false);

    const { register, handleSubmit, control, watch, reset, setValue } = useForm<AccountInformationFormData>({
        defaultValues: {
            accountNumber: debtor?.accountNumber || '',
            name: debtor?.name || '',
            // alternativeName: debtor?.alternativeName || '',
            tradingAs: debtor?.tradingAs || '',
            companyRegistrationNumber: debtor?.companyRegistrationNumber || '',
            taxNumber: debtor?.taxNumber || '',
            taxStatus: debtor?.taxStatus || TaxStatus.NON_VAT,
            preferredTaxRate: debtor?.preferredTaxRate || '0',
            title: debtor?.title || '',
            initials: debtor?.initials || '',
            idNumber: debtor?.idNumber || '',
            contact: debtor?.contact || '',
            birthday: debtor?.birthday || '',
            cellphoneNumber: debtor?.cellphoneNumber || '',
            emailAddress: debtor?.emailAddress || '',
            faxNumber: debtor?.faxNumber || '',
            telephoneNumberOne: debtor?.telephoneNumberOne || '',
            telephoneNumberTwo: debtor?.telephoneNumberTwo || '',
            country: debtor?.countryId || '',
            area: debtor?.area || '',
            postalAddress: debtor?.postalAddress || '',
            postalCode: debtor?.postalCode || '',
            deliveryAddress: debtor?.deliveryAddress || '',
            deliveryAddressPostalCode: debtor?.deliveryAddressPostalCode || '',
            deliveryRoute: debtor?.deliveryAddress || '',
            companyDebtorType: debtor?.companyDebtorType || 'EXTERNAL',
            useAlternateBillingCompany: (debtor as any)?.useAlternateBillingCompany ?? false,
            billingCompanyId: (debtor as any)?.billingCompanyId || companyData.id,
            terms: (debtor as any)?.paymentTerms || 'COD',
            requireTenderOnAccountSale: (debtor as any)?.requireTenderOnAccountSale ?? true,
            bankName: debtor?.CompanyCreditorBankingInfo?.bankName || '',
            bankAccount: debtor?.CompanyCreditorBankingInfo?.bankAccount || '',
            bankBranchCode: debtor?.CompanyCreditorBankingInfo?.bankBranchCode || '',
            bankAccountType: debtor?.CompanyCreditorBankingInfo?.bankAccountType || '',
            bankEftNumber: debtor?.CompanyCreditorBankingInfo?.bankEftNumber || '',
        },
    });

    const { mutate: createDebtor } = useCreateDebtorFn();
    const { mutate: updateDebtor } = useUpdateDebtorFn();

    const companyDebtorType = watch('companyDebtorType');
    const showAlternateBilling = companyDebtorType === 'COMPANY_OWNED';

    useEffect(() => {
        const fetchCompanies = async () => {
            if (!showAlternateBilling) return;
            
            setLoadingCompanies(true);
            try {
                const response = await getCompanies({}); 
                setCompanies(response.data || []);
            } catch (error) {
                console.error('Failed to fetch companies:', error);
                toast.error('Failed to load companies list');
            } finally {
                setLoadingCompanies(false);
            }
        };

        fetchCompanies();
    }, [showAlternateBilling]);

    const onSubmit = (data: AccountInformationFormData) => {
        const { bankName, bankAccount, bankBranchCode, bankAccountType, bankEftNumber, ...rest } = data;
        const bankingInfo = cleanDataPayload({ bankName, bankAccount, bankBranchCode, bankAccountType, bankEftNumber });
        const hasBankingDetails = Boolean(bankingInfo?.bankName && bankingInfo?.bankAccount);
        const payload = cleanDataPayload(rest);
        if (debtor) {
            updateDebtor(
                {
                    ...debtor,
                    debtorId: debtor?.id,
                    ...payload,
                    ...(hasBankingDetails ? { bankingInfo } : {}),
                },
                {
                    onSuccess: () => {
                        toast.success('Debtor updated successfully');
                        reset();
                        onClose();
                    },
                    onError: (error: any) => {
                        // @ts-ignore
                        toast.error(error?.response.data.message || 'Internal Server Error!');
                    },
                },
            );
        } else {
            createDebtor(
                {
                    ...payload,
                    timezone: moment.tz.guess(),
                    ...(hasBankingDetails ? { bankingInfo } : {}),
                },
                {
                    onSuccess: () => {
                        toast.success('Debtor created successfully');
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

        if (data.picture && data.picture.length > 0) {
            console.log('Picture:', data.picture[0].name);
        }
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for Account Information');
    };

    const logoFile = watch('picture');
    const [logoPreview, setLogoPreview] = useState<string | null>(null);

    // Set billing company data
    useEffect(() => {
        if (!debtor) {
            setValue('billingCompanyId', companyData.id);
            setValue('useAlternateBillingCompany', false);
        } else {
            // For editing existing debtor
            setValue('billingCompanyId', (debtor as any)?.billingCompanyId || companyData.id);
        }
    }, [debtor, setValue, companyData.id]);

    useEffect(() => {
        if (logoFile && logoFile.length > 0) {
            const file = logoFile[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                setLogoPreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        } else {
            setLogoPreview(null);
        }
    }, [logoFile]);

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="flex h-full flex-col">
            <div className="flex-1 overflow-auto">
                <div className="grid grid-cols-1 gap-3 p-2 lg:grid-cols-2">
                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Debtor Information</CardTitle>
                        </CardHeader>

                        <CardContent className="grid gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="accountNumber" className="text-sm">
                                    Account Number
                                </Label>
                                <Input id="accountNumber" {...register('accountNumber')} className="col-span-2 h-8" />
                            </div>

                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="name" className="text-sm">
                                    Name
                                </Label>
                                <Input id="name" {...register('name')} className="col-span-2 h-8" />
                            </div>
                            {/* <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="alterNativeName" className="text-sm">
                                    Alternative Name
                                </Label>
                                <Input id="alterNativeName" {...register('alterNativeName')} className="col-span-2 h-8" />
                            </div> */}

                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="tradingAs" className="text-sm">
                                    Trading As
                                </Label>
                                <Input id="tradingAs" {...register('tradingAs')} className="col-span-2 h-8" />
                            </div>

                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="companyDebtorType" className="text-sm">
                                    Debtor Type
                                </Label>
                                <Controller
                                    name="companyDebtorType"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select company debtor type" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {COMPANY_DEBTOR_TYPES?.map((type) => (
                                                    <SelectItem key={type.value} value={type.value}>
                                                        {type.label}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>

                            {showAlternateBilling && (
                                <>
                                    <div className="grid grid-cols-3 items-center gap-2">
                                        <Label className="text-sm">Use Alternate Billing Company</Label>
                                        <div className="col-span-2">
                                            <Controller
                                                name="useAlternateBillingCompany"
                                                control={control}
                                                render={({ field }) => (
                                                    <Checkbox
                                                        checked={!!field.value}
                                                        onCheckedChange={field.onChange}
                                                    />
                                                )}
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 items-center gap-2">
                                        <Label className="text-sm">Billing Company</Label>
                                        <Controller
                                            name="billingCompanyId"
                                            control={control}
                                            render={({ field }) => (
                                                <Select onValueChange={field.onChange} value={field.value || undefined}>
                                                    <SelectTrigger className="col-span-2 h-8 w-full">
                                                        <SelectValue placeholder="Select billing company" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {loadingCompanies ? (
                                                            <SelectItem value="any" disabled>Loading companies...</SelectItem>
                                                        ) : (
                                                            companies.map((company) => (
                                                                <SelectItem key={company.id} value={company.id}>
                                                                    {company.companyName || company.companyName}
                                                                </SelectItem>
                                                            ))
                                                        )}
                                                        {companyData.id && !companies.some(c => c.id === companyData.id) && (
                                                            <SelectItem value={companyData.id}>
                                                                {companyData.name} (Current)
                                                            </SelectItem>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        />
                                    </div>
                                </>
                            )}

                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="companyRegistrationNumber" className="text-sm">
                                    Company Registry No
                                </Label>
                                <Input
                                    id="companyRegistrationNumber"
                                    {...register('companyRegistrationNumber')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Tax No</Label>
                                <Input {...register('taxNumber')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="taxStatus" className="text-sm">
                                    Tax Status
                                </Label>
                                <Controller
                                    name="taxStatus"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select tax status" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Registered">Registered</SelectItem>
                                                <SelectItem value="Unregistered">Unregistered</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Preferred Tax Rate</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Controller
                                        name="preferredTaxRate"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox checked={!!field.value} onCheckedChange={field.onChange} />
                                        )}
                                    />
                                    <Select>
                                        <SelectTrigger className="h-8 w-full flex-1">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="15%">15%</SelectItem>
                                            <SelectItem value="0%">0%</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            {/* ========== NEW FIELD: Payment Terms ========== */}
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Payment Terms</Label>
                                <Controller
                                    name="terms"
                                    control={control}
                                    render={({ field }) => (
                                        <Select
                                            onValueChange={(value) => {
                                                field.onChange(value);
                                                setValue('requireTenderOnAccountSale', value === 'COD');
                                            }}
                                            value={field.value}
                                        >
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select payment terms" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="COD">COD</SelectItem>
                                                <SelectItem value="7 Days">7 Days</SelectItem>
                                                <SelectItem value="15 Days">15 Days</SelectItem>
                                                <SelectItem value="30 Days">30 Days</SelectItem>
                                                <SelectItem value="45 Days">45 Days</SelectItem>
                                                <SelectItem value="60 Days">60 Days</SelectItem>
                                                <SelectItem value="90 Days">90 Days</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            {/* ============================================== */}
                        </CardContent>
                    </Card>

                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Contact Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="title" className="text-sm">
                                    Title
                                </Label>
                                <Controller
                                    name="title"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select title" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="Mr.">Mr.</SelectItem>
                                                <SelectItem value="Ms.">Ms.</SelectItem>
                                                <SelectItem value="Mrs.">Mrs.</SelectItem>
                                                <SelectItem value="Dr.">Dr.</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="initials" className="text-sm">
                                    Initials
                                </Label>
                                <Input id="initials" {...register('initials')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="idNumber" className="text-sm">
                                    I.D. Number
                                </Label>
                                <Input id="idNumber" {...register('idNumber')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="contact" className="text-sm">
                                    Contact
                                </Label>
                                <Input id="contact" {...register('contact')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="birthday" className="text-sm">
                                    Birthday
                                </Label>
                                <Input id="birthday" type="date" {...register('birthday')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="cellphoneNumber" className="text-sm">
                                    Cellphone Number
                                </Label>
                                <Input
                                    id="cellphoneNumber"
                                    {...register('cellphoneNumber')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="emailAddress" className="text-sm">
                                    E-Mail Address
                                </Label>
                                <Input
                                    id="emailAddress"
                                    type="email"
                                    {...register('emailAddress')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="faxNumber" className="text-sm">
                                    Fax Number
                                </Label>
                                <Input id="faxNumber" {...register('faxNumber')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="telephoneNumberOne" className="text-sm">
                                    Telephone Number 1
                                </Label>
                                <Input
                                    id="telephoneNumberOne"
                                    {...register('telephoneNumberOne')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="telephoneNumberTwo" className="text-sm">
                                    Telephone Number 2
                                </Label>
                                <Input
                                    id="telephoneNumberTwo"
                                    {...register('telephoneNumberTwo')}
                                    className="col-span-2 h-8"
                                />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Address</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="country" className="text-sm">
                                    Country
                                </Label>
                                <Controller
                                    name="country"
                                    control={control}
                                    render={({ field }) => (
                                        <Select onValueChange={field.onChange} value={field.value}>
                                            <SelectTrigger className="col-span-2 h-8 w-full">
                                                <SelectValue placeholder="Select country" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="South Africa">South Africa</SelectItem>
                                                <SelectItem value="USA">USA</SelectItem>
                                                <SelectItem value="UK">UK</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="area" className="text-sm">
                                    Area
                                </Label>
                                <Input id="area" {...register('area')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-start gap-2">
                                <Label htmlFor="postalAddress" className="pt-2 text-sm">
                                    Postal Address
                                </Label>
                                <textarea
                                    id="postalAddress"
                                    {...register('postalAddress')}
                                    rows={3}
                                    className="border-input focus:ring-ring col-span-2 resize-none rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="postalCode" className="text-sm">
                                    Postal Code
                                </Label>
                                <Input id="postalCode" {...register('postalCode')} className="h-8 w-24" />
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Delivery Address</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-start gap-2">
                                <Label htmlFor="deliveryAddress" className="pt-2 text-sm">
                                    Delivery Address
                                </Label>
                                <textarea
                                    id="deliveryAddress"
                                    {...register('deliveryAddress')}
                                    rows={4}
                                    className="border-input focus:ring-ring col-span-2 resize-none rounded-md border px-3 py-2 text-sm focus:ring-1 focus:outline-none"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="deliveryAddressPostalCode" className="text-sm">
                                    Delivery Postal Code
                                </Label>
                                <Input
                                    id="deliveryAddressPostalCode"
                                    {...register('deliveryAddressPostalCode')}
                                    className="h-8 w-24"
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label className="text-sm">Delivery Route</Label>
                                <div className="col-span-2 flex items-center gap-2">
                                    <Select>
                                        <SelectTrigger className="h-8 w-full flex-1">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="Route 1">Route 1</SelectItem>
                                            <SelectItem value="Route 2">Route 2</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <Input {...register('deliveryRoute')} className="h-8 flex-1" />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Banking Information</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4 py-0">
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
                                <Label htmlFor="bankBranchCode" className="text-sm">
                                    Branch Code
                                </Label>
                                <Input id="bankBranchCode" {...register('bankBranchCode')} className="col-span-2 h-8" />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankAccountType" className="text-sm">
                                    Bank Account Type
                                </Label>
                                <Controller
                                    name="bankAccountType"
                                    control={control}
                                    render={({ field }) => (
                                        <BankAccountTypeSelect
                                            value={field.value}
                                            onValueChange={field.onChange}
                                            className="col-span-2 h-8 w-full"
                                        />
                                    )}
                                />
                            </div>
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="bankEftNumber" className="text-sm">
                                    Bank EFT Number
                                </Label>
                                <Input id="bankEftNumber" {...register('bankEftNumber')} className="col-span-2 h-8" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* <Card className="flex-1 gap-0 overflow-hidden py-0 pb-2">
                        <CardHeader className="mb-2 gap-0 bg-white px-4 py-1">
                            <CardTitle className="text-sm">Picture</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2 p-4 py-0">
                            <div className="grid grid-cols-3 items-center gap-2">
                                <Label htmlFor="picture" className="text-sm">
                                    Upload Picture
                                </Label>
                                <Input
                                    id="picture"
                                    type="file"
                                    {...register('picture')}
                                    className="col-span-2 h-8"
                                    accept="image/*"
                                />
                            </div>
                            {logoPreview && (
                                <div className="grid grid-cols-3 items-center gap-2">
                                    <Label className="text-sm">Picture Preview</Label>
                                    <img
                                        src={logoPreview || '/placeholder.svg'}
                                        alt="Picture Preview"
                                        className="col-span-2 h-24 w-24 rounded-md border border-gray-200 object-contain"
                                    />
                                </div>
                            )}
                        </CardContent>
                    </Card> */}
                </div>
            </div>

            <div className="mt-4 flex-none">
                <AcceptHintActions onShowHints={handleShowHints} onAccept={handleSubmit(onSubmit)} />
            </div>
        </form>
    );
};

export default AccountInformation;