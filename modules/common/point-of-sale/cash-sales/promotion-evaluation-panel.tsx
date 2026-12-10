import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import {
    EvaluatePromotionData,
    PromotionSelection,
    getEvaluationTotalDiscount,
    isValidPromotionRuleKey,
} from '@/api-queries/promotions';

interface PromotionEvaluationPanelProps {
    evaluation: EvaluatePromotionData | null;
    selection: PromotionSelection;
    onSelectionChange: (selection: PromotionSelection) => void;
    onRefresh?: () => void;
    currencySymbol?: string;
    disabled?: boolean;
}

/**
 * Backend-driven Promotions panel. Every offer, applied rule and rejection reason comes
 * straight from `/promotions/evaluate`; the FE never decides which promotion applies.
 * Picking or removing an offer switches the selection to MANUAL and re-evaluates through
 * the parent callback.
 */
export default function PromotionEvaluationPanel({
    evaluation,
    selection,
    onSelectionChange,
    onRefresh,
    currencySymbol = 'R',
    disabled = false,
}: PromotionEvaluationPanelProps) {
    const selected = useMemo(() => new Set(selection.selectedRuleKeys ?? []), [selection.selectedRuleKeys]);
    const excluded = useMemo(() => new Set(selection.excludedRuleKeys ?? []), [selection.excludedRuleKeys]);

    // Only engine-supplied keys can be selected; a derived key would be rejected by evaluate.
    const candidates = (evaluation?.candidates ?? []).filter((candidate) => isValidPromotionRuleKey(candidate.ruleKey));
    const applications = evaluation?.applications ?? [];
    const ineligible = evaluation?.ineligible ?? [];
    const appliedRuleKeys = evaluation?.appliedRuleKeys ?? [];
    const freeOffers = evaluation?.freeItemOffers ?? [];

    const toggle = (key: string, kind: 'selected' | 'excluded') => {
        const nextSelected = new Set(selected);
        const nextExcluded = new Set(excluded);
        if (kind === 'selected') {
            if (!nextSelected.has(key)) {
                nextExcluded.delete(key);
                nextSelected.clear();
                nextSelected.add(key);
            } else {
                nextSelected.clear();
            }
        } else if (nextExcluded.has(key)) nextExcluded.delete(key);
        else {
            nextExcluded.add(key);
            nextSelected.delete(key);
        }
        onSelectionChange({
            mode: 'MANUAL',
            // The backend accepts a single selected rule key.
            selectedRuleKeys: [...nextSelected].slice(0, 1),
            excludedRuleKeys: [...nextExcluded],
        });
        onRefresh?.();
    };

    const resetToAuto = () => {
        onSelectionChange({ mode: 'AUTO', selectedRuleKeys: [], excludedRuleKeys: [] });
        onRefresh?.();
    };

    if (!evaluation) return null;

    return (
        <div className="space-y-3 rounded-md border p-3 text-xs">
            <div className="flex items-center justify-between">
                <span className="font-semibold">Promotions</span>
                <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">
                        Discount {currencySymbol} {getEvaluationTotalDiscount(evaluation).toFixed(2)}
                    </span>
                    <Button
                        type="button"
                        variant={selection.mode === 'AUTO' ? 'secondary' : 'outline'}
                        size="sm"
                        disabled={disabled}
                        onClick={resetToAuto}
                    >
                        Best offers (AUTO)
                    </Button>
                </div>
            </div>

            {applications.length > 0 || appliedRuleKeys.length > 0 || freeOffers.length > 0 ? (
                <div>
                    <div className="mb-1 font-medium text-green-700">Available / applied</div>
                    <ul className="space-y-1">
                        {applications.map((application, index) => (
                            <li key={`app-${index}`} className="pl-2">
                                {application.promotionName ||
                                    application.ruleType ||
                                    application.promotionId ||
                                    'Applied offer'}
                                {application.totalDiscount != null
                                    ? ` — -${currencySymbol} ${application.totalDiscount.toFixed(2)}`
                                    : ''}
                            </li>
                        ))}
                        {freeOffers.map((offer) => (
                            <li key={`free-${offer.promotionId}`} className="pl-2">
                                {offer.promotionName}: {offer.freeQuantityAvailable} free item(s)
                            </li>
                        ))}
                        {appliedRuleKeys.map((key) => (
                            <li key={`key-${key}`} className="text-muted-foreground pl-2 text-[10px]">
                                {key}
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}

            {candidates.length > 0 ? (
                <div>
                    <div className="mb-1 font-medium">Offers</div>
                    <div className="space-y-1">
                        {candidates.map((candidate) => {
                            const key = candidate.ruleKey as string;
                            return (
                                <div key={key} className="flex items-center justify-between gap-2">
                                    <span className="flex-1">
                                        {candidate.promotionName ||
                                            candidate.description ||
                                            candidate.promotionTypeCode ||
                                            key}
                                    </span>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={selected.has(key) ? 'default' : 'outline'}
                                        disabled={disabled}
                                        onClick={() => toggle(key, 'selected')}
                                    >
                                        {selected.has(key) ? 'Applied' : 'Apply'}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={excluded.has(key) ? 'destructive' : 'ghost'}
                                        disabled={disabled}
                                        onClick={() => toggle(key, 'excluded')}
                                    >
                                        {excluded.has(key) ? 'Excluded' : 'Exclude'}
                                    </Button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : null}

            {ineligible.length > 0 ? (
                <div>
                    <div className="mb-1 font-medium text-amber-700">Why an offer did not apply</div>
                    <ul className="space-y-1 text-amber-700">
                        {ineligible.map((item, index) => (
                            <li key={`ineligible-${index}`} className="pl-2">
                                {item.promotionName || item.promotionId || 'Offer'} —{' '}
                                {item.reasonCode || item.reason || 'Not eligible'}
                                {item.reason && item.reasonCode ? ` (${item.reason})` : ''}
                            </li>
                        ))}
                    </ul>
                </div>
            ) : null}
        </div>
    );
}
