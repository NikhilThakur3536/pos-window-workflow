import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup,RadioGroupItem } from '@/components/ui/radio-group';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// APIs & Types

import {
    Company,
    CompanyCreateSchema,
    companyCreateSchema,
    CompanyUpdateSchema,
    companyUpdateSchema,
    useCreateCompany,
    useUpdateCompany,
} from '@/api-queries/company-details';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { bankAccountTypes } from '@/lib/constant';
import { LanguageDetails, useGetLanguages } from '@/api-queries/system/languages';
import { CharacterSetDetails, useGetCharacterSets } from '@/api-queries/system/character-sets';
import { useGetCompanyStates } from '@/api-queries/locations/state';
import { useGetLocationConfigurations } from '@/api-queries/locations/config';
import { cleanDataPayload } from '@/utils/helpers';

interface CompanyDetailFormProps {
    open: boolean;
    onClose: () => void;
    editData: Company | null;
}

const CompanyDetailForm = ({ open, editData, onClose }: CompanyDetailFormProps) => {
    const languages = useGetLanguages({})?.data?.data;
    const characterSets = useGetCharacterSets({})?.data?.data;
    const isStateAllowed = useGetLocationConfigurations({})?.data?.data?.rows?.[0]?.showState === 'dropdown';
    const states = useGetCompanyStates({})?.data?.data?.rows;
    const createItemData = useCreateCompany();
    const updateItemData = useUpdateCompany();

    const isEditing = !!editData;

    const form = useForm<CompanyCreateSchema | CompanyUpdateSchema>({
        resolver: zodResolver(isEditing ? companyUpdateSchema : companyCreateSchema),
        defaultValues: {
            ...(editData ? { id: editData.id } : { timezone: moment.tz.guess() }),
            companyIdentificationNumber: editData?.companyIdentificationNumber || 0,
            companyName: editData?.companyName || '',
            addressLineOne: editData?.addressLineOne || '',
            addressLineTwo: editData?.addressLineTwo || '',
            addressLineThree: editData?.addressLineThree || '',
            addressLineFour: editData?.addressLineFour || '',
            postalCode: editData?.postalCode || '',
            stateId: editData?.stateId || '',
            telephone: editData?.telephone || '',
            faxNumber: editData?.faxNumber || '',
            emailAddress: editData?.emailAddress || '',
            taxNumber: editData?.taxNumber || '',
            customsCode: editData?.customsCode || '',
            companyRegistrationNumber: editData?.companyRegistrationNumber || '',
            bankAccountNumber: editData?.bankAccountNumber || '',
            bankName: editData?.bankName || '',
            bankBranchCode: editData?.bankBranchCode || '',
            bankAccountType: editData?.bankAccountType || '',
            characterSetId: editData?.characterSetId || '',
            languageId: editData?.languageId || '',
            allowInterCompanyTransfers: editData?.allowInterCompanyTransfers ?? false,
        },
    });

    const { handleSubmit, control } = form;

    function onSubmit(values: CompanyCreateSchema | CompanyUpdateSchema) {
        const payload = cleanDataPayload(values);

        if (editData) {
            if (!editData.id) return toast.error('Company Details ID is required');

            return updateItemData.mutate(payload as CompanyUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Company Details updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('Company Details updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        }

        createItemData.mutate(payload as CompanyCreateSchema, {
            onSuccess: (data) => {
                if (data.success) {
                    toast.success('Company Details created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error('Company Details creation failed');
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
            <DialogContent className="sm:max-w-[1080px]">
                <DialogHeader>
                    <DialogTitle className="font-semibold">
                        {isEditing ? 'Edit Company Details' : 'Add Company Details'}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-3 rounded-md border border-blue-500 bg-gray-100 p-3 text-xs"
                    >
                        <div className="max-h-[70vh] space-y-3 overflow-auto">
                            <div>
                                <h2 className="mb-2 text-sm font-semibold text-blue-700">Company Details</h2>
                                <div className="grid grid-cols-4 items-start gap-3">
                                    <FormField
                                        control={control}
                                        name="companyIdentificationNumber"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Company ID <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input
                                                        type="number"
                                                        {...field}
                                                        value={field.value ?? ''}
                                                        onChange={(e) => field.onChange(e.target.valueAsNumber || '')}
                                                        className="!h-7 text-xs"
                                                    />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="companyName"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Company Name <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="postalCode"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Postal Code <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="taxNumber"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Tax Number</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="languageId"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Languages <MandatoryField parentFontSize={true} />
                                                </Label>

                                                <FormControl>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <SelectTrigger className="!h-7 text-xs">
                                                            <SelectValue placeholder="Select language" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {languages &&
                                                                languages.map((data: LanguageDetails) => (
                                                                    <SelectItem key={data.id} value={data.id}>
                                                                        {data.name} ({data.code})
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
                                        name="characterSetId"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Character Sets <MandatoryField parentFontSize={true} />
                                                </Label>

                                                <FormControl>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <SelectTrigger className="!h-7 text-xs">
                                                            <SelectValue placeholder="Select character set" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {characterSets &&
                                                                characterSets.map((data: CharacterSetDetails) => (
                                                                    <SelectItem key={data.id} value={data.id}>
                                                                        {data.name} ({data.code})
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
                                        name="customsCode"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Custom Code</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="companyRegistrationNumber"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Company Registration Number</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Bank Account Details */}
                            <div>
                                <h2 className="mb-2 text-sm font-semibold text-blue-700">Bank Account Details</h2>
                                <div className="grid grid-cols-4 items-start gap-3">
                                    <FormField
                                        control={control}
                                        name="bankAccountNumber"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Account Number <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="bankName"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Bank Name <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="bankBranchCode"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Branch Code <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="bankAccountType"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Type <MandatoryField parentFontSize={true} />
                                                </Label>

                                                <FormControl>
                                                    <Select onValueChange={field.onChange} value={field.value}>
                                                        <SelectTrigger className="!h-7 text-xs">
                                                            <SelectValue placeholder="Select bank account type" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {bankAccountTypes &&
                                                                bankAccountTypes.map((data) => (
                                                                    <SelectItem key={data} value={data}>
                                                                        {data}
                                                                    </SelectItem>
                                                                ))}
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            <div>
                                <h2 className="mb-2 text-sm font-semibold text-blue-700">Address & Contact</h2>
                                <div className="grid grid-cols-4 items-start gap-3">
                                    <FormField
                                        control={control}
                                        name="addressLineOne"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Address Line 1 <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="addressLineTwo"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Address Line 2</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="addressLineThree"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Address Line 3</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="addressLineFour"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Address Line 4</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    {isStateAllowed && (
                                        <FormField
                                            control={control}
                                            name="stateId"
                                            render={({ field }) => (
                                                <FormItem className="gap-1">
                                                    <Label className="gap-1 text-xs">
                                                        State 
                                                    </Label>

                                                    <FormControl>
                                                        <Select onValueChange={field.onChange} value={field.value}>
                                                            <SelectTrigger className="!h-7 text-xs">
                                                                <SelectValue placeholder="Select company state" />
                                                            </SelectTrigger>
                                                            <SelectContent>
                                                                {states &&
                                                                    states.map((data) => (
                                                                        <SelectItem key={data.id} value={data.id}>
                                                                            {data.name}
                                                                        </SelectItem>
                                                                    ))}
                                                            </SelectContent>
                                                        </Select>
                                                    </FormControl>
                                                    <FormMessage className="text-[10px]" />
                                                </FormItem>
                                            )}
                                        />
                                    )}

                                    <FormField
                                        control={control}
                                        name="telephone"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Telephone <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="faxNumber"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">Fax Number</Label>
                                                <FormControl>
                                                    <Input {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={control}
                                        name="emailAddress"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Email Address <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <Input type="email" {...field} className="!h-7 text-xs" />
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={control}
                                        name="allowInterCompanyTransfers"
                                        render={({ field }) => (
                                            <FormItem className="gap-1">
                                                <Label className="gap-1 text-xs">
                                                    Allow Inter Company Transfers <MandatoryField parentFontSize={true} />
                                                </Label>
                                                <FormControl>
                                                    <RadioGroup
                                                        onValueChange={(value) => field.onChange(value === 'true')}
                                                        value={field.value ? 'true' : 'false'}
                                                        className="flex flex-row gap-6 pt-1"
                                                    >
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="true" id="allow-true" />
                                                            <Label htmlFor="allow-true" className="cursor-pointer">Yes</Label>
                                                        </div>
                                                        <div className="flex items-center space-x-2">
                                                            <RadioGroupItem value="false" id="allow-false" />
                                                            <Label htmlFor="allow-false" className="cursor-pointer">No</Label>
                                                        </div>
                                                    </RadioGroup>
                                                </FormControl>
                                                <FormMessage className="text-[10px]" />
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700">
                                {isEditing ? 'Update Company' : 'Create Company'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default CompanyDetailForm;
