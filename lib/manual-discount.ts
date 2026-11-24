export type ManualDiscountType = 'AMOUNT' | 'PERCENT';

export interface ManualDiscountValue {
    mode: ManualDiscountType;
    amount: number;
    percentage: number;
}

export interface ManualDiscountSource {
    discount?: number;
    manualDiscountAmount?: number;
    discountPercentage?: number;
    manualDiscountType?: ManualDiscountType;
}

export interface DiscountLine extends ManualDiscountSource {
    lineTotal?: number;
}

export const roundDiscount = (value: number) => Math.round((Number.isFinite(value) ? value : 0) * 100) / 100;

export const clampDiscount = (value: number, min: number, max: number) =>
    Math.min(Math.max(Number.isFinite(value) ? value : 0, min), max);

export function getManualDiscountValue(item: ManualDiscountSource): ManualDiscountValue {
    const mode = item.manualDiscountType ?? 'AMOUNT';

    if (mode === 'PERCENT') {
        return {
            mode,
            amount: 0,
            percentage: roundDiscount(clampDiscount(item.discountPercentage ?? 0, 0, 100)),
        };
    }

    return {
        mode: 'AMOUNT',
        amount: roundDiscount(Math.max(0, item.manualDiscountAmount ?? 0)),
        percentage: 0,
    };
}

export function getManualDiscountAmount(item: ManualDiscountSource, grossAmount: number) {
    const value = getManualDiscountValue(item);
    const gross = Math.max(0, Number.isFinite(grossAmount) ? grossAmount : 0);

    return value.mode === 'PERCENT'
        ? roundDiscount((gross * clampDiscount(value.percentage, 0, 100)) / 100)
        : roundDiscount(clampDiscount(value.amount, 0, gross));
}

// `grossAmount` is the line's own total (unit price x quantity). When supplied, an amount
// discount is clamped to it so neither the evaluate nor the create payload can charge more
// discount than the line is worth and drive the payable line total negative.
export function toManualDiscountPayload(item: ManualDiscountSource, grossAmount?: number) {
    const value = getManualDiscountValue(item);
    const hasGross = grossAmount !== undefined;
    const gross = hasGross ? Math.max(0, Number.isFinite(grossAmount) ? (grossAmount as number) : 0) : 0;

    return {
        manualDiscountAmount:
            value.mode === 'AMOUNT'
                ? roundDiscount(hasGross ? clampDiscount(value.amount, 0, gross) : Math.max(0, value.amount))
                : 0,
        discountPercentage: value.mode === 'PERCENT' ? roundDiscount(clampDiscount(value.percentage, 0, 100)) : 0,
    };
}

export function hasManualDiscount(item: ManualDiscountSource) {
    const value = getManualDiscountValue(item);
    return value.mode === 'PERCENT' ? value.percentage > 0 : value.amount > 0;
}

// The legacy `discount` field may still carry an automatic/quantity-wise discount. Keep
// that value separate from the manual discount so the backend does not receive a combined
// amount in the manual fields (which would subtract the manual part twice).
export function getAutomaticDiscountAmount(item: ManualDiscountSource, grossAmount: number) {
    const totalDiscount = Math.max(0, Number(item.discount) || 0);
    if (!hasManualDiscount(item)) return roundDiscount(totalDiscount);
    return roundDiscount(Math.max(0, totalDiscount - getManualDiscountAmount(item, grossAmount)));
}

export function withManualDiscount<T extends ManualDiscountSource>(
    item: T,
    value: ManualDiscountValue,
    grossAmount: number,
): T {
    const gross = Math.max(0, Number.isFinite(grossAmount) ? grossAmount : 0);
    const mode = value.mode;
    const amount = mode === 'AMOUNT' ? roundDiscount(clampDiscount(value.amount, 0, gross)) : 0;
    const percentage = mode === 'PERCENT' ? roundDiscount(clampDiscount(value.percentage, 0, 100)) : 0;
    const effectiveAmount = mode === 'PERCENT' ? roundDiscount((gross * percentage) / 100) : amount;

    // Keep the automatic (quantity-wise) discount already on the line: editing the manual
    // discount or toggling its mode must never clear it. The legacy `discount` field carries
    // the combined line total, so the new total is the automatic part plus the manual part.
    const automaticAmount = getAutomaticDiscountAmount(item, gross);
    const totalDiscount = roundDiscount(Math.min(gross, automaticAmount + effectiveAmount));

    return {
        ...item,
        manualDiscountType: mode,
        manualDiscountAmount: amount,
        discountPercentage: percentage,
        discount: totalDiscount,
        lineTotal: roundDiscount(gross - totalDiscount),
    };
}

// Normalises a cart line after its quantity or price changed. The stored manual amount can
// become larger than the new line total, so it is clamped and every dependent value is
// rebuilt from the clamped figure. The automatic/legacy discount is kept, but the combined
// discount can never exceed the line total.
export function withClampedLineDiscount<T extends DiscountLine>(item: T, grossAmount: number): T {
    const gross = Math.max(0, Number.isFinite(grossAmount) ? grossAmount : 0);
    const manualPayload = toManualDiscountPayload(item, gross);
    const normalized = { ...item, ...manualPayload };
    const manualAmount = getManualDiscountAmount(normalized, gross);
    const automaticAmount = getAutomaticDiscountAmount(normalized, gross);
    const totalDiscount = roundDiscount(Math.min(gross, automaticAmount + manualAmount));

    return {
        ...normalized,
        discount: totalDiscount,
        lineTotal: roundDiscount(gross - totalDiscount),
    };
}
