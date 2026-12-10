import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { apiUrls, axiosInstance } from '..';
import { getApiKey } from '@/utils/helpers';
import { StockDetails } from '@/api-queries/company/stock-details';

// --------------------------------------- SCHEDULED PRICING ---------------------------------------

export type ScheduledPricingFilterProps = {
    limit?: number;
    offset?: number;
    search?: string;
    scheduleStatus?: string;
    /** Narrows the schedule list to one stock item (QA/screen contract). */
    companyStockDetailId?: string;
};

/**
 * The backend has used ACTIVE/EXPIRED and APPLIED/FAILED in different releases.
 * Read both so a returned status is displayed verbatim instead of being inferred
 * from `isFuturePrice`.
 */
export const SCHEDULE_STATUSES = ['SCHEDULED', 'APPLIED', 'ACTIVE', 'CANCELLED', 'FAILED', 'EXPIRED'] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export const isPendingScheduleStatus = (status?: string | null): boolean => status === 'SCHEDULED';

/** Only a refreshed backend APPLIED status means activation has completed. */
export const isAppliedScheduleStatus = (status?: string | null): boolean => status === 'APPLIED';

export const getScheduleDisplayStatus = (status?: string | null): string => status || 'N/A';

export interface ScheduledPricingDetails {
    id: string;
    pricingId: string;
    companyId: string;
    domainId: string;
    companyDebtorId?: string | null;
    companyWarehouseId?: string | null;
    /** Legacy/current-price field names. */
    priceExclusive: number;
    priceInclusive: number;
    effectiveAt: string;
    /** Separate scheduled-price fields returned by the corrected backend. */
    scheduledPriceExclusive?: number | null;
    scheduledPriceInclusive?: number | null;
    scheduledEffectiveAt?: string | null;
    scheduleStatus: ScheduleStatus | (string & {});
    createdAt: string;
    updatedAt: string;
    canceledAt?: string | null;
    cancellationReason?: string | null;
    CompanyStockDetail?: StockDetails;
    CompanyStockPricing?: {
        CompanyStockPricingType?: {
            id: string;
            name: string;
        };
        pumpPrice?: number;
    };
}

export interface GetScheduledPricingResponse {
    success: boolean;
    message: string;
    data: {
        count: number;
        rows: ScheduledPricingDetails[];
    };
}

export async function getScheduledPricings(props: ScheduledPricingFilterProps): Promise<GetScheduledPricingResponse> {
    return (
        await axiosInstance({
            url: apiUrls.companyStockPricing.scheduled.url,
            method: apiUrls.companyStockPricing.scheduled.method,
            data: props,
        })
    ).data;
}

export const useGetScheduledPricings = (props: ScheduledPricingFilterProps) => {
    const scopedToStock = Object.prototype.hasOwnProperty.call(props, 'companyStockDetailId');
    return useQuery({
        queryKey: [getApiKey(apiUrls.companyStockPricing), props],
        queryFn: async () => await getScheduledPricings(props),
        enabled: !scopedToStock || !!props.companyStockDetailId,
    });
};

// Schedule
export const scheduledPricingSchema = z.object({
    pricingId: z.string().min(1, 'Pricing is required'),
    priceExclusive: z.number().min(0, 'Price must be at least 0'),
    priceInclusive: z.number().min(0, 'Price must be at least 0'),
    effectiveAt: z.string().min(1, 'Effective date is required'),
});

export type ScheduledPricingSchema = z.infer<typeof scheduledPricingSchema>;

export type MutateScheduledPricingResponse = {
    success: boolean;
    message?: string;
    data?: Partial<ScheduledPricingDetails> & {
        scheduleStatus?: string;
        scheduledPriceExclusive?: number | null;
        scheduledPriceInclusive?: number | null;
        scheduledEffectiveAt?: string | null;
    };
};

type WithApprovalToken<T> = T & { approvalToken?: string };

/** Keeps the supervisor token out of the JSON body, matching the pricing create/update APIs. */
function withApprovalConfig(approvalToken?: string) {
    return approvalToken ? { headers: { 'X-Approval-Token': approvalToken } } : undefined;
}

export async function schedulePricing(
    data: WithApprovalToken<ScheduledPricingSchema>,
): Promise<MutateScheduledPricingResponse> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.companyStockPricing.schedule.url,
            method: apiUrls.companyStockPricing.schedule.method,
            data: payload,
            ...withApprovalConfig(approvalToken),
        })
    ).data;
}

export const useSchedulePricing = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: schedulePricing,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyStockPricing)] });
        },
    });
};

// Cancel
export async function cancelScheduledPricing(
    data: WithApprovalToken<{ pricingId: string; reason?: string }>,
): Promise<MutateScheduledPricingResponse> {
    const { approvalToken, ...payload } = data;
    return (
        await axiosInstance({
            url: apiUrls.companyStockPricing.cancelSchedule.url,
            method: apiUrls.companyStockPricing.cancelSchedule.method,
            data: payload,
            ...withApprovalConfig(approvalToken),
        })
    ).data;
}

export const useCancelScheduledPricing = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: cancelScheduledPricing,
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.companyStockPricing)] });
        },
    });
};
