import { useEffect } from 'react';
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
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { cleanDataPayload } from '@/utils/helpers';
import { useDebtorList } from '@/api-queries/debtor';
import SelectPopover from '@/components/select-popover';
import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import {
    NST_DISPOSITION_TYPES,
    NST_SOURCE_TYPES,
    DispositionCandidate,
    StockDispositionCreateSchema,
    stockDispositionCreateSchema,
    useCreateStockDisposition,
    useGetDispositionCandidates,
} from '@/api-queries/nst';

interface NSTFormProps {
    open: boolean;
    onClose: () => void;
    preselectedCandidate?: DispositionCandidate | null;
    companyDebtorId?: string;
}

const NSTForm = ({ open, onClose, preselectedCandidate, companyDebtorId }: NSTFormProps) => {
    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows;
    const stockDetails = useCompanyStockDetailsList({})?.data?.data?.rows;
    const create = useCreateStockDisposition();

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
            dispositionType: 'NEAR_EXPIRY',
            sourceType: 'MANUAL',
            allocatedQuantity: undefined,
            reason: '',
            photoUrls: [],
        },
    });

    const { handleSubmit, control, watch, setValue } = form;
    const companyStockDetailId = watch('companyStockDetailId');

    useEffect(() => {
        if (open) form.reset();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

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
              value: c.companyStockDetailId,
              label: `${c.description || c.CompanyStockDetail?.description || 'Product'} (${c.itemCode || c.CompanyStockDetail?.itemCode || ''})`,
          }))
        : stockDetails?.map((s) => ({
              value: s.id,
              label: `${s.description} (${s.itemCode})`,
          })) || [];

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
                                name="companyStockDetailId"
                                render={({ field }) => (
                                    <FormItem className="gap-1">
                                        <Label className="gap-1 text-xs">
                                            Product <MandatoryField parentFontSize />
                                        </Label>
                                        <FormControl>
                                            <SelectPopover
                                                title="product"
                                                selectedValue={field.value}
                                                options={productOptions}
                                                onSelect={(v) => {
                                                    field.onChange(v);
                                                    const candidate = candidates?.find(
                                                        (c) => c.companyStockDetailId === v,
                                                    );
                                                    if (candidate?.companyStockInventoryId) {
                                                        setValue('companyStockInventoryId', candidate.companyStockInventoryId);
                                                    }
                                                }}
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
                                            <Select onValueChange={field.onChange} value={field.value}>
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
                                            <Select onValueChange={field.onChange} value={field.value}>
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

                        {companyStockDetailId && candidates?.length ? (
                            <div className="rounded-md border bg-white p-2 text-xs">
                                {(() => {
                                    const c = candidates?.find((x) => x.companyStockDetailId === companyStockDetailId);
                                    if (!c) return null;
                                    return (
                                        <div className="grid grid-cols-4 gap-2">
                                            <div>
                                                Available:{' '}
                                                <span className="font-semibold">{c.availableStock ?? 'N/A'}</span>
                                            </div>
                                            <div>
                                                Expiry:{' '}
                                                <span className="font-semibold">
                                                    {c.expiryDate ? moment(c.expiryDate).format('DD MMM, YY') : 'N/A'}
                                                </span>
                                            </div>
                                            <div>
                                                Suggested Price:{' '}
                                                <span className="font-semibold">{c.suggestedUnitPrice ?? 'N/A'}</span>
                                            </div>
                                            <div>
                                                Discount:{' '}
                                                <span className="font-semibold">{c.discountPercentage ?? 0}%</span>
                                            </div>
                                        </div>
                                    );
                                })()}
                            </div>
                        ) : null}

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
