import type { CartItemPricingType } from '@/api-queries/point-of-sale';
import type { StockDetails } from '@/api-queries/company/stock-details';

/**
 * Tax percentage to show for a selected price.
 *
 * Prices are stored to two decimals, so working the rate back from them drifts (7.75
 * inclusive / 6.74 exclusive gives 14.99% on a 15% item). The configured rate is used when
 * the API sends it; otherwise the worked-out rate is snapped to the nearest half percent
 * when the difference is no more than price rounding can explain.
 */
export function getTaxRatePercent(
    pricing?: Partial<CartItemPricingType> | null,
    product?: Pick<StockDetails, 'companyTaxRate'> | null,
): number {
    const configured = pricing?.taxRatePercent ?? product?.companyTaxRate?.taxRatePercent;
    if (configured !== null && configured !== undefined && Number.isFinite(Number(configured))) {
        return Number(configured);
    }

    const inclusive = Number(pricing?.priceInclusive);
    const exclusive = Number(pricing?.priceExclusive);
    if (!(exclusive > 0) || !Number.isFinite(inclusive)) return 0;

    const calculated = ((inclusive - exclusive) / exclusive) * 100;
    const nearestHalf = Math.round(calculated * 2) / 2;
    // Each price can be off by half a cent.
    const roundingError = ((0.005 + 0.005 * (inclusive / exclusive)) / exclusive) * 100;
    return Math.abs(calculated - nearestHalf) <= Math.min(roundingError, 0.25) ? nearestHalf : calculated;
}
