import { cn } from '@/lib/utils';

export interface CheckoutTotalsSummaryProps {
    currencySymbol: string;
    subtotal?: number | null;
    promotionDiscountAmount?: number | null;
    manualDiscountAmount?: number | null;
    documentDiscountAmount?: number | null;
    loyaltyDiscountAmount?: number | null;
    total?: number | null;
    className?: string;
    compact?: boolean;
    /**
     * Set to false when the caller already lists each promotion in its own detail panel
     * (for example the cash-sale payment screen). Prevents the same promotion amount from
     * being shown twice in one screen.
     */
    showPromotionDiscount?: boolean;
}

/**
 * Displays the backend-authoritative `/promotions/evaluate` checkoutTotals verbatim.
 * Callers pass values read directly from checkoutTotals (or their local fallback while a
 * fresh evaluation is in flight); this component never calculates or subtracts anything.
 */
export function CheckoutTotalsSummary({
    currencySymbol,
    subtotal,
    promotionDiscountAmount,
    manualDiscountAmount,
    documentDiscountAmount,
    loyaltyDiscountAmount,
    total,
    className,
    compact = false,
    showPromotionDiscount = true,
}: CheckoutTotalsSummaryProps) {
    const format = (value?: number | null, discount = false) => {
        if (value === undefined || value === null || !Number.isFinite(value)) return '—';
        // Discount fields are positive amounts in the API. A negative value is still shown
        // as a deduction so no caller can accidentally present it as an addition.
        const sign = discount && value !== 0 ? '-' : '';
        return `${sign}${currencySymbol} ${Math.abs(value).toFixed(2)}`;
    };

    const rows: Array<{ label: string; value?: number | null; discount?: boolean; strong?: boolean }> = [
        { label: 'Subtotal', value: subtotal },
        ...(showPromotionDiscount
            ? [{ label: 'Automatic discounts', value: promotionDiscountAmount, discount: true }]
            : []),
        { label: 'Manual line discount', value: manualDiscountAmount, discount: true },
        { label: 'Invoice discount', value: documentDiscountAmount, discount: true },
        { label: 'Loyalty discount', value: loyaltyDiscountAmount, discount: true },
        { label: 'Amount to Pay', value: total, strong: true },
    ];

    return (
        <div className={cn('space-y-1', compact ? 'text-xs' : 'text-sm', className)}>
            {rows.map((row) => (
                <div
                    key={row.label}
                    className={cn(
                        'flex items-center justify-between gap-4',
                        row.strong && 'border-t pt-1 text-base font-bold',
                    )}
                >
                    <span className={row.strong ? '' : 'text-muted-foreground'}>{row.label}</span>
                    <span className={cn('font-medium tabular-nums', row.strong && 'font-bold')}>
                        {format(row.value, row.discount)}
                    </span>
                </div>
            ))}
        </div>
    );
}

export default CheckoutTotalsSummary;
