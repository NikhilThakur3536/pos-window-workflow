import { useRef } from 'react';
import { Loader2 } from 'lucide-react';
import moment from 'moment';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { isApprovalRequiredError, useApprovalRequired } from '@/hooks/use-approval-required';
import {
    useCancelScheduledPricing,
    useGetScheduledPricings,
    ScheduledPricingDetails,
    getScheduleDisplayStatus,
    isAppliedScheduleStatus,
    isPendingScheduleStatus,
} from '@/api-queries/scheduled-pricing';
import { CompanyStockPricing, CompanyStockPricingType } from '@/api-queries/company/stock-pricing';

type CancelPayload = { pricingId: string; reason?: string };

interface StockPricingSchedulesProps {
    stockId: string;
    /** Saved current-price rows; used only to show the unchanged current price. */
    pricingRows?: CompanyStockPricing['pricingTypes'];
    onRefreshPricing?: () => void;
}

const scheduledAmount = (schedule: ScheduledPricingDetails, kind: 'exclusive' | 'inclusive'): string => {
    const value =
        kind === 'exclusive'
            ? (schedule.scheduledPriceExclusive ?? schedule.priceExclusive)
            : (schedule.scheduledPriceInclusive ?? schedule.priceInclusive);
    return value == null ? '—' : Number(value).toFixed(2);
};

const effectiveAt = (schedule: ScheduledPricingDetails): string => {
    const value = schedule.scheduledEffectiveAt ?? schedule.effectiveAt;
    return value ? moment(value).format('DD MMM YYYY HH:mm') : '—';
};

const statusVariant = (status?: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    if (status === 'SCHEDULED') return 'default';
    if (isAppliedScheduleStatus(status)) return 'outline';
    if (status === 'CANCELLED' || status === 'FAILED') return 'destructive';
    return 'secondary';
};

export default function StockPricingSchedules({ stockId, pricingRows, onRefreshPricing }: StockPricingSchedulesProps) {
    const query = useGetScheduledPricings({
        companyStockDetailId: stockId,
        limit: 50,
        offset: 0,
    });
    const cancelMutation = useCancelScheduledPricing();
    const approval = useApprovalRequired();
    const pendingCancelRef = useRef<CancelPayload | null>(null);

    const schedules = query.data?.data?.rows ?? [];

    const performCancel = async (payload: CancelPayload, approvalToken?: string) => {
        try {
            const res = await cancelMutation.mutateAsync({ ...payload, approvalToken });
            if (!res?.success) {
                toast.error(res?.message || 'Failed to cancel scheduled price');
                return;
            }
            toast.success('Scheduled price cancelled');
            pendingCancelRef.current = null;
            approval.closeApproval();
            onRefreshPricing?.();
        } catch (error: any) {
            const info = isApprovalRequiredError(error);
            if (info) {
                pendingCancelRef.current = payload;
                approval.setApproval({ ...info, actionLabel: 'Cancel Scheduled Price' });
                return;
            }
            toast.error(
                error?.response?.status === 403
                    ? 'Access denied: you cannot cancel scheduled prices.'
                    : error?.response?.data?.message ||
                          error?.response?.data?.error ||
                          'Failed to cancel scheduled price',
            );
        }
    };

    const handleCancel = (schedule: ScheduledPricingDetails) => {
        void performCancel({ pricingId: schedule.pricingId, reason: 'QA schedule cancellation' });
    };

    const handleApproved = (token: string) => {
        const pending = pendingCancelRef.current;
        approval.closeApproval();
        if (!pending) return;
        void performCancel(pending, token);
    };

    const currentPrice = (pricingId: string, kind: 'priceExclusive' | 'priceInclusive'): string => {
        const row: CompanyStockPricingType | undefined = pricingRows?.find((item) => item.id === pricingId);
        const value = row?.[kind];
        return value == null ? '—' : Number(value).toFixed(2);
    };

    const pricingTypeLabel = (schedule: ScheduledPricingDetails): string =>
        schedule.CompanyStockPricing?.CompanyStockPricingType?.name ||
        pricingRows?.find((item) => item.id === schedule.pricingId)?.type?.name ||
        'Pricing';

    return (
        <div className="bg-muted rounded border p-4 text-xs">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <div className="text-sm font-semibold">Scheduled Prices</div>
                    <p className="text-muted-foreground mt-0.5">
                        Current prices stay unchanged until a schedule activates. Future Cost alone never creates a
                        schedule.
                    </p>
                </div>
                {query.isFetching && <Loader2 className="text-muted-foreground h-4 w-4 animate-spin" />}
            </div>

            {query.isError ? (
                <p role="alert" className="text-red-700">
                    Could not load scheduled prices. Please try again.
                </p>
            ) : schedules.length === 0 ? (
                <p className="text-muted-foreground">No scheduled prices for this stock item.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full border text-xs">
                        <thead>
                            <tr className="bg-gray-100">
                                <th className="border p-2 text-left">Pricing Type</th>
                                <th className="border p-2 text-right">Current Excl.</th>
                                <th className="border p-2 text-right">Current Incl.</th>
                                <th className="border p-2 text-right">Scheduled Excl.</th>
                                <th className="border p-2 text-right">Scheduled Incl.</th>
                                <th className="border p-2 text-left">Effective</th>
                                <th className="border p-2 text-left">Status</th>
                                <th className="border p-2 text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {schedules.map((schedule) => {
                                const status = getScheduleDisplayStatus(schedule.scheduleStatus);
                                const pending = isPendingScheduleStatus(schedule.scheduleStatus);
                                return (
                                    <tr key={schedule.id} className="even:bg-gray-50">
                                        <td className="border p-2 font-medium">{pricingTypeLabel(schedule)}</td>
                                        <td className="border p-2 text-right">
                                            {currentPrice(schedule.pricingId, 'priceExclusive')}
                                        </td>
                                        <td className="border p-2 text-right">
                                            {currentPrice(schedule.pricingId, 'priceInclusive')}
                                        </td>
                                        <td className="border p-2 text-right">
                                            {scheduledAmount(schedule, 'exclusive')}
                                        </td>
                                        <td className="border p-2 text-right">
                                            {scheduledAmount(schedule, 'inclusive')}
                                        </td>
                                        <td className="border p-2">{effectiveAt(schedule)}</td>
                                        <td className="border p-2">
                                            <Badge variant={statusVariant(status)} className="text-xs">
                                                {status}
                                            </Badge>
                                            {isAppliedScheduleStatus(status) && (
                                                <span className="ml-2 text-green-700">Activation complete</span>
                                            )}
                                        </td>
                                        <td className="border p-2 text-center">
                                            {pending ? (
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={cancelMutation.isPending}
                                                    onClick={() => handleCancel(schedule)}
                                                >
                                                    Cancel
                                                </Button>
                                            ) : (
                                                <span className="text-muted-foreground">—</span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <ApprovalDialog
                open={approval.openApproval}
                onClose={approval.closeApproval}
                approvalRequestId={approval.approval?.approvalRequestId}
                approvals={approval.approval?.approvals}
                allowedMethods={approval.approval?.allowedMethods}
                actionLabel={approval.approval?.actionLabel || 'Cancel Scheduled Price'}
                approverGroupName={approval.approval?.approverGroupName}
                scopeLabel={approval.approval?.scopeLabel}
                onApproved={handleApproved}
            />
        </div>
    );
}
