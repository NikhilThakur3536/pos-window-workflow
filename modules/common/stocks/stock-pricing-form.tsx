import { useCompanyStockPricingLevelList } from '@/api-queries/company/stock-level';
import {
    CompanyStockPricing,
    useCompanyStockPricingList,
    useCreateCompanyStockPricing,
    useUpdateCompanyStockPricing,
} from '@/api-queries/company/stock-pricing';
import AcceptHintActions from '@/components/custom-components/accept-hints-actions';
import moment from 'moment-timezone';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import PricingTypeCombobox from '../company/pricing/pricing-type-combobox';
import { createStockPricingSchema, CreateStockPricingSchema } from '@/schema/company/stock-details';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { Badge } from '@/components/ui/badge';
import { Save, Loader2 } from 'lucide-react';
import { Fragment, HTMLInputTypeAttribute, ReactNode, useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { useCompanyStockPricingTypeList, CompanyStockPricingType } from '@/api-queries/company/stock-pricing-type';
import {
    calculateGpPercent,
    calculateMarkupPercent,
    calculatePriceFromGp,
    calculatePriceFromMarkup,
    toFixedNumber,
} from '@/utils/helpers';
import { useAuthUser } from '@/stores/auth-user.store';
import { useCompanyStockDetailById } from '@/api-queries/company/stock-details';
import { useGetSPVariantGroups } from '@/api-queries/variant-groups/sell-price';
import { PageLoader } from '@/components/custom-components/PageLoader';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { isApprovalRequiredError, useApprovalRequired } from '@/hooks/use-approval-required';
import {
    OUTCOME_BADGE_CLASS,
    OUTCOME_LABELS,
    PricingPolicyValidationResult,
    RULE_SOURCE_LABELS,
    useValidatePricingPolicy,
} from '@/api-queries/pricing-policy/cost-consistency';

const EMPTY_ROW = {
    companyStockPricingTypeId: '',
    priceExclusive: 0,
    priceInclusive: 0,
    markupPercent: 0,
    gpPercent: 0,
    // markupPercentLatestCost: 0,
    // gpPercentLatestCost: 0,
    // markupPercentFutureCost: 0,
    // gpPercentFutureCost: 0,
};

type FIELD_KEYS_TYPE = {
    key: keyof CreateStockPricingSchema['pricingTypes'][0];
    label: string;
    type: HTMLInputTypeAttribute;
    disabled?: boolean;
};

const FIELD_KEYS: FIELD_KEYS_TYPE[] = [
    { key: 'priceExclusive', label: 'Price Exclusive', type: 'number' },
    { key: 'priceInclusive', label: 'Price Inclusive', type: 'number' },
    { key: 'gpPercent', label: 'GP %', type: 'number' },
    { key: 'markupPercent', label: 'Markup %', type: 'number' },
    { key: 'enable', label: 'Enable', type: 'checkbox' },
    // { key: 'markupPercentLatestCost', label: 'Markup % (Latest Cost)', type: 'number', disabled: true },
    // { key: 'gpPercentLatestCost', label: 'GP % (Latest Cost)', type: 'number', disabled: true },
    // { key: 'markupPercentFutureCost', label: 'Markup % (Future Cost)', type: 'number', disabled: true },
    // { key: 'gpPercentFutureCost', label: 'GP % (Future Cost)', type: 'number', disabled: true },
];

function StockPricingWrapper({
    initialData,
    stockId,
    backButton,
    onClose,
    taxRate,
}: {
    initialData?: CompanyStockPricing;
    stockId: string;
    backButton?: ReactNode;
    onClose: () => void;
    taxRate: number;
}) {
    console.log(taxRate);
    const isAdmin = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.group?.name)?.toLowerCase() === 'admin';
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const authUserType = useAuthUser((state) => state.user?.userType);

    const sellingPriceVariantGroups = useGetSPVariantGroups({})?.data?.data?.rows;

    const create = useCreateCompanyStockPricing();
    const update = useUpdateCompanyStockPricing();
    const fn = !!stockId ? update : create;

    // Cost consistency approval state: when the GP policy requires approval the backend
    // answers HTTP 428 (APPROVAL_REQUIRED) and the exact same save is re-submitted with the
    // supervisor-granted PRICING_MATRIX_MANAGE token.
    const pendingPayloadRef = useRef<any>(null);
    const approvalCtl = useApprovalRequired();

    // Cost consistency: the backend is asked to validate as soon as the user enters or
    // changes a selling price, so the outcome is known before the save is attempted.
    const validateMutation = useValidatePricingPolicy();
    const [policyCheck, setPolicyCheck] = useState<PricingPolicyValidationResult | null>(null);
    const lastPriceRowRef = useRef(0);
    // Responses can arrive out of order; only the latest request may set the result.
    const validateSeqRef = useRef(0);

    const costLevelsList = useCompanyStockPricingLevelList({})?.data?.data?.rows;
    const pricingTypesList = useCompanyStockPricingTypeList({})?.data?.data?.rows?.filter((data) =>
        authUserType === 'COMPANY-DEBTOR-USER' ? data.code === 'P1' : true,
    );

    useEffect(() => {
        if (pricingTypesList && !initialData) {
            const types = pricingTypesList;
            types.forEach((type, idx) => {
                if (idx < pricingTypes.fields.length) {
                    form.setValue(`pricingTypes.${idx}.companyStockPricingTypeId`, type.id);
                }
            });
        }
    }, [pricingTypesList]);

    function buildPricingTypes(
        initialData: { pricingTypes?: CompanyStockPricing['pricingTypes'] },
        pricingTypesList: CompanyStockPricingType[],
    ) {
        if (!pricingTypesList) return [];

        const initialMap: Record<string, CompanyStockPricing['pricingTypes'][0]> = {};
        initialData?.pricingTypes?.forEach((p) => {
            initialMap[p.companyStockPricingTypeId] = p;
        });

        return pricingTypesList.map((type) => {
            const init = initialMap[type.id];

            return init
                ? {
                      priceExclusive: init.priceExclusive ? toFixedNumber(init.priceExclusive) : 0,
                      priceInclusive: init.priceInclusive ? toFixedNumber(init.priceInclusive) : 0,
                      markupPercent: init.markupPercent ? toFixedNumber(init.markupPercent) : 0,
                      gpPercent: init.gpPercent ? toFixedNumber(init.gpPercent) : 0,
                      enable: init.enable !== undefined ? init.enable : false,
                      companyStockPricingTypeId: type.id,
                  }
                : {
                      ...EMPTY_ROW,
                      companyStockPricingTypeId: type.id,
                  };
        });
    }

    const form = useForm({
        resolver: zodResolver(createStockPricingSchema),
        values: pricingTypesList
            ? {
                  companyStockDetailId: stockId,
                  reason: '',
                  pricingTypes: buildPricingTypes(initialData ?? {}, pricingTypesList),
                  settings: {
                      recommendedGpPercent: initialData?.settings?.recommendedGpPercent ?? 0,
                      sellPriceVariantGroupId: initialData?.settings?.sellPriceVariantGroupId ?? '',
                      unitCost: initialData?.settings?.unitCost ?? 0,
                      futureCost: initialData?.settings?.futureCost ?? 0,
                      minGpPercent: initialData?.settings?.minGpPercent ?? null,
                      maxGpPercent: initialData?.settings?.maxGpPercent ?? null,
                      gpTolerancePercent: initialData?.settings?.gpTolerancePercent ?? null,
                      blockingGpVariancePercent: initialData?.settings?.blockingGpVariancePercent ?? null,
                      enforceGpPolicy: initialData?.settings?.enforceGpPolicy ?? null,
                      overrideCategoryGpPolicy: initialData?.settings?.overrideCategoryGpPolicy ?? null,
                  },
              }
            : undefined,
    });

    const { handleSubmit } = form;

    const pricingTypes = useFieldArray({
        control: form.control,
        name: 'pricingTypes',
    });

    const pricingTypeValues = form.watch('pricingTypes');
    const priceSignature = (pricingTypeValues || [])
        .map((row) => `${row?.companyStockPricingTypeId || ''}:${Number(row?.priceExclusive) || 0}`)
        .join('|');

    useEffect(() => {
        const seq = ++validateSeqRef.current;
        if (!stockId) return;
        const row = pricingTypeValues?.[lastPriceRowRef.current];
        const price = Number(row?.priceExclusive) || 0;
        if (price <= 0) {
            setPolicyCheck(null);
            return;
        }
        const timer = setTimeout(() => {
            validateMutation.mutate(
                { companyStockDetailId: stockId, priceExclusive: price },
                {
                    onSuccess: (res) => {
                        if (seq !== validateSeqRef.current) return;
                        if (res?.success && res.data) setPolicyCheck(res.data);
                    },
                    // A failed check must not block typing; the save path still reports it.
                    onError: () => {
                        if (seq !== validateSeqRef.current) return;
                        setPolicyCheck(null);
                    },
                },
            );
        }, 400);
        return () => clearTimeout(timer);
    }, [priceSignature, stockId]);

    function onSubmit(data: CreateStockPricingSchema) {
        // BLOCKED: do not submit; surface the backend warning from the last validation.
        if (policyCheck?.outcome === 'BLOCKED') {
            toast.error(policyCheck.warning || 'This price is blocked by the cost consistency policy');
            return;
        }

        const payload: any = {
            ...data,
            timezone: moment.tz.guess(),
        };
        payload.pricingTypes = data.pricingTypes.filter((item) => item.companyStockPricingTypeId);
        submitPayload(payload);
    }

    // Company stock pricing runs the same cost consistency validation as pricingPolicy/validate.
    // WITHIN_POLICY / WARNING saves normally; the pricing security action PRICING_MATRIX_MANAGE
    // answers HTTP 428 when approval is required. The supervisor approval is then completed
    // through the approvals dialog and the exact same payload is re-submitted with
    // approvalTokens: { PRICING_MATRIX_MANAGE: <approvalToken> }. No overrideCostPolicy /
    // approvalReference bypass is sent.
    function submitPayload(payload: any) {
        fn.mutate(payload, {
            onSuccess: (res: any) => {
                if (res?.success) {
                    toast.success(`Stock pricing ${stockId ? 'updated' : 'created'} successfully`);
                    setPolicyCheck(null);
                    form.reset();
                    onClose();
                    return;
                }

                const result = res?.data || {};

                if (result.blocked) {
                    toast.error(result.warning || res?.message || 'This price is blocked by the cost consistency policy');
                    return;
                }

                toast.error(res?.message || `Stock ${stockId ? 'updation' : 'creation'} failed`);
            },
            onError: (error: any) => {
                const approvalInfo = isApprovalRequiredError(error);
                if (approvalInfo) {
                    pendingPayloadRef.current = payload;
                    approvalCtl.setApproval({ ...approvalInfo, actionLabel: 'Manage Pricing Matrix' });
                    return;
                }
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    }

    // Supervisor approved the PRICING_MATRIX_MANAGE request; re-submit the identical pricing
    // payload carrying the granted approval token keyed by the action code.
    const handleApproved = (_token: string, tokens?: Record<string, string>) => {
        const payload = pendingPayloadRef.current;
        approvalCtl.closeApproval();
        if (!payload) return;
        submitPayload({ ...payload, approvalTokens: tokens });
    };

    const handleShowHints = () => {
        console.log('Show Hints clicked for default settings');
    };

    const handleAccept = () => {
        handleSubmit(onSubmit)();
    };

    const formValues = form.getValues();

    return (
        <PageLoader isLoading={update.isPending || create.isPending} width="100vw" height="100vh">
            <Form {...form}>
                <AcceptHintActions
                    onShowHints={handleShowHints}
                    onAccept={handleAccept}
                    containerClassName="flex-none !p-0 border-t-0 absolute right-0 top-0"
                    SaveButtonIcon={Save}
                    saveButtonTitle="Save"
                >
                    {backButton ? backButton : null}
                </AcceptHintActions>

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="overflow-x-auto">
                        <table className="min-w-full border text-xs">
                            <thead>
                                <tr className="bg-gray-100">
                                    <th className="border p-2" />
                                    <td className="border p-2 text-center font-semibold">Price Type</td>
                                    {FIELD_KEYS.map((col) => (
                                        <th key={col.key} className="border p-2 font-medium text-gray-700">
                                            {col.label}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {pricingTypes.fields.map((field, idx) => (
                                    <tr key={field.id} className="even:bg-gray-50">
                                        <td className="border p-2 text-center font-semibold">{idx + 1}</td>
                                        <td className="border p-2 text-center font-semibold">
                                            {pricingTypesList && (
                                                <PricingTypeCombobox
                                                    id={formValues.pricingTypes?.[idx]?.companyStockPricingTypeId}
                                                    pricingTypesList={pricingTypesList || []}
                                                />
                                            )}
                                        </td>
                                        {FIELD_KEYS.map((col) => (
                                            <td key={col.key} className="border p-2">
                                                <FormField
                                                    control={form.control}
                                                    name={`pricingTypes.${idx}.${col.key}`}
                                                    render={({ field }) => (
                                                        <FormItem className="m-0">
                                                            <FormControl>
                                                                {col.type === 'checkbox' ? (
                                                                    <Checkbox
                                                                        checked={field.value as boolean}
                                                                        onCheckedChange={field.onChange}
                                                                        onBlur={field.onBlur}
                                                                        name={field.name}
                                                                    />
                                                                ) : (
                                                                    <Input
                                                                        {...field}
                                                                        type={col.type}
                                                                        className="h-7 text-xs"
                                                                        value={
                                                                            typeof field.value === 'number'
                                                                                ? field.value
                                                                                : '0.00'
                                                                        }
                                                                        disabled={col.disabled}
                                                                    onChange={(e) => {
                                                                        const value =
                                                                            parseFloat(e.target.value) || 0;
                                                                        field.onChange(value);
                                                                        // Any price-bearing edit re-runs the cost
                                                                        // consistency check for this row.
                                                                        lastPriceRowRef.current = idx;


                                                                            const latestCost =
                                                                                initialData?.costTypes?.latestCost || 0;
                                                                            // const futureCost =
                                                                            //     (form.watch(
                                                                            //         'settings.futureCost',
                                                                            //     ) as number) || 0;

                                                                            // const effectiveFutureCost =
                                                                            //     !futureCost || futureCost === latestCost
                                                                            //         ? latestCost
                                                                            //         : futureCost;

                                                                            if (col.key === 'priceInclusive') {
                                                                                const priceExclusive =
                                                                                    value / (1 + taxRate);

                                                                                const gpPercent = calculateGpPercent(
                                                                                    value,
                                                                                    latestCost,
                                                                                );

                                                                                const markupPercent =
                                                                                    calculateMarkupPercent(
                                                                                        value,
                                                                                        latestCost,
                                                                                    );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.priceExclusive`,
                                                                                    +priceExclusive.toFixed(2),
                                                                                );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.gpPercent`,
                                                                                    +gpPercent.toFixed(2),
                                                                                );
                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.markupPercent`,
                                                                                    +markupPercent.toFixed(2),
                                                                                );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.gpPercentLatestCost`,
                                                                                //     gpPercent,
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.markupPercentLatestCost`,
                                                                                //     markupPercent,
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.gpPercentFutureCost`,
                                                                                //     calculateGpPercent(
                                                                                //         value,
                                                                                //         effectiveFutureCost,
                                                                                //     ),
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.markupPercentFutureCost`,
                                                                                //     calculateMarkupPercent(
                                                                                //         value,
                                                                                //         effectiveFutureCost,
                                                                                //     ),
                                                                                // );
                                                                            } else if (col.key === 'priceExclusive') {
                                                                                const priceInclusive =
                                                                                    value * (1 + taxRate);

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.priceInclusive`,
                                                                                    +priceInclusive.toFixed(2),
                                                                                );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.gpPercent`,
                                                                                    calculateGpPercent(
                                                                                        priceInclusive,
                                                                                        latestCost,
                                                                                    ),
                                                                                );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.markupPercent`,
                                                                                    calculateMarkupPercent(
                                                                                        priceInclusive,
                                                                                        latestCost,
                                                                                    ),
                                                                                );
                                                                            } else if (col.key === 'gpPercent') {
                                                                                const newPrice = calculatePriceFromGp(
                                                                                    value,
                                                                                    latestCost,
                                                                                );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.priceExclusive`,
                                                                                    +(newPrice / (1 + taxRate)).toFixed(
                                                                                        2,
                                                                                    ),
                                                                                );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.priceInclusive`,
                                                                                    newPrice,
                                                                                );
                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.markupPercent`,
                                                                                    calculateMarkupPercent(
                                                                                        newPrice,
                                                                                        latestCost,
                                                                                    ),
                                                                                );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.gpPercentLatestCost`,
                                                                                //     value,
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.markupPercentLatestCost`,
                                                                                //     calculateMarkupPercent(
                                                                                //         newPrice,
                                                                                //         latestCost,
                                                                                //     ),
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.gpPercentFutureCost`,
                                                                                //     calculateGpPercent(
                                                                                //         newPrice,
                                                                                //         effectiveFutureCost,
                                                                                //     ),
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.markupPercentFutureCost`,
                                                                                //     calculateMarkupPercent(
                                                                                //         newPrice,
                                                                                //         effectiveFutureCost,
                                                                                //     ),
                                                                                // );
                                                                            } else if (col.key === 'markupPercent') {
                                                                                const newPrice =
                                                                                    calculatePriceFromMarkup(
                                                                                        value,
                                                                                        latestCost,
                                                                                    );
                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.priceInclusive`,
                                                                                    newPrice,
                                                                                );

                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.priceExclusive`,
                                                                                    +(newPrice / (1 + taxRate)).toFixed(
                                                                                        2,
                                                                                    ),
                                                                                );
                                                                                form.setValue(
                                                                                    `pricingTypes.${idx}.gpPercent`,
                                                                                    calculateGpPercent(
                                                                                        newPrice,
                                                                                        latestCost,
                                                                                    ),
                                                                                );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.markupPercentLatestCost`,
                                                                                //     value,
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.gpPercentLatestCost`,
                                                                                //     calculateGpPercent(
                                                                                //         newPrice,
                                                                                //         latestCost,
                                                                                //     ),
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.gpPercentFutureCost`,
                                                                                //     calculateGpPercent(
                                                                                //         newPrice,
                                                                                //         effectiveFutureCost,
                                                                                //     ),
                                                                                // );
                                                                                // form.setValue(
                                                                                //     `pricingTypes.${idx}.markupPercentFutureCost`,
                                                                                //     calculateMarkupPercent(
                                                                                //         newPrice,
                                                                                //         effectiveFutureCost,
                                                                                //     ),
                                                                                // );
                                                                            }
                                                                        }}
                                                                    />
                                                                )}
                                                            </FormControl>
                                                            <FormMessage />
                                                        </FormItem>
                                                    )}
                                                />
                                            </td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-3">
                        <Label className="text-xs">
                            Reason <MandatoryField />
                        </Label>
                        <FormField
                            control={form.control}
                            name="reason"
                            render={({ field }) => (
                                <FormItem className="m-0">
                                    <FormControl>
                                        <Textarea
                                            className="mt-1 text-xs"
                                            rows={2}
                                            placeholder="Reason for this price change"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>
                    {policyCheck && (
                        <div className="mt-3 rounded-md border p-3">
                            <div className="mb-2 flex items-center gap-2">
                                <span className="text-xs font-semibold uppercase tracking-wide">
                                    Cost Consistency
                                </span>
                                <Badge variant="outline" className={OUTCOME_BADGE_CLASS[policyCheck.outcome]}>
                                    {OUTCOME_LABELS[policyCheck.outcome]}
                                </Badge>
                                {policyCheck.ruleSource && (
                                    <Badge variant="outline" className="bg-sky-100 text-sky-800">
                                        {RULE_SOURCE_LABELS[policyCheck.ruleSource]}
                                    </Badge>
                                )}
                                {validateMutation.isPending && (
                                    <Loader2 className="h-3 w-3 animate-spin text-muted-foreground" />
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-xs md:grid-cols-4">
                                <div>
                                    <p className="text-muted-foreground">Cost Basis</p>
                                    <p className="font-mono font-semibold">
                                        {policyCheck.costBasis != null
                                            ? `${currencySymbol} ${Number(policyCheck.costBasis).toFixed(2)}`
                                            : '—'}
                                    </p>
                                    <p className="text-muted-foreground">{policyCheck.costBasisType || '—'}</p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Gross Profit</p>
                                    <p className="font-mono font-semibold">
                                        {policyCheck.calculatedGpPercent != null
                                            ? `${Number(policyCheck.calculatedGpPercent).toFixed(2)}%`
                                            : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Markup</p>
                                    <p className="font-mono font-semibold">
                                        {policyCheck.calculatedMarkupPercent != null
                                            ? `${Number(policyCheck.calculatedMarkupPercent).toFixed(2)}%`
                                            : '—'}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground">Variance From Target</p>
                                    <p className="font-mono font-semibold">
                                        {policyCheck.varianceFromTargetPercent != null
                                            ? `${Number(policyCheck.varianceFromTargetPercent).toFixed(2)}%`
                                            : '—'}
                                    </p>
                                </div>
                            </div>
                            {policyCheck.warning && (
                                <p className="mt-2 text-xs text-amber-700">{policyCheck.warning}</p>
                            )}
                        </div>
                    )}
                    {authUserType === 'COMPANY-DEBTOR-USER' ? null : (
                        <div className="mt-8 flex flex-col gap-6 md:flex-row">
                            <div className="bg-muted flex-1 rounded border p-4">
                                <div className="mb-2 text-sm font-semibold">Recommended Retail Based On</div>
                                {/* <div className="text-muted-foreground mb-3 text-xs">* Recommended GP%: Not Assigned</div> */}
                                <div className="grid grid-cols-2 gap-4 text-xs">
                                    <div className="col-span-1 flex flex-col gap-2">
                                        <div className="grid grid-cols-[repeat(2,1fr)] gap-1">
                                            <div className="mb-1 px-2 font-medium">Price Level</div>
                                            <div className="mb-1 flex items-center justify-between gap-2 px-2 font-medium">
                                                <div>Level Value</div>
                                                <div>Date</div>
                                            </div>

                                            {costLevelsList?.map((level) => {
                                                const costLevelValue = initialData?.costLevels?.find(
                                                    (item) => item.companyStockPricingCostLevelTypeId === level.id,
                                                );
                                                const costLevelDate = costLevelValue?.type?.updatedAt;

                                                return (
                                                    <Fragment key={level.id}>
                                                        <div className="flex h-7 items-center rounded border bg-white px-2 text-xs">
                                                            {level.name}
                                                        </div>
                                                        <div className="bg-muted flex h-7 items-center justify-between gap-2 rounded border px-2 text-xs">
                                                            <div>
                                                                {currencySymbol}{' '}
                                                                {Number(costLevelValue?.value || 0).toFixed(2)}
                                                            </div>
                                                            <div>
                                                                {costLevelDate
                                                                    ? moment(costLevelDate).format('DD/MM/YY')
                                                                    : 'N/A'}
                                                            </div>
                                                        </div>
                                                    </Fragment>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div className="col-span-1 flex flex-col gap-1">
                                        <div className="mb-1 px-2 font-medium">Costs</div>

                                        {[
                                            { label: 'Average Cost', key: 'averageCost' },
                                            { label: 'Latest Cost', key: 'latestCost' },
                                            { label: 'Base Cost', key: 'baseCost' },
                                            // { label: 'Future Cost', key: 'futureCost' },
                                            { label: 'Previous Cost', key: 'previousCost' },
                                            // { label: 'Manager Cost', key: 'managerCost' },
                                            { label: 'Highest Cost', key: 'highestCost' },
                                        ].map((cost) => (
                                            <div key={cost.key} className="flex items-center gap-2">
                                                <div className="flex h-7 !w-24 items-center rounded border bg-white px-2 text-xs">
                                                    {cost.label}
                                                </div>
                                                <div className="bg-muted flex h-7 flex-1 items-center rounded border px-2 text-xs">
                                                    {currencySymbol}{' '}
                                                    {Number(
                                                        initialData?.costTypes?.[
                                                            cost.key as keyof typeof initialData.costTypes
                                                        ] || 0,
                                                    ).toFixed(2)}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="bg-muted flex-1 rounded border p-4">
                                <div className="mb-2 text-sm font-semibold">Pricing</div>
                                <div className="flex flex-col gap-2 text-xs">
                                    <div className="flex items-center gap-2">
                                        <span className="w-32">Tax Rate ( % )</span>
                                        <div className="flex h-7 w-20 items-center rounded border bg-gray-100 px-2 text-xs">
                                            {taxRate * 100}
                                        </div>
                                    </div>

                                    <FormField
                                        control={form.control}
                                        name="settings.sellPriceVariantGroupId"
                                        render={({ field }) => (
                                            <div className="flex items-center gap-2">
                                                <span className="w-32">Selling Price Variant Group</span>
                                                <select
                                                    className="h-7 w-64 rounded border bg-white px-2 text-xs"
                                                    {...field}
                                                    value={field.value || ''}
                                                >
                                                    <option value="">Select</option>
                                                    {sellingPriceVariantGroups
                                                        ? sellingPriceVariantGroups?.map((group) => (
                                                              <option key={group.id} value={group.id}>
                                                                  {group.name} ({group.code})
                                                              </option>
                                                          ))
                                                        : null}
                                                </select>
                                            </div>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="settings.unitCost"
                                        render={({ field }) => (
                                            <div className="flex items-center gap-2">
                                                <span className="w-32">Unit Cost</span>
                                                <Input
                                                    type="number"
                                                    className="h-7 w-20 text-xs"
                                                    {...field}
                                                    disabled={!isAdmin}
                                                    defaultValue={
                                                        initialData?.settings?.unitCost.toFixed(2) ||
                                                        initialData?.costTypes?.latestCost.toFixed(2)
                                                    }
                                                    value={(field.value || '0') as string}
                                                />
                                            </div>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="settings.recommendedGpPercent"
                                        render={({ field }) => (
                                            <div className="flex items-center gap-2">
                                                <span className="w-32">Recommended GP%</span>
                                                <Input
                                                    type="number"
                                                    className="h-7 w-20 text-xs"
                                                    {...field}
                                                    value={(field.value || '0') as string}
                                                />
                                            </div>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="settings.futureCost"
                                        render={({ field }) => (
                                            <div className="flex items-center gap-2">
                                                <span className="w-32">Future Cost</span>
                                                <Input
                                                    type="number"
                                                    className="h-7 w-20 text-xs"
                                                    {...field}
                                                    defaultValue={
                                                        initialData?.settings?.unitCost.toFixed(2) ||
                                                        initialData?.costTypes?.latestCost.toFixed(2)
                                                    }
                                                    value={field.value as string}
                                                />
                                            </div>
                                        )}
                                    />

                                    {(
                                        [
                                            ['minGpPercent', 'Min GP%'],
                                            ['maxGpPercent', 'Max GP%'],
                                            ['gpTolerancePercent', 'GP Tolerance%'],
                                        ] as const
                                    ).map(([name, label]) => (
                                        <FormField
                                            key={name}
                                            control={form.control}
                                            name={`settings.${name}` as const}
                                            render={({ field }) => (
                                                <div className="flex items-center gap-2">
                                                    <span className="w-32">{label}</span>
                                                    <Input
                                                        type="number"
                                                        className="h-7 w-20 text-xs"
                                                        {...field}
                                                        value={(field.value as number | null) ?? ''}
                                                        onChange={(e) =>
                                                            field.onChange(
                                                                Number.isNaN(e.target.valueAsNumber)
                                                                    ? null
                                                                    : e.target.valueAsNumber,
                                                            )
                                                        }
                                                    />
                                                </div>
                                            )}
                                        />
                                    ))}

                                    <FormField
                                        control={form.control}
                                        name="settings.enforceGpPolicy"
                                        render={({ field }) => (
                                            <div className="mt-2 flex flex-col gap-1 text-xs">
                                                <span className="font-medium">When GP limits are exceeded</span>
                                                <label className="flex items-center gap-2">
                                                    <input
                                                        type="radio"
                                                        checked={field.value === false}
                                                        onChange={() => field.onChange(false)}
                                                    />
                                                    Warning only
                                                </label>
                                                <label className="flex items-center gap-2">
                                                    <input
                                                        type="radio"
                                                        checked={field.value === true}
                                                        onChange={() => field.onChange(true)}
                                                    />
                                                    Require approval
                                                </label>
                                            </div>
                                        )}
                                    />
                                    <FormField
                                        control={form.control}
                                        name="settings.overrideCategoryGpPolicy"
                                        render={({ field }) => (
                                            <label className="mt-2 flex items-center gap-2 text-xs">
                                                <Checkbox
                                                    checked={!!field.value}
                                                    onCheckedChange={(checked) => field.onChange(checked)}
                                                />
                                                Override category GP policy
                                            </label>
                                        )}
                                    />
                                </div>
                            </div>
                        </div>
                    )}
                </form>

                <ApprovalDialog
                    open={approvalCtl.openApproval}
                    onClose={approvalCtl.closeApproval}
                    approvalRequestId={approvalCtl.approval?.approvalRequestId}
                    approvals={approvalCtl.approval?.approvals}
                    allowedMethods={approvalCtl.approval?.allowedMethods}
                    actionLabel={approvalCtl.approval?.actionLabel || 'Manage Pricing Matrix'}
                    approverGroupName={approvalCtl.approval?.approverGroupName}
                    scopeLabel={approvalCtl.approval?.scopeLabel}
                    onApproved={handleApproved}
                />
            </Form>
        </PageLoader>
    );
}

export default function StockPricingForm({
    stockId,
    backButton,
    onClose,
}: {
    stockId: string;
    backButton?: ReactNode;
    onClose: () => void;
}) {
    // const [stockId] = useQueryState('stockId', { defaultValue: '' });
    const stockPricing = useCompanyStockPricingList(stockId);
    const initialData = stockPricing.data?.rows?.[0];
    const stockDetails = useCompanyStockDetailById(stockId);

    return stockPricing.isLoading && stockDetails.isLoading ? null : (
        <StockPricingWrapper
            stockId={stockId}
            initialData={initialData}
            backButton={backButton}
            onClose={onClose}
            taxRate={(stockDetails?.data?.data?.subCategory?.taxRate?.taxRatePercent || 0) / 100}
        />
    );
}
