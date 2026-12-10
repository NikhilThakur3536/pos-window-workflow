import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { useForm } from 'react-hook-form';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { toast } from 'sonner';
import SelectPopover from '@/components/select-popover';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { isApprovalRequiredError, useApprovalRequired } from '@/hooks/use-approval-required';
import { StockDetails, useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import { useCompanyStockPricingList } from '@/api-queries/company/stock-pricing';
import { scheduledPricingSchema, ScheduledPricingSchema, useSchedulePricing } from '@/api-queries/scheduled-pricing';
import { toDateTimeWithTimezoneOffset, getUserTimezone } from '@/utils/date-timezone';
import { toFixedNumber } from '@/utils/helpers';

interface SchedulePricingDialogProps {
    open: boolean;
    onClose: () => void;
    /** Preselect from a Stock Pricing row so the schedule is raised against that pricing id. */
    initialStockId?: string;
    initialPricingId?: string;
    initialPriceExclusive?: number | null;
    initialPriceInclusive?: number | null;
    /** Fraction, e.g. 0.15 for 15%. Falls back to the pricing response's taxRate. */
    taxRate?: number;
}

const SchedulePricingDialog = ({
    open,
    onClose,
    initialStockId,
    initialPricingId,
    initialPriceExclusive,
    initialPriceInclusive,
    taxRate,
}: SchedulePricingDialogProps) => {
    const LIMIT = 100;
    const [stockRows, setStockRows] = useState<StockDetails[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [offset, setOffset] = useState(0);
    const timezone = getUserTimezone();

    const stockQuery = useCompanyStockDetailsList({
        limit: LIMIT,
        offset,
        ...(searchTerm ? { search: searchTerm } : {}),
    });
    const stockCount = stockQuery?.data?.data?.count ?? 0;

    const offsetRef = useRef(offset);
    offsetRef.current = offset;

    useEffect(() => {
        const data = stockQuery?.data?.data;
        if (!data) return;
        setStockRows(offsetRef.current === 0 ? data.rows : (prev) => [...prev, ...data.rows]);
    }, [stockQuery?.data]);

    const schedulePricing = useSchedulePricing();
    const approval = useApprovalRequired();
    const pendingValuesRef = useRef<ScheduledPricingSchema | null>(null);

    const [selectedStockId, setSelectedStockId] = useState<string>('');
    const pricingQuery = useCompanyStockPricingList(selectedStockId);

    const form = useForm<ScheduledPricingSchema>({
        resolver: zodResolver(scheduledPricingSchema),
        defaultValues: {
            pricingId: '',
            priceExclusive: 0,
            priceInclusive: 0,
            effectiveAt: '',
        },
    });

    const { handleSubmit, control, reset, setValue } = form;

    useEffect(() => {
        if (!open) return;
        const stockId = initialStockId || '';
        setSelectedStockId(stockId);
        setSearchTerm('');
        setOffset(0);
        setStockRows([]);
        pendingValuesRef.current = null;
        approval.closeApproval();
        reset({
            pricingId: initialPricingId || '',
            priceExclusive: initialPriceExclusive ?? 0,
            priceInclusive: initialPriceInclusive ?? 0,
            effectiveAt: '',
        });
        if (!initialStockId) stockQuery.refetch();
    }, [open, initialStockId, initialPricingId, initialPriceExclusive, initialPriceInclusive, reset]);

    const handleStockSearch = useCallback((term: string) => {
        setSearchTerm(term);
        setOffset(0);
    }, []);

    const pricingTypes = pricingQuery?.data?.rows || [];

    const pricingOptions = pricingTypes
        .flatMap((pt) => pt.pricingTypes || [])
        .filter((t) => t && t.id)
        .map((t) => ({
            label: `${t.type?.name || 'Pricing'} (excl ${t.priceExclusive ?? ''})`,
            value: t.id,
        }));

    const backendTaxRatePercent = pricingQuery?.data?.taxRate?.percent;
    const resolvedTaxRate = taxRate ?? (backendTaxRatePercent != null ? backendTaxRatePercent / 100 : 0);

    const setExclusiveAndRecalculate = (value: number) => {
        setValue('priceExclusive', value, { shouldValidate: true });
        setValue('priceInclusive', toFixedNumber(value * (1 + resolvedTaxRate)), { shouldValidate: true });
    };

    const setInclusiveAndRecalculate = (value: number) => {
        setValue('priceInclusive', value, { shouldValidate: true });
        setValue('priceExclusive', resolvedTaxRate === -1 ? 0 : toFixedNumber(value / (1 + resolvedTaxRate)), {
            shouldValidate: true,
        });
    };

    const submitSchedule = async (values: ScheduledPricingSchema, approvalToken?: string) => {
        const effectiveAt = toDateTimeWithTimezoneOffset(values.effectiveAt, timezone);
        if (!effectiveAt) {
            toast.error('Enter a valid effective date and time');
            return;
        }

        try {
            const res = await schedulePricing.mutateAsync({ ...values, effectiveAt, approvalToken });
            if (!res?.success) {
                toast.error(res?.message || 'Failed to schedule price');
                return;
            }

            toast.success('Price scheduled successfully');
            pendingValuesRef.current = null;
            approval.closeApproval();
            reset();
            onClose();
        } catch (error: any) {
            const info = isApprovalRequiredError(error);
            if (info) {
                pendingValuesRef.current = values;
                approval.setApproval({ ...info, actionLabel: 'Schedule Price' });
                return;
            }
            toast.error(
                error?.response?.status === 403
                    ? 'Access denied: you cannot schedule prices.'
                    : error?.response?.data?.message || error?.response?.data?.error || 'Failed to schedule price',
            );
        }
    };

    const onSubmit = (values: ScheduledPricingSchema) => {
        void submitSchedule(values);
    };

    const handleApproved = (token: string) => {
        const pending = pendingValuesRef.current;
        approval.closeApproval();
        if (!pending) return;
        void submitSchedule(pending, token);
    };

    function onOpenChange(next: boolean) {
        if (!next) {
            pendingValuesRef.current = null;
            approval.closeApproval();
        }
        reset();
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>Schedule Price Change</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                        <div className="space-y-4">
                            {!initialStockId && (
                                <div className="space-y-2">
                                    <Label className="text-sm font-medium">
                                        Stock Item <MandatoryField />
                                    </Label>
                                    {stockRows.length > 0 && (
                                        <SelectPopover
                                            options={stockRows.map((data: StockDetails) => ({
                                                label: `${data.description} (${data.itemCode})`,
                                                value: data.id,
                                            }))}
                                            title="Stock Item"
                                            selectedValue={selectedStockId}
                                            onSelect={(value) => {
                                                setSelectedStockId(value || '');
                                                setValue('pricingId', '');
                                            }}
                                            mandatoryField
                                            onSearch={handleStockSearch}
                                            isSearching={stockQuery?.isFetching}
                                            hasMore={stockRows.length < stockCount}
                                            onLoadMore={() => setOffset((prev) => prev + LIMIT)}
                                        />
                                    )}
                                </div>
                            )}

                            <FormField
                                control={control}
                                name="pricingId"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            Pricing <MandatoryField />
                                        </Label>
                                        <FormControl>
                                            {initialPricingId ? (
                                                <div className="text-muted-foreground flex h-9 items-center rounded border bg-gray-50 px-3 text-xs">
                                                    Selected pricing row
                                                </div>
                                            ) : !selectedStockId ? (
                                                <p className="text-muted-foreground text-xs">
                                                    Select a stock item first to choose its pricing.
                                                </p>
                                            ) : (
                                                <SelectPopover
                                                    options={pricingOptions}
                                                    title="Pricing"
                                                    selectedValue={field.value}
                                                    onSelect={field.onChange}
                                                    mandatoryField
                                                />
                                            )}
                                        </FormControl>
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />

                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={control}
                                    name="priceExclusive"
                                    render={({ field }) => (
                                        <FormItem className="space-y-2">
                                            <Label className="text-sm font-medium">
                                                Future Price (Excl.) <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    {...field}
                                                    value={field.value || ''}
                                                    onChange={(e) =>
                                                        setExclusiveAndRecalculate(e.target.valueAsNumber || 0)
                                                    }
                                                />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={control}
                                    name="priceInclusive"
                                    render={({ field }) => (
                                        <FormItem className="space-y-2">
                                            <Label className="text-sm font-medium">
                                                Future Price (Incl.) <MandatoryField />
                                            </Label>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    step="0.01"
                                                    {...field}
                                                    value={field.value || ''}
                                                    onChange={(e) =>
                                                        setInclusiveAndRecalculate(e.target.valueAsNumber || 0)
                                                    }
                                                />
                                            </FormControl>
                                            <FormMessage className="!text-xs" />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <FormField
                                control={control}
                                name="effectiveAt"
                                render={({ field }) => (
                                    <FormItem className="space-y-2">
                                        <Label className="text-sm font-medium">
                                            Effective Date &amp; Time <MandatoryField />
                                        </Label>
                                        <FormControl>
                                            <Input type="datetime-local" {...field} />
                                        </FormControl>
                                        <p className="text-muted-foreground text-xs">
                                            Interpreted in {timezone} and submitted with its timezone offset.
                                        </p>
                                        <FormMessage className="!text-xs" />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={schedulePricing.isPending}
                            >
                                {schedulePricing.isPending ? 'Scheduling...' : 'Schedule Price'}
                            </Button>
                        </div>
                    </form>
                </Form>

                <ApprovalDialog
                    open={approval.openApproval}
                    onClose={approval.closeApproval}
                    approvalRequestId={approval.approval?.approvalRequestId}
                    approvals={approval.approval?.approvals}
                    allowedMethods={approval.approval?.allowedMethods}
                    actionLabel={approval.approval?.actionLabel || 'Schedule Price'}
                    approverGroupName={approval.approval?.approverGroupName}
                    scopeLabel={approval.approval?.scopeLabel}
                    onApproved={handleApproved}
                />
            </DialogContent>
        </Dialog>
    );
};

export default SchedulePricingDialog;
