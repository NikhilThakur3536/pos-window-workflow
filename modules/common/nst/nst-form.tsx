import { useEffect, useState } from 'react';
import type { ChangeEvent } from 'react';
import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ImagePlus, Loader2, Upload, X } from 'lucide-react';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { cleanDataPayload } from '@/utils/helpers';
import { useDebtorList } from '@/api-queries/debtor';
import SelectPopover from '@/components/select-popover';
import { useGetStockInventories } from '@/api-queries/company/stock-inventories';
import { useUploadImportFile } from '@/api-queries/s3upload';
import {
    NST_DISPOSITION_TYPES,
    NST_SOURCE_TYPES,
    DispositionCandidate,
    StockDispositionCreateSchema,
    stockDispositionCreateSchema,
    useCreateStockDisposition,
    useGetDispositionCandidates,
    useGetDispositionRules,
} from '@/api-queries/nst';

interface NSTFormProps {
    open: boolean;
    onClose: () => void;
    preselectedCandidate?: DispositionCandidate | null;
    companyDebtorId?: string;
    candidateMode?: boolean;
}

const NSTForm = ({ open, onClose, preselectedCandidate, companyDebtorId, candidateMode }: NSTFormProps) => {
    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;
    const inventories = useGetStockInventories({ limit: 100 })?.data?.data?.rows;
    const create = useCreateStockDisposition();
    const uploadPhoto = useUploadImportFile();
    const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

    const rules = useGetDispositionRules({})?.data?.data;

    const candidates = useGetDispositionCandidates({
        ...(companyDebtorId ? { companyDebtorId } : {}),
        maxDays: 90,
    })?.data?.data;

    const form = useForm<StockDispositionCreateSchema>({
        resolver: zodResolver(stockDispositionCreateSchema),
        defaultValues: {
            companyDebtorId: companyDebtorId || undefined,
            companyStockDetailId: preselectedCandidate?.companyStockDetailId || '',
            companyStockInventoryId: preselectedCandidate?.companyStockInventoryId || undefined,
            stockDispositionRuleId: preselectedCandidate?.ruleId || undefined,
            dispositionType: 'NEAR_EXPIRY',
            sourceType: candidateMode ? 'AUTOMATIC' : 'MANUAL',
            allocatedQuantity: undefined,
            reason: candidateMode ? 'Automatic near-expiry candidate confirmed' : '',
            photoUrls: [],
        },
    });

    const { handleSubmit, control, watch, setValue } = form;
    const companyStockDetailId = watch('companyStockDetailId');
    const photoUrls = watch('photoUrls') || [];

    useEffect(() => {
        if (open) {
            form.reset({
                companyDebtorId: companyDebtorId || undefined,
                companyStockDetailId: preselectedCandidate?.companyStockDetailId || '',
                companyStockInventoryId: preselectedCandidate?.companyStockInventoryId || undefined,
                stockDispositionRuleId: preselectedCandidate?.ruleId || undefined,
                dispositionType: 'NEAR_EXPIRY',
                sourceType: candidateMode ? 'AUTOMATIC' : 'MANUAL',
                allocatedQuantity: undefined,
                reason: candidateMode ? 'Automatic near-expiry candidate confirmed' : '',
                photoUrls: [],
            });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const matchedCandidate = candidates?.find((c) => c.companyStockDetailId === companyStockDetailId) || undefined;

    function onSubmit(values: StockDispositionCreateSchema) {
        const payload = cleanDataPayload(values);
        create.mutate(payload as StockDispositionCreateSchema, {
            onSuccess: (data) => {
                if (data?.success) {
                    toast.success('NST allocation created successfully');
                    form.reset();
                    onClose();
                } else {
                    toast.error(data?.message || 'NST allocation creation failed');
                }
            },
            onError: (error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    }

    const productOptions = candidates?.length
        ? candidates.map((c) => ({
              value: c.companyStockInventoryId,
              label: `${c.description || c.CompanyStockDetail?.description || 'Product'} (${c.itemCode || c.CompanyStockDetail?.itemCode || ''})${c.batchNumber ? ` - Batch ${c.batchNumber}` : ''}`,
          }))
        : (inventories || []).map((inv) => ({
              value: inv.id,
              label: `${inv.CompanyStockDetail?.description || 'Product'} (${inv.CompanyStockDetail?.itemCode || ''})${inv.batchNumber ? ` - Batch ${inv.batchNumber}` : ''}`,
          })) || [];

    const handleProductSelectField = (v?: string) => {
        fieldProductChange(v);
    };

    const fieldProductChange = (v?: string) => {
        const value = v || '';
        if (!value) return;
        form.setValue('companyStockInventoryId', value);
        const candidate = candidates?.find((c) => c.companyStockInventoryId === value);
        const inventory = (inventories || []).find((inv) => inv.id === value);
        if (candidate?.companyStockDetailId) {
            form.setValue('companyStockDetailId', candidate.companyStockDetailId);
        } else if (inventory?.companyStockDetailId) {
            form.setValue('companyStockDetailId', inventory.companyStockDetailId);
        }
        if (candidate?.ruleId) {
            form.setValue('stockDispositionRuleId', candidate.ruleId);
        }
    };

    const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploadingPhoto(true);
        uploadPhoto.mutate(
            { importType: 'STOCK_DISPOSITION', file },
            {
                onSuccess: (data) => {
                    setIsUploadingPhoto(false);
                    if (data?.success && data?.data?.url) {
                        setValue('photoUrls', [...(form.getValues('photoUrls') || []), data.data.url]);
                        toast.success('Photo uploaded');
                    } else {
                        toast.error(data?.message || 'Photo upload failed');
                    }
                },
                onError: (error) => {
                    setIsUploadingPhoto(false);
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Photo upload failed');
                },
            },
        );
        e.target.value = '';
    };

    const removePhoto = (index: number) => {
        const next = (form.getValues('photoUrls') || []).filter((_, i) => i !== index);
        setValue('photoUrls', next);
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-[820px]" onWheel={(e) => e.stopPropagation()}>
                <DialogHeader>
                    <DialogTitle className="font-semibold">Create NST Allocation</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="space-y-3 rounded-md border border-blue-500 bg-gray-100 p-3 text-xs"
                    >
                        <div className="grid grid-cols-3 items-start gap-3">
                            <FormField
                                control={control}
                                name="companyDebtorId"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">Store / Debtor</Label>
                                        <FormControl>
                                            <SelectPopover
                                                title="debtor (store)"
                                                selectedValue={field.value}
                                                options={
                                                    debtors
                                                        ? debtors.map((d) => ({
                                                              value: d?.id,
                                                              label: `${d?.name} (${d?.accountNumber})`,
                                                          }))
                                                        : []
                                                }
                                                onSelect={field.onChange}
                                                selectClass="h-7 text-xs"
                                            />
                                        </FormControl>
                                        <FormMessage className="text-[10px]" />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={control}
                                name="companyStockInventoryId"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">
                                            Product / Batch <MandatoryField parentFontSize />
                                        </Label>
                                        <FormControl>
                                            <SelectPopover
                                                title="product"
                                                selectedValue={field.value}
                                                options={productOptions}
                                                onSelect={handleProductSelectField}
                                                selectClass="h-7 text-xs"
                                            />
                                        </FormControl>
                                        <FormMessage className="text-[10px]" />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={control}
                                name="dispositionType"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">
                                            Disposition Type <MandatoryField parentFontSize />
                                        </Label>
                                        <FormControl>
                                            <Select
                                                onValueChange={field.onChange}
                                                value={field.value}
                                                disabled={candidateMode}
                                            >
                                                <SelectTrigger className="!h-7 text-xs">
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {NST_DISPOSITION_TYPES.map((t) => (
                                                        <SelectItem key={t} value={t}>
                                                            {t.replace(/_/g, ' ')}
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
                                name="sourceType"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">
                                            Source <MandatoryField parentFontSize />
                                        </Label>
                                        <FormControl>
                                            <Select
                                                onValueChange={field.onChange}
                                                value={field.value}
                                                disabled={candidateMode}
                                            >
                                                <SelectTrigger className="!h-7 text-xs">
                                                    <SelectValue placeholder="Select source" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {NST_SOURCE_TYPES.map((t) => (
                                                        <SelectItem key={t} value={t}>
                                                            {t}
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
                                name="allocatedQuantity"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">
                                            Allocated Quantity <MandatoryField parentFontSize />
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
                                name="clientDocumentId"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">Client Document ID</Label>
                                        <FormControl>
                                            <Input {...field} className="h-7 text-xs" placeholder="eg. offline-nst-0001" />
                                        </FormControl>
                                        <FormMessage className="text-[10px]" />
                                    </FormItem>
                                )}
                            />
                        </div>

                        {matchedCandidate ? (
                            <div className="rounded-md border bg-white p-2 text-xs">
                                <div className="mb-2 font-semibold text-blue-600">
                                    {candidateMode ? 'Matched near-expiry candidate' : 'Candidate info'}
                                </div>
                                <div className="grid grid-cols-4 gap-2">
                                    <div>
                                        Available:{' '}
                                        <span className="font-semibold">{matchedCandidate.availableStock ?? 'N/A'}</span>
                                    </div>
                                    <div>
                                        Batch:{' '}
                                        <span className="font-semibold">{matchedCandidate.batchNumber || 'N/A'}</span>
                                    </div>
                                    <div>
                                        Expiry:{' '}
                                        <span className="font-semibold">
                                            {matchedCandidate.expiryDate
                                                ? moment(matchedCandidate.expiryDate).format('DD MMM, YY')
                                                : 'N/A'}
                                        </span>
                                    </div>
                                    <div>
                                        Discount:{' '}
                                        <span className="font-semibold">
                                            {matchedCandidate.discountPercentage ?? 0}%
                                        </span>
                                    </div>
                                    <div>
                                        Suggested Price:{' '}
                                        <span className="font-semibold">
                                            {matchedCandidate.suggestedUnitPrice ?? 'N/A'}
                                        </span>
                                    </div>
                                    <div>
                                        Margin:{' '}
                                        <span className="font-semibold">
                                            {matchedCandidate.marginPercentage ?? 0}%
                                        </span>
                                    </div>
                                    <div>
                                        Rule:{' '}
                                        <span className="font-semibold">{matchedCandidate.ruleName || 'N/A'}</span>
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        <FormField
                            control={control}
                            name="stockDispositionRuleId"
                            render={({ field }) => (
                                <FormItem className="gap-1">
                                    <Label className="gap-1 text-xs">Disposition Rule</Label>
                                    <FormControl>
                                        <SelectPopover
                                            title="rule"
                                            selectedValue={field.value}
                                            options={
                                                rules
                                                    ? rules
                                                          .filter((r) => r.status === 'ACTIVE')
                                                          .map((r) => ({
                                                              value: r.id,
                                                              label: `${r.name} (${r.code})`,
                                                          }))
                                                    : []
                                            }
                                            onSelect={field.onChange}
                                            selectClass="h-7 text-xs"
                                        />
                                    </FormControl>
                                    <FormMessage className="text-[10px]" />
                                </FormItem>
                            )}
                        />

                        <div>
                            <Label className="text-xs">Photos</Label>
                            <div className="mt-1 space-y-2">
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="file"
                                        accept="image/*"
                                        onChange={handlePhotoUpload}
                                        className="h-7 text-xs"
                                    />
                                    {isUploadingPhoto ? (
                                        <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                                    ) : (
                                        <Upload className="h-4 w-4 text-gray-400" />
                                    )}
                                </div>
                                {photoUrls.length ? (
                                    <div className="flex flex-wrap gap-2">
                                        {photoUrls.map((url, i) => (
                                            <div key={i} className="relative">
                                                {url ? (
                                                    <img
                                                        src={url}
                                                        alt={`Disposition photo ${i + 1}`}
                                                        className="h-12 w-12 rounded-md border object-cover"
                                                    />
                                                ) : (
                                                    <div className="flex h-12 w-12 items-center justify-center rounded-md border bg-gray-50">
                                                        <ImagePlus className="h-4 w-4 text-gray-400" />
                                                    </div>
                                                )}
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-red-600 p-0 text-white hover:bg-red-700"
                                                    onClick={() => removePhoto(i)}
                                                >
                                                    <X className="h-3 w-3" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                        </div>

                        <FormField
                            control={control}
                            name="reason"
                            render={({ field }) => (
                                <FormItem className="gap-1">
                                    <Label htmlFor="reason" className="text-xs">
                                        Reason
                                    </Label>
                                    <FormControl>
                                        <Textarea
                                            {...field}
                                            className="border-input h-12 rounded-md border bg-white text-xs"
                                        />
                                    </FormControl>
                                    <FormMessage className="!-mt-2 !text-xs" />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" className="px-2 py-1 text-xs" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700">
                                {create.isPending ? 'Creating...' : 'Create Allocation'}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default NSTForm;