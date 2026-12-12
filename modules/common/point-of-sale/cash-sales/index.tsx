import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, MinusIcon, PackagePlus, PlusIcon, Trash2Icon } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';
import { DebtorSelection } from './debtor-selection';
import VoidSale from './actions/void-sale';
import CustomerInfo from './actions/customer-info';
import SuspendSale from './actions/suspend-sale';
import CreditCharge from './actions/credit-charge';
import PaymentScreen from './actions/payment-screen';
import { useGetWarehouses, WarehouseDetails } from '@/api-queries/warehouse';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RepSelection } from '../../hoc/rep-selection';
import SuspendedCashSales from './suspended';
import { CompanyStockDetailsListResponse, StockDetails } from '@/api-queries/company/stock-details';
import { CompanyCreditor } from '@/types';
import { CartItemPricingType } from '@/api-queries/point-of-sale';
import { TenderDetails } from '@/api-queries/point-of-sale/tenders';
import {
    CashSaleCreateSchema,
    useCreateCashSales,
    AppliedDiscountType,
    CashSaleCartItem,
    CashSaleInvoiceType,
    CashSaleCustomerSchema,
    GetCashSaleResponse,
    CashSalesDetails,
} from '@/api-queries/point-of-sale/cash-sales';
import CashSaleInvoiceDialog from './invoice/invoice-dialog';
import { useGetCompanyDefaultSettingsOnesList } from '@/api-queries/company-settings';
import { TENDER_TYPES } from '@/lib/constant';
import moment from 'moment-timezone';
import { useAuthUser } from '@/stores/auth-user.store';
import { useCreateVoidedSales, VoidSaleCreateSchema } from '@/api-queries/point-of-sale/void-cash-sales';
import { ProductSearchSelection } from '../../hoc/product-search-selection';
import {
    SuspendedSaleCreateSchema,
    SuspendedSaleCustomerSchema,
    SuspendedSalesDetails,
    useCreateSuspendedSale,
} from '@/api-queries/point-of-sale/suspended-sales';
import { SalesRepresentativeDetails } from '@/api-queries/sales-representatives';
import { useNetworkStore } from '@/stores/network.store';
import { generateUUIDForData, getApiKey, getIDBKey } from '@/utils/helpers';
import { getDBData, setDBData } from '@/offline/db';
import { apiUrls } from '@/api-queries';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { CheckoutTotalsSummary } from '@/components/custom-components/checkout-totals-summary';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserDetails } from '@/api-queries/user';
import SupervisorLogin from '../../hoc/supervisor-login';
import BarcodeScanner from '../../hoc/bar-code-scanner';
import { getLoyaltyDiscount, isUncertainSaleFailure, LoyaltyPointRedemptionDetails } from '@/api-queries/loyalty';
import { handleLoyaltySaleSummary } from '@/modules/common/loyalty/components/loyalty-summary-toast';
import { B2CCustomerDetails } from '@/api-queries/b2c-customers';
import LoyaltyCustomerSelection from '../../hoc/loyalty-customer-selection';
import {
    AppliedPromotionDetails,
    EvaluatePromotionData,
    EvaluatePromotionResponse,
    useEvaluatePromotion,
    EvaluatePromotionRewardItem,
    buildClientPromotion,
    isPromotionMismatchError,
    getPromotionMismatchEvaluation,
    PromotionSelection,
    rejectedRewardsFor,
    type RejectedPromotionRewards,
    mergePromotionRewardItems,
    toEvaluateRewardItem,
    getEvaluatedFreeLineDetails,
    getRewardIndexFromLineKey,
    getLineUnitPrice,
    getLineSubtotal,
    getLinePromotionDiscount,
    getLineManualDiscount,
    getLineTotalAfterDiscounts,
    getLineTotalBeforeManualDiscount,
    getEvaluationSubtotal,
    getEvaluationTotalDiscount,
    getEvaluationPromotionDiscount,
    getEvaluationManualDiscount,
    getEvaluationSaleTotal,
    getCheckoutSubtotal,
    getCheckoutPromotionDiscount,
    getCheckoutManualDiscount,
    getCheckoutDocumentDiscount,
    getCheckoutLoyaltyDiscount,
    getCheckoutPayableTotal,
    getStockDispositionTotalCorrection,
    getEvaluatedRuleKeyForPromotion,
} from '@/api-queries/promotions';
import {
    getStockDispositionById,
    isSellableNST,
    matchDispositionSaleError,
    nstAllowsPromotionStacking,
    nstNotSellableReason,
    nstSellerMismatchReason,
    nstVersion,
    parseNSTLabelScan,
    verifyNSTLinesForCheckout,
    StockDisposition,
    type NSTSellerContext,
} from '@/api-queries/nst';
import NSTPickerDialog from '@/modules/common/nst/nst-picker-dialog';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import OverrideReasonDialog from '@/components/approval/override-reason-dialog';
import { useOverrideReason } from '@/hooks/use-override-reason';
import { useNegativeStockOverride, getNegativeStockLines } from '@/hooks/use-negative-stock-override';
import NegativeStockOverrideDialog from './negative-stock-override-dialog';
import { useGetSecurityActions } from '@/api-queries/security';
import { useResolvePricingMatrix } from '@/api-queries/pricing-policy';
import { type PackageScan } from '@/api-queries/company-stock-barcodes';
import {
    useActiveTillSession,
    getTillBalanceStatus,
    isTillSessionActive,
    useGetCurrentUserSession,
} from '@/api-queries/till-session';
import { getCurrentShift, type CurrentShiftResponse, type ShiftDetails } from '@/api-queries/till-management/shifts';
import { getApiErrorMessage } from '@/utils/terminal-errors';
import { useTillSessionState } from '@/stores/till-session.store';
import OpenTillDialog from './open-till-dialog';
import TillDrawerStatus from './till-drawer-status';
import { isPackSellingUnit, unitsPerSellingUnit } from '@/utils/selling-unit';
import { ManualDiscountInput } from '@/components/custom-components/manual-discount-input';
import {
    clampDiscount,
    getAutomaticDiscountAmount,
    getManualDiscountAmount,
    getManualDiscountValue,
    hasManualDiscount,
    roundDiscount,
    toManualDiscountPayload,
    withClampedLineDiscount,
    withManualDiscount,
} from '@/lib/manual-discount';

// Approval action codes the cash-sale create endpoint can require. The server names the
// action in its 428 body and the granted token must be resent under that same key.
//
//   POS_DISCOUNT_OVERRIDE       the pricing matrix flagged a discount / price override
//   POS_NEGATIVE_STOCK_OVERRIDE the sale would drive available stock below zero
//
// The client never sends a flag such as negativeStockOverride to pre-empt the decision -
// it submits the normal payload and lets the backend decide, then retries with the token.
export const NEGATIVE_STOCK_ACTION_CODE = 'POS_NEGATIVE_STOCK_OVERRIDE';
export const DISCOUNT_OVERRIDE_ACTION_CODE = 'POS_DISCOUNT_OVERRIDE';
// Used only when a 428 arrives without an action code, so a token is still keyed
// against the action it was actually requested for.
const DEFAULT_APPROVAL_ACTION_CODE = DISCOUNT_OVERRIDE_ACTION_CODE;

export type CashSaleApprovalTokens = {
    POS_DISCOUNT_OVERRIDE?: string;
    POS_NEGATIVE_STOCK_OVERRIDE?: string;
};

export interface SplitPaymentEntry {
    tenderTypeId: string;
    tenderType: string;
    description: string;
    amount: number;
    remarks: string;
}

export interface PaymentSuccessType {
    netAmountToPay: number;
    manualDiscount: number;
    // Additional header/document discount only (manual discount + coupon/voucher). This must
    // not include item-level manual discounts, which travel on each line item.
    documentDiscountAmount?: number;
    selectedPaymentMethod: TenderDetails;
    changeDue: number;
    bankAccountNumber: string;
    chequeReference: string;
    cardNumber: string;
    cardExpiryDate: string;
    loyaltyPointRes?: LoyaltyPointRedemptionDetails;
    appliedDiscount: AppliedDiscountType;
    isSplitPayment?: boolean;
    payments?: SplitPaymentEntry[];
    // Full server-side promotion evaluation for the cart. When present it is the source of
    // truth for the promotion discount and the free / reward lines appended to the order.
    promotionEvaluation?: EvaluatePromotionData | null;
    // The exact free lines that were part of the evaluated basket (already priced at
    // quantity 0 with their granted free quantity), so the create payload records the same
    // reward rows the confirmation covered.
    promotionRewardLines?: EvaluatePromotionRewardItem[];
    // The exact rule selection that was sent to the evaluate endpoint, echoed back on create
    // so the backend can confirm the client priced the basket with the same rule set.
    promotionSelection?: PromotionSelection;
}

// A discounted-stock line is limited by its allocation, not by the product's overall
// on-hand quantity: the cart must show the NST remaining quantity as its stock.
const getCartLineStock = (item: CashSaleCartItem) =>
    item.stockDispositionId ? (item.dispositionRemainingQuantity ?? 0) : (item.availableStock ?? item.stockOnHand ?? 0);

// Display-only fields read from /promotions/evaluate lines and applications. Read through a
// local shape so the cart does not depend on how much of the engine payload is typed.
type EvaluatedPromotionAllocation = {
    lineKey?: string;
    promotionName?: string | null;
    promotionTypeCode?: string | null;
    qualifiedByLineKeys?: string[];
};
type EvaluatedLineDisplay = {
    lineKey?: string;
    isFree?: boolean;
    quantity?: number;
    companyStockDetailId?: string;
    promotionName?: string | null;
    promotionTypeCode?: string | null;
    allocations?: EvaluatedPromotionAllocation[];
};
type EvaluatedApplicationDisplay = {
    ruleType?: string;
    promotionId?: string | null;
    promotionName?: string | null;
    promotionTypeCode?: string | null;
    totalDiscount?: number | null;
    allocations?: EvaluatedPromotionAllocation[];
};

// A free reward line the evaluate response priced (e.g. `line-free-1`). It is not a cart
// item the cashier can edit: it is shown read-only so the cart matches checkoutTotals.
type CartDisplayRow = CashSaleCartItem & { isEvaluatedFreeLine?: boolean };
const isEvaluatedFreeRow = (item: CashSaleCartItem) => !!(item as CartDisplayRow).isEvaluatedFreeLine;

// Different package barcodes for one product stay on separate cart lines, so every
// line keeps one complete scan breakdown. Repeated scans of the same barcode merge.
const buildScanLineKey = (productId: string, packageScan?: PackageScan) =>
    packageScan ? `${productId}::scan::${packageScan.barcode}` : `${productId}::manual`;

// The same identity is used for /promotions/evaluate, pricingMatrix/resolve and checkout.
// Cart lines with a scan key keep it; all other lines fall back to a position-based key.
const getCartEvaluateLineKey = (item: CashSaleCartItem, index: number) => item.lineKey || `line-${index + 1}`;

const lineMatches = (item: CashSaleCartItem, itemId: string, serialNumber?: string, lineKey?: string) => {
    if (lineKey) return item.lineKey === lineKey;
    return (
        item.id === itemId && (serialNumber ? item.selectedSerialNumber === serialNumber : !item.selectedSerialNumber)
    );
};

// Ticket 356: an open shift on this till may belong to a different login (for example the
// same cashier signed in on the EXE). Ownership is decided by the login session, not the user.
const TILL_IN_USE_MESSAGE =
    'This till is already in use by another login. Complete its cash-up and handover before using it here.';

type TillGateStatus = 'offline' | 'checking' | 'own' | 'in-use' | 'closed' | 'error';

function extractCurrentShift(payload: CurrentShiftResponse['data']): ShiftDetails | null {
    if (!payload) return null;
    if ('id' in payload) return payload as ShiftDetails;
    return payload.shift || payload.currentShift || null;
}

// Select value standing for Company/DC (no warehouse); never sent to the API.
const COMPANY_DC_LOCATION = '__COMPANY_DC__';

export default function POSScreen() {
    const queryClient = useQueryClient();
    const [isLoading, setIsLoading] = useState(false);

    const isOnline = useNetworkStore((state) => state?.online);

    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const isCompanyDebtor = useAuthUser((state) => state.user?.userType) === 'COMPANY-DEBTOR-USER';
    const selectedCompanyId = useAuthUser((state) => state.company?.id);

    // Active till session: online checkouts must be recorded against an opened till session.
    const activeTillSessionQuery = useActiveTillSession(isOnline);
    const activeTillSession = activeTillSessionQuery.data?.data;

    const [showOpenTillDialog, setShowOpenTillDialog] = useState(false);

    // The Open Till prompt is only ever shown for a cashier that has an active till
    // assignment. A user with no assignment is left alone and the checkout gate
    // surfaces the "contact your administrator" message instead.
    const authUser = useAuthUser((state) => state.user);
    const nstInventoryScope = authUser?.userType === 'COMPANY-DEBTOR-USER' ? 'STORE' : 'COMPANY';
    const nstCompanyDebtorId = nstInventoryScope === 'STORE' ? authUser?.companyDebtorId || null : null;
    // Selling location. NST allocations are limited to it, and the same id is sent as
    // companyWarehouseId to /promotions/evaluate and the sale create API. A login bound to
    // a warehouse always sells from it. A Company/DC login sells as Company/DC (no
    // warehouse) unless the cashier picks the warehouse the stock is sold from.
    const loginWarehouseId = authUser?.warehouseId || null;
    const canChooseSellingWarehouse = nstInventoryScope === 'COMPANY' && !loginWarehouseId;
    const [chosenSellingWarehouseId, setChosenSellingWarehouseId] = useState<string | null>(null);
    const sellingWarehouseId = loginWarehouseId || (canChooseSellingWarehouse ? chosenSellingWarehouseId : null);
    const onlineSellingWarehouses = useGetWarehouses(
        { limit: 1000, offset: 0 },
        { enabled: canChooseSellingWarehouse && !!isOnline },
    );
    // The list API returns either a plain array or a { rows } page.
    const sellingWarehouseOptions = useMemo<WarehouseDetails[]>(() => {
        const data = onlineSellingWarehouses.data?.data as unknown;
        if (Array.isArray(data)) return data as WarehouseDetails[];
        return ((data as { rows?: WarehouseDetails[] } | undefined)?.rows || []) as WarehouseDetails[];
    }, [onlineSellingWarehouses.data]);
    const nstSeller = useMemo<NSTSellerContext>(
        () => ({ inventoryScope: nstInventoryScope, companyDebtorId: nstCompanyDebtorId, warehouseId: sellingWarehouseId }),
        [nstInventoryScope, nstCompanyDebtorId, sellingWarehouseId],
    );
    const hasActiveTillAssignment = (authUser?.eligibleTills?.length || 0) > 0;
    const storedTillSession = useTillSessionState((state) => state.tillSession);
    const storedSessionMatchesCompany = !!selectedCompanyId && storedTillSession?.companyId === selectedCompanyId;
    const hasOpenSessionForUi = isTillSessionActive(storedTillSession) && storedSessionMatchesCompany;

    // The session the live drawer widget reports against. A cached session from a
    // different company is never shown or used for a balance query.
    const openSessionForDrawer = hasOpenSessionForUi
        ? storedTillSession
        : isTillSessionActive(activeTillSession) && activeTillSession.companyId === selectedCompanyId
          ? activeTillSession
          : null;

    // Ticket 356: on entering Cash Sale, check the existing till session and shift before
    // anything asks for an opening float. The Open Till dialog is no longer raised on load;
    // it opens only when the cashier chooses Open Till (or tries to check out on a closed till).
    const currentShiftQuery = useQuery({
        queryKey: ['shift', 'current'],
        queryFn: getCurrentShift,
        enabled: isOnline,
        refetchOnWindowFocus: true,
    });
    // The login session id saved at sign-in; the current-session API is only asked when it is missing.
    const currentSessionQuery = useGetCurrentUserSession(isOnline && !!authUser?.token && !authUser?.sessionId);
    const currentLoginSessionId =
        authUser?.sessionId || currentSessionQuery.data?.data?.sessionId || currentSessionQuery.data?.data?.id;
    const currentShift = extractCurrentShift(currentShiftQuery.data?.data);

    const tillGate = useMemo((): { status: TillGateStatus; message?: string } => {
        if (!isOnline) return { status: 'offline' };
        if (
            activeTillSessionQuery.isLoading ||
            currentShiftQuery.isLoading ||
            (!authUser?.sessionId && currentSessionQuery.isLoading)
        ) {
            return { status: 'checking' };
        }
        const failedQuery = [activeTillSessionQuery, currentShiftQuery].find((q) => q.isError);
        if (failedQuery) {
            return {
                status: 'error',
                message: getApiErrorMessage(failedQuery.error, 'Could not check the till status.'),
            };
        }
        if (currentShiftQuery.data?.success === false) {
            return { status: 'error', message: currentShiftQuery.data.message || 'Could not check the till status.' };
        }
        if (currentShift && currentShift.status === 'OPEN') {
            // Compare login sessions: the same staff member on EXE and WEB has different sessions.
            if (!currentLoginSessionId || !currentShift.userSessionId) {
                return { status: 'error', message: 'Could not confirm which login owns the open shift on this till.' };
            }
            return currentShift.userSessionId === currentLoginSessionId
                ? { status: 'own' }
                : { status: 'in-use', message: TILL_IN_USE_MESSAGE };
        }
        if (isTillSessionActive(activeTillSession) && activeTillSession.companyId === selectedCompanyId) {
            return { status: 'own' };
        }
        return { status: 'closed' };
    }, [
        isOnline,
        activeTillSessionQuery.isLoading,
        activeTillSessionQuery.isError,
        activeTillSessionQuery.error,
        currentShiftQuery.isLoading,
        currentShiftQuery.isError,
        currentShiftQuery.error,
        currentShiftQuery.data,
        currentSessionQuery.isLoading,
        authUser?.sessionId,
        currentLoginSessionId,
        currentShift,
        activeTillSession,
        selectedCompanyId,
    ]);

    const retryTillStatus = () => {
        void activeTillSessionQuery.refetch();
        void currentShiftQuery.refetch();
        if (!authUser?.sessionId) void currentSessionQuery.refetch();
    };

    useEffect(() => {
        if (!isOnline) return;
        // A session is open when the backend reports status ACTIVE (from
        // /session/active and /session/open) or OPEN. A shift owned by another login
        // is never cached as this login's session.
        if (tillGate.status === 'in-use') {
            useTillSessionState.getState().clearTillSession();
        } else if (isTillSessionActive(activeTillSession) && activeTillSession.companyId === selectedCompanyId) {
            useTillSessionState.getState().setTillSession(activeTillSession);
        } else if (activeTillSessionQuery.isFetched) {
            useTillSessionState.getState().clearTillSession();
        }
    }, [activeTillSession, activeTillSessionQuery.isFetched, isOnline, selectedCompanyId, tillGate.status]);

    // A normal sale never touches the NST API. The allocation is loaded only when the
    // cashier picks the near-expiry option on a line, and re-checked before checkout.
    const [nstPickerLine, setNstPickerLine] = useState<CashSaleCartItem | null>(null);
    // Opens the "Add Discounted Stock" picker (all sellable allocations, no cart line).
    const [nstAllOpen, setNstAllOpen] = useState(false);
    // Blocks promotions for the whole basket once a selected line's rule disallows stacking.
    const nstBlocksPromotionsRef = useRef(false);

    // Turns a chosen allocation into the exact fields the backend expects on that item.
    const buildDispositionAttach = useCallback((d: StockDisposition, baseUnitPrice: number) => {
        if (!isSellableNST(d)) return null;
        // The backend owns the discounted price. Use its allocation price verbatim and
        // never recompute it from the rule's discount, so the line can never disagree
        // with what approval priced. No price means the batch cannot be sold.
        const discountedPrice = d.discountedUnitPrice ?? d.unitPrice;
        if (discountedPrice == null || discountedPrice <= 0) return null;
        return {
            stockDispositionId: d.id,
            stockDispositionVersion: nstVersion(d),
            dispositionType: d.dispositionType,
            originalUnitPrice: d.originalUnitPrice ?? baseUnitPrice,
            dispositionDiscountAmount: Math.round((baseUnitPrice - discountedPrice) * 100) / 100,
            // Display-only details for the NST badge; never sent with the sale.
            dispositionBatchNumber: d.batchNumber,
            dispositionExpiryDate: d.expiryDate,
            dispositionRemainingQuantity: d.remainingQuantity,
            dispositionReason: d.reason,
            dispositionAllowPromotionStacking: nstAllowsPromotionStacking(d),
            // A manual discount must never ride along on an NST line.
            discount: 0,
            manualDiscountType: 'AMOUNT' as const,
            manualDiscountAmount: 0,
            discountPercentage: 0,
            unitPrice: discountedPrice,
        };
    }, []);

    // Applies (or clears) the near-expiry allocation on one cart line. A normal line keeps
    // no stockDispositionId at all, so the payload stays a plain product line.
    const applyDispositionToLine = useCallback(
        (line: CashSaleCartItem, d: StockDisposition | null) => {
            setCartItems((prevItems) =>
                prevItems.map((item) => {
                    if (item.id !== line.id) return item;
                    if (
                        line.lineKey
                            ? item.lineKey !== line.lineKey
                            : item.selectedSerialNumber !== line.selectedSerialNumber
                    ) {
                        return item;
                    }
                    if (!d) {
                        const unitPrice =
                            item.originalUnitPrice ?? item.selectedPricing?.priceInclusive ?? item.unitPrice;
                        return {
                            ...item,
                            unitPrice,
                            discount: 0,
                            manualDiscountType: 'AMOUNT',
                            manualDiscountAmount: 0,
                            discountPercentage: 0,
                            lineTotal: unitPrice * item.quantity,
                            stockDispositionId: undefined,
                            stockDispositionVersion: undefined,
                            dispositionType: undefined,
                            originalUnitPrice: undefined,
                            dispositionDiscountAmount: undefined,
                            dispositionBatchNumber: undefined,
                            dispositionExpiryDate: undefined,
                            dispositionRemainingQuantity: undefined,
                            dispositionReason: undefined,
                            dispositionAllowPromotionStacking: undefined,
                        };
                    }
                    const baseUnitPrice =
                        item.originalUnitPrice ?? item.selectedPricing?.priceInclusive ?? item.unitPrice;
                    const attach = buildDispositionAttach(d, baseUnitPrice);
                    if (!attach) return item;
                    // A discounted-stock allocation prices and counts itself; the package
                    // scan conversion no longer describes this line, so it is dropped.
                    return {
                        ...item,
                        ...attach,
                        packageScan: undefined,
                        lineTotal: attach.unitPrice * item.quantity,
                    };
                }),
            );
        },
        [buildDispositionAttach],
    );

    const isElectronApp = process.env.NEXT_PUBLIC_IS_ELECTRON_APP === 'true';
    const screenHeight = isElectronApp ? 'h-[75vh]' : 'h-[81vh]';
    const [cartItems, setCartItems] = useState<CashSaleCartItem[]>([]);

    // An NST allocation is bound to the location it was picked for. When the selling
    // location changes, every NST selection is dropped (the line returns to its normal
    // price) and an open picker is closed so it reloads for the new location.
    const previousSellingWarehouseRef = useRef(sellingWarehouseId);
    useEffect(() => {
        if (previousSellingWarehouseRef.current === sellingWarehouseId) return;
        previousSellingWarehouseRef.current = sellingWarehouseId;
        setNstPickerLine(null);
        setNstAllOpen(false);
        if (cartItems.some((item) => item.stockDispositionId))
            toast.info('Selling location changed. Discounted-stock selections were removed; pick them again.');
        setCartItems((prev) =>
            prev.flatMap((item) => {
                if (!item.stockDispositionId) return [item];
                // A line added only as discounted stock has no normal-price form to fall back to.
                if ((item.selectedPricing as { type?: { name?: string } } | undefined)?.type?.name === 'NST') return [];
                const unitPrice = item.originalUnitPrice ?? item.selectedPricing?.priceInclusive ?? item.unitPrice;
                return [
                    {
                        ...item,
                        unitPrice,
                        discount: 0,
                        manualDiscountType: 'AMOUNT',
                        manualDiscountAmount: 0,
                        discountPercentage: 0,
                        lineTotal: unitPrice * item.quantity,
                        stockDispositionId: undefined,
                        stockDispositionVersion: undefined,
                        dispositionType: undefined,
                        originalUnitPrice: undefined,
                        dispositionDiscountAmount: undefined,
                        dispositionBatchNumber: undefined,
                        dispositionExpiryDate: undefined,
                        dispositionRemainingQuantity: undefined,
                        dispositionReason: undefined,
                        dispositionAllowPromotionStacking: undefined,
                    },
                ];
            }),
        );
        // Only a location change re-runs this; the cart is read as it stands at that moment.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sellingWarehouseId]);

    // Re-evaluates the promotion guard against the live basket: the block only holds while
    // a line whose rule forbids stacking is actually present, so removing the line (or
    // clearing the allocation) lifts the refusal immediately.
    useEffect(() => {
        nstBlocksPromotionsRef.current = cartItems.some(
            (item) => item.stockDispositionId && item.dispositionAllowPromotionStacking === false,
        );
    }, [cartItems]);
    const [barcodeSessionActive, setBarcodeSessionActive] = useState(false);
    const [showBarcodeSessionDialog, setShowBarcodeSessionDialog] = useState(false);
    const [fastScanMode, setFastScanMode] = useState(true);
    const [pendingBarcode, setPendingBarcode] = useState('');
    const [showPaymentScreen, setShowPaymentScreen] = useState(false);
    // True from the moment the create-cash-sale request is fired until the sale state is
    // reset (invoice closed). While true, PaymentScreen must not call the promotion
    // evaluate API again. It is cleared on any failed attempt so the cashier can retry.
    const [isSaleSubmitted, setIsSaleSubmitted] = useState(false);
    console.log('cartitems', cartItems);

    const { mutate: createCashSales, isPending } = useCreateCashSales(isOnline);
    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();
    // Tokens granted by the supervisor, keyed by the action code the 428 reported. A
    // single sale can need more than one (e.g. a discount override and a negative
    // stock override), so they accumulate rather than overwrite.
    const securityRequestReferenceRef = useRef<string | null>(null);
    // Issue 368: stable id of the pending loyalty sale, reused on every retry of that sale.
    const loyaltySaleIdRef = useRef<string | null>(null);
    // Holds the exact arguments of the submission that returned 428, plus every
    // approval token granted so far. Retrying reuses `args` verbatim so items,
    // quantities, terminal, store and securityRequestReference stay identical.
    const pendingApprovalRef = useRef<{
        args: PaymentSuccessType;
        approvedTokens: CashSaleApprovalTokens;
        payload?: CashSaleCreateSchema;
        securityReference?: string;
    } | null>(null);
    const debounceRef = useRef<NodeJS.Timeout | null>(null);
    const createVoidedSale = useCreateVoidedSales();
    const createSuspendedSale = useCreateSuspendedSale();

    // Pricing matrix override resolution (mirrors Account Sales). Re-solves every
    // time a line discount / price / quantity changes so the cashier sees the
    // approval-required state before reaching the payment screen.
    const pricingMatrixMutation = useResolvePricingMatrix();
    const [hasDiscountOverride, setHasDiscountOverride] = useState(false);
    const hasDiscountOverrideRef = useRef(false);
    const { overrideReasonOpen, askReason, closeOverrideReason, clearReason } = useOverrideReason();
    const overrideReasonRef = useRef<string | null>(null);
    // Negative stock override is independent of the discount override, so it keeps its
    // own reason and refs. Both can be true on the same sale and both reasons are sent.
    const {
        negativeStockOverrideOpen,
        negativeStockRequireReason: negativeStockDialogRequireReason,
        negativeStockLines,
        askNegativeStockOverride,
        closeNegativeStockOverride,
    } = useNegativeStockOverride();
    const negativeStockOverrideRef = useRef(false);
    const negativeStockReasonRef = useRef<string | null>(null);

    const [showQuickAddDialog, setShowQuickAddDialog] = useState(false);
    const [quickAddProduct, setQuickAddProduct] = useState<StockDetails | null>(null);
    const [quickAddPrice, setQuickAddPrice] = useState<CartItemPricingType | null>(null);
    const [quickAddPackageScan, setQuickAddPackageScan] = useState<PackageScan | undefined>(undefined);
    // Document units produced by the original scan. Used to keep scannedPackageQuantity
    // consistent when the cashier edits the quantity on the quick-add dialog.
    const [quickAddScanBaseQuantity, setQuickAddScanBaseQuantity] = useState<number | null>(null);
    const [quickAddQuantity, setQuickAddQuantity] = useState<number>(1);

    const quantityInputRef = useRef<HTMLInputElement>(null);
    const priceInputRef = useRef<HTMLInputElement>(null);
    const discountInputRef = useRef<HTMLInputElement>(null);

    const quickAddLineTotal = useMemo(() => {
        if (!quickAddPrice) return 0;
        return Math.max(0, quickAddPrice.priceInclusive * quickAddQuantity);
    }, [quickAddPrice, quickAddQuantity]);

    // When the scanned product is already an NST line in the cart, the quick-add panel
    // must treat it as near-expiry stock: its price is fixed to the discounted amount and
    // no manual price / discount / pricing-type change is allowed.
    const quickAddExistingNstLine = useMemo(() => {
        if (!quickAddProduct) return null;
        return cartItems.find((item) => item.id === quickAddProduct.id && !!item.stockDispositionId) || null;
    }, [quickAddProduct, cartItems]);

    // A quick-add discount is an amount, not a percentage: it can never exceed the line
    // being added, even after the cashier changes the price or quantity.
    useEffect(() => {
        setQuickAddDiscount((previous) =>
            quickAddExistingNstLine ? 0 : clampDiscount(previous, 0, quickAddLineTotal),
        );
    }, [quickAddExistingNstLine, quickAddLineTotal]);

    const { data } = useGetCompanyDefaultSettingsOnesList(true, {
        page: 1,
        limit: 100,
        search: '',
        sortBy: 'createdAt',
        sortOrder: 'DESC',
    });

    // ----------------- Modals Start -----------------

    const [isSerialNumberModalOpen, setIsSerialNumberModalOpen] = useState(false);

    const [selectedDebtor, setSelectedDebtor] = useState<CompanyCreditor | null>(null);
    const [selectedRep, setSelectedRep] = useState<SalesRepresentativeDetails | null>(null);

    const [isInventoryZero, setIsInventoryZero] = useState(false);
    const [supervisorDetails, setSupervisorDetails] = useState<UserDetails | null>(null);

    const [printData, setPrintData] = useState<CashSaleInvoiceType | null>(null);

    const [customerData, setCustomerData] = useState<CashSaleCustomerSchema | null>(null);
    // POS (B2C) customer attached to the sale for loyalty. Optional: an anonymous cash sale
    // is still allowed.
    const [loyaltyCustomer, setLoyaltyCustomer] = useState<B2CCustomerDetails | null>(null);
    // Payment-screen inputs that change the backend checkoutTotals. Keeping them here lets
    // the cart and payment screens read one evaluation instead of re-pricing independently.
    const [loyaltyRedemption, setLoyaltyRedemption] = useState<LoyaltyPointRedemptionDetails | null>(null);
    const [paymentDocumentDiscount, setPaymentDocumentDiscount] = useState(0);

    // Promotions Variables
    const [appliedPromotion, setAppliedPromotion] = useState<AppliedPromotionDetails | null>(null);
    const [appliedPromotionDiscount, setAppliedPromotionDiscount] = useState<number | 0>(0);
    // Bumped when a create is rejected with 409 PROMOTION_MISMATCH so the payment screen
    // re-evaluates the basket before the cashier confirms the sale again.
    const [promotionRefreshToken, setPromotionRefreshToken] = useState(0);
    // The fresh evaluation the 409 body returned (`data.evaluation`). When present it is
    // handed to the payment screen so the cashier confirms against the server's numbers.
    const [promotionRefreshEvaluation, setPromotionRefreshEvaluation] = useState<
        { evaluation: EvaluatePromotionData; nonce: number } | undefined
    >();
    const { mutate: evaluatePromotion } = useEvaluatePromotion();

    // ---------------------------------------------------------------------------
    // Server-authoritative cart pricing.
    //
    // /promotions/evaluate is the ONLY source of line and cart totals. It runs in the
    // parent (not only on the payment screen) so the cart summary, the payment screen and
    // checkout all read the same evaluation. The FE never computes an automatic / promotion
    // discount; it only forwards the cashier's manual line discounts and the rule selection.
    // ---------------------------------------------------------------------------
    const [cartEvaluation, setCartEvaluation] = useState<EvaluatePromotionData | null>(null);
    // Key of the request whose result is currently displayed. Checkout blocks while a newer
    // basket is still being priced so a stale total can never be confirmed.
    const [settledCartEvaluationKey, setSettledCartEvaluationKey] = useState<string | null>(null);
    const [cartRewardLines, setCartRewardLines] = useState<EvaluatePromotionRewardItem[]>([]);
    const [evaluationRefreshNonce, setEvaluationRefreshNonce] = useState(0);
    const cartEvaluateRequestIdRef = useRef(0);
    // Current key is kept in a ref so a response arriving during the next debounce window
    // cannot overwrite the display with numbers for a basket the cashier already changed.
    const cartEvaluateKeyRef = useRef<string>('');
    const rejectedRewardsRef = useRef<RejectedPromotionRewards>({ scope: '', keys: new Set() });
    // AUTO lets the backend pick rules. Selecting/removing an offer switches to MANUAL and
    // sends the exact selected/excluded rule keys back on both evaluate and checkout.
    const [promotionSelection, setPromotionSelection] = useState<PromotionSelection>({
        mode: 'AUTO',
        selectedRuleKeys: [],
        excludedRuleKeys: [],
    });
    // Per-line pricing-matrix results, used to show WHICH line needs a discount override.
    const [discountOverrideLines, setDiscountOverrideLines] = useState<
        Array<{ lineKey: string; description?: string; maxDiscountPercent?: number }>
    >([]);

    // ----------------- Modals End -----------------

    const [formProduct, setFormProduct] = useState<StockDetails | null>(null);
    const [formPrice, setFormPrice] = useState<CartItemPricingType | null>();
    const [formQuantity, setFormQuantity] = useState<number>(1);
    const [formDiscount, setFormDiscount] = useState<number>(0);
    const [formLineComment, setFormLineComment] = useState<string>('');
    const [formComment, setFormComment] = useState<string>('');
    const [formTaxRate, setFormTaxRate] = useState<number>(0);
    const [quickAddDiscount, setQuickAddDiscount] = useState(0);
    const [isCommentFieldFocused, setIsCommentFieldFocused] = useState(false);
    const allowCashSaleNegativeStock =
        data?.data?.rows?.find((item) => item.settingOne?.name === 'ALLOW_CASH_SALE_NEGATIVE_STOCK')?.value === true;

    // The POS_NEGATIVE_STOCK_OVERRIDE security action is fetched once when the POS
    // screen loads. requireReason decides whether the negative-stock override popup
    // also demands a reason, which is sent with the create payload.
    const { data: securityActionsData, isPending: isSecurityActionsPending } = useGetSecurityActions();
    const negativeStockRequireReason = useMemo(() => {
        // Until the action list arrives we cannot know whether a reason is mandatory.
        // Fail safe and ask for one: an unnecessary prompt is a minor annoyance, while
        // omitting the reason is a hard rejection from the create endpoint
        // ("A reason is required for POS_NEGATIVE_STOCK_OVERRIDE.").
        if (isSecurityActionsPending || !securityActionsData) return true;

        return Boolean(
            securityActionsData.data?.find((action) => action.code === NEGATIVE_STOCK_ACTION_CODE)?.requireReason,
        );
    }, [securityActionsData, isSecurityActionsPending]);

    const calculateLineTotal = useCallback(() => {
        if (!formProduct || !formPrice) return 0;

        const price = formPrice.priceInclusive || 0;
        const quantity = Math.max(0, Number(formQuantity) || 0);
        const discountPercent = Math.max(0, Number(formDiscount) || 0);

        const baseAmount = price * quantity;
        const discountAmount = baseAmount * (discountPercent / 100);

        return Math.max(0, baseAmount - discountAmount);
    }, [formProduct, formPrice, formQuantity, formDiscount]);

    const lineTotal = useMemo(() => calculateLineTotal(), [calculateLineTotal]);

    const subtotal = (quickAddExistingNstLine?.unitPrice ?? quickAddPrice?.priceInclusive ?? 0) * quickAddQuantity;

    const finalTotal = Math.max(0, subtotal - (quickAddExistingNstLine ? 0 : quickAddDiscount || 0));

    // useEffect(() => {
    //     if (formProduct === null) {
    //         setFormQuantity(1);
    //         setFormPrice(null);
    //         setFormDiscount(0);
    //         setFormComment('');
    //         setFormTaxRate(0);
    //         setFormLineComment('');
    //     }
    // }, [formProduct]);
    useEffect(() => {
        console.log('formproduct', formProduct);
        if (formProduct === null) {
            setFormQuantity(1);
            setFormPrice(null);
            setFormDiscount(0);
            setFormComment('');
            setFormTaxRate(0);
            setFormLineComment('');
        }
    }, [formProduct]);

    useEffect(() => {
        if (showQuickAddDialog) {
            setTimeout(() => {
                quantityInputRef.current?.focus();
            }, 100);
        }
    }, [showQuickAddDialog]);

    // Local fallback only — used while an evaluation is in flight, offline, or when the
    // basket is empty. It is never sent to the backend as an authoritative total.
    const calculateTotals = useCallback(() => {
        const subTotal = cartItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        const totalDiscount = cartItems.reduce((sum, item) => sum + (item.discount || 0), 0);
        const total = cartItems.reduce((sum, item) => sum + (item.lineTotal || 0), 0);
        return { subTotal, totalDiscount, total };
    }, [cartItems]);

    const { subTotal, totalDiscount, total } = useMemo(() => calculateTotals(), [calculateTotals]);

    // The evaluate request always identifies lines with a stable key so the returned lines
    // can be matched back to cart rows. Only the cashier's manual line discounts are sent —
    // never a computed `discount`, and never an FE-computed line total.
    const cartEvaluateItems = useMemo(
        () => [
            ...(cartItems?.map((item, index) => ({
                lineKey: getCartEvaluateLineKey(item, index),
                companyStockDetailId: item.id,
                quantity: item.quantity,
                ...(item.companyStockPricingId || item.selectedPricing?.id
                    ? { companyStockPricingId: item.companyStockPricingId || item.selectedPricing?.id }
                    : {}),
                ...(item.selectedPricing?.companyStockPricingTypeId
                    ? { companyStockPricingTypeId: item.selectedPricing.companyStockPricingTypeId }
                    : {}),
                ...(item.stockDispositionId
                    ? {
                          stockDispositionId: item.stockDispositionId,
                          stockDispositionVersion: item.stockDispositionVersion,
                      }
                    : {}),
                ...toManualDiscountPayload(item, (item.unitPrice || 0) * item.quantity),
            })) ?? []),
            ...cartRewardLines.map((reward, index) => toEvaluateRewardItem(reward, `line-free-${index + 1}`)),
        ],
        [cartItems, cartRewardLines],
    );

    // Loyalty redemption and payment-level discounts are part of the evaluated basket: the
    // backend folds them into checkoutTotals, so changing either must trigger a fresh call.
    const redeemPoints =
        Number(loyaltyRedemption?.redeemPointsApplied ?? loyaltyRedemption?.redeemPoints ?? 0) || 0;
    const evaluateCustomerId = loyaltyRedemption?.customerId || loyaltyCustomer?.id;

    // Paid-line inputs only (no reward lines). Whenever any of these changes, previously
    // derived free lines may no longer be valid, so they are dropped before re-evaluating.
    const cartPricingInputKey = useMemo(
        () =>
            JSON.stringify({
                items:
                    cartItems?.map((item, index) => ({
                        lineKey: getCartEvaluateLineKey(item, index),
                        id: item.id,
                        quantity: item.quantity,
                        companyStockPricingId: item.companyStockPricingId || item.selectedPricing?.id,
                        companyStockPricingTypeId: item.selectedPricing?.companyStockPricingTypeId,
                        stockDispositionId: item.stockDispositionId,
                        stockDispositionVersion: item.stockDispositionVersion,
                        ...toManualDiscountPayload(item, (item.unitPrice || 0) * item.quantity),
                    })) ?? [],
                unitPrices: cartItems?.map((item) => item.unitPrice) ?? [],
                selection: promotionSelection,
                companyDebtorId: selectedDebtor?.id,
                companyWarehouseId: sellingWarehouseId ?? null,
                customerId: evaluateCustomerId,
                redeemPoints,
                documentDiscountAmount: paymentDocumentDiscount,
                nonce: evaluationRefreshNonce,
            }),
        [
            cartItems,
            promotionSelection,
            selectedDebtor?.id,
            sellingWarehouseId,
            evaluateCustomerId,
            redeemPoints,
            paymentDocumentDiscount,
            evaluationRefreshNonce,
        ],
    );

    useEffect(() => {
        setCartRewardLines((prev) => (prev.length === 0 ? prev : []));
    }, [cartPricingInputKey]);

    const cartEvaluateKey = useMemo(
        () =>
            JSON.stringify({
                inputs: cartPricingInputKey,
                // Reward lines are part of the request, so a change here needs a fresh result
                // too, but they must not feed back into the reward-clearing key above.
                rewardLines: cartRewardLines,
            }),
        [cartPricingInputKey, cartRewardLines],
    );
    useEffect(() => {
        cartEvaluateKeyRef.current = cartEvaluateKey;
    }, [cartEvaluateKey]);
    // The items array is derived from the same inputs as cartEvaluateKey (cart items,
    // manual discounts, selection, debtor/customer and reward lines). Reading it from a
    // ref keeps the effect keyed only by the string, so a new array identity alone cannot
    // re-trigger /promotions/evaluate.
    const cartEvaluateItemsRef = useRef(cartEvaluateItems);
    cartEvaluateItemsRef.current = cartEvaluateItems;
    const isCartEvaluationPending =
        isOnline && !isSaleSubmitted && cartEvaluateItems.length > 0 && settledCartEvaluationKey !== cartEvaluateKey;

    // Debounced evaluation on every cart change: add/remove, quantity, manual discount,
    // promotion selection, or a forced refresh after a 409. Nothing else re-runs it.
    useEffect(() => {
        const items = cartEvaluateItemsRef.current;
        if (!isOnline || isSaleSubmitted || items.length === 0) {
            // Reset without allocating new references, otherwise the reset itself would
            // re-render and re-trigger this effect in a loop on an empty cart.
            setCartEvaluation((prev) => (prev === null ? prev : null));
            setSettledCartEvaluationKey((prev) => (prev === null ? prev : null));
            setCartRewardLines((prev) => (prev.length === 0 ? prev : []));
            return;
        }
        const key = cartEvaluateKey;
        const timer = setTimeout(() => {
            const requestId = ++cartEvaluateRequestIdRef.current;
            void evaluatePromotion(
                {
                    transactionType: 'POS',
                    ...(selectedDebtor?.id ? { companyDebtorId: selectedDebtor.id } : {}),
                    // Company/DC is an explicit null so evaluate and sale agree on the location.
                    companyWarehouseId: sellingWarehouseId ?? null,
                    ...(evaluateCustomerId ? { customerId: evaluateCustomerId } : {}),
                    ...(redeemPoints > 0 ? { redeemPoints } : {}),
                    ...(paymentDocumentDiscount > 0 ? { documentDiscountAmount: paymentDocumentDiscount } : {}),
                    items,
                    promotionSelection,
                },
                {
                    onSuccess: (data: EvaluatePromotionResponse) => {
                        if (
                            isSaleSubmitted ||
                            requestId !== cartEvaluateRequestIdRef.current ||
                            key !== cartEvaluateKeyRef.current
                        )
                            return;
                        const result: EvaluatePromotionData | null = data?.data ?? null;
                        setCartEvaluation(result);
                        setSettledCartEvaluationKey(key);
                        const rejected = rejectedRewardsFor(rejectedRewardsRef, cartPricingInputKey);
                        setCartRewardLines((prev) => mergePromotionRewardItems(prev, result, rejected));
                    },
                    onError: () => {
                        // Do not mark the stale result as settled: checkout must stay blocked
                        // until the live basket has been priced successfully.
                        if (requestId !== cartEvaluateRequestIdRef.current || key !== cartEvaluateKeyRef.current)
                            return;
                        toast.error('Could not confirm promotion pricing. Please try again.');
                    },
                },
            ).catch(() => {
                // The hook already invokes onError; swallow the rethrow to avoid an unhandled
                // promise rejection.
            });
        }, 300);
        return () => clearTimeout(timer);
    }, [
        cartEvaluateKey,
        promotionSelection,
        isOnline,
        isSaleSubmitted,
        selectedDebtor?.id,
        sellingWarehouseId,
        evaluateCustomerId,
        redeemPoints,
        paymentDocumentDiscount,
        evaluatePromotion,
    ]);

    // A 409 PROMOTION_MISMATCH carries the backend's fresh evaluation. Adopt it as the
    // authoritative result and refresh so both the cart and payment screen show it.
    useEffect(() => {
        if (!promotionRefreshEvaluation) return;
        // Keep the cashier's selection: the server priced this basket with that selection,
        // so the confirmation must use the same rules.
        setCartEvaluation(promotionRefreshEvaluation.evaluation);
        setEvaluationRefreshNonce((nonce) => nonce + 1);
    }, [promotionRefreshEvaluation]);

    // Display values: the backend evaluation wins only while it matches the live cart. A
    // quantity change immediately invalidates it (the evaluate request is debounced), so the
    // local cart values must be shown until the fresh response arrives — otherwise the totals
    // keep reflecting the old quantity.
    const freshCartEvaluation = !isCartEvaluationPending ? cartEvaluation : null;
    // checkoutTotals is the backend's all-in calculation. Read each displayed amount from it
    // verbatim; the local cart values are only a fallback while offline or while a fresh
    // evaluation is in flight.
    // Keep the two discount rows separate in every fallback too: `totalDiscount` is the
    // legacy combined value, so using it for both rows would double-count it on screen.
    const fallbackAutomaticDiscount = cartItems.reduce(
        (sum, item) => sum + getAutomaticDiscountAmount(item, (item.unitPrice || 0) * item.quantity),
        0,
    );
    const fallbackManualDiscount = cartItems.reduce(
        (sum, item) => sum + getManualDiscountAmount(item, (item.unitPrice || 0) * item.quantity),
        0,
    );
    const displaySubTotal =
        getCheckoutSubtotal(freshCartEvaluation) ??
        (freshCartEvaluation ? getEvaluationSubtotal(freshCartEvaluation) : subTotal);
    const displayPromotionDiscount =
        getCheckoutPromotionDiscount(freshCartEvaluation) ??
        (freshCartEvaluation ? getEvaluationPromotionDiscount(freshCartEvaluation) : fallbackAutomaticDiscount);
    const displayManualDiscount =
        getCheckoutManualDiscount(freshCartEvaluation) ??
        (freshCartEvaluation ? getEvaluationManualDiscount(freshCartEvaluation) : fallbackManualDiscount);
    const displayDocumentDiscount = getCheckoutDocumentDiscount(freshCartEvaluation) ?? paymentDocumentDiscount;
    const displayLoyaltyDiscount =
        getCheckoutLoyaltyDiscount(freshCartEvaluation) ?? getLoyaltyDiscount(loyaltyRedemption);
    // Reconcile the evaluated payable total with any discounted-stock allocation price the
    // cart already holds. Zero for a normal basket (and when the backend priced it itself).
    const nstDisplayCorrection = useMemo(
        () => getStockDispositionTotalCorrection(freshCartEvaluation, cartItems, getCartEvaluateLineKey),
        [freshCartEvaluation, cartItems],
    );
    const displayTotal =
        getCheckoutPayableTotal(freshCartEvaluation) ??
        (freshCartEvaluation ? getEvaluationSaleTotal(freshCartEvaluation) + nstDisplayCorrection : total);

    // One view per cart row, read from the matching evaluated line. Discounted-stock (NST)
    // lines keep the cart's allocation price; the shared total correction reconciles it with
    // whatever price evaluate echoed for the allocation.
    type CartLineView = {
        unitPrice: number;
        lineSubtotal: number;
        promotionDiscount: number;
        promotionName: string;
        // Engine's discounted unit price, shown in green with the list price struck through.
        promotionalPrice?: number;
        freeQuantity: number;
        // Pieces per pack of the free product (display only; freeQuantity is in packs).
        freePackSize?: number;
        // Name of the free item (when it differs from the qualifying row) and the offer that
        // granted it. Set on the evaluated free rows and shown in the Free column.
        freeDescription: string;
        freePromotionName: string;
        manualDiscount: number;
        discountPercentage: number;
        // Payable line total after promotions and the cashier's manual discount.
        lineTotal: number;
        // Applied promotion(s) this paid line qualified, e.g. the "buy 1" line of a B1G1.
        qualifiesForPromotion?: string;
    };
    const { cartLineViews, cartDisplayRows } = useMemo(() => {
        // Never map a stale evaluation onto a changed cart row: a quantity bump keeps the same
        // lineKey, so the old line's total would otherwise be shown against the new quantity.
        const lines = new Map((freshCartEvaluation?.lines ?? []).map((line) => [line.lineKey, line]));
        const cartLineKeys = new Set(cartItems.map((item, index) => getCartEvaluateLineKey(item, index)));
        const lineName = (line: unknown) => {
            const display = line as EvaluatedLineDisplay;
            return display.promotionName || display.allocations?.find((a) => a.promotionName)?.promotionName || '';
        };
        // Free lines the engine actually applied (isFree, not a cart row). `freeItemOffers`
        // only lists how many MORE free units could still be added, so it is not the
        // applied free quantity and must not be shown as one.
        const evaluatedFreeLines = (freshCartEvaluation?.lines ?? []).filter((line) => {
            const display = line as unknown as EvaluatedLineDisplay;
            return display.isFree && !!line.lineKey && !cartLineKeys.has(line.lineKey);
        });
        // Paid lines that triggered an applied promotion (qualifiedByLineKeys), so the cashier
        // can see which product earned the free item / discount.
        const qualifyingNamesByLineKey = new Map<string, Set<string>>();
        for (const application of (freshCartEvaluation?.applications ??
            []) as unknown as EvaluatedApplicationDisplay[]) {
            for (const allocation of application.allocations ?? []) {
                const name = allocation.promotionName || application.promotionName;
                if (!name) continue;
                for (const key of allocation.qualifiedByLineKeys ?? []) {
                    const names = qualifyingNamesByLineKey.get(key) ?? new Set<string>();
                    names.add(name);
                    qualifyingNamesByLineKey.set(key, names);
                }
            }
        }
        const views = new Map<CashSaleCartItem, CartLineView>(
            cartItems.map((item, index) => {
                const line = lines.get(getCartEvaluateLineKey(item, index));
                if (item.stockDispositionId || !line) {
                    return [
                        item,
                        {
                            unitPrice: item.unitPrice || 0,
                            lineSubtotal: (item.unitPrice || 0) * item.quantity,
                            promotionDiscount: 0,
                            promotionName: '',
                            freeQuantity: 0,
                            freeDescription: '',
                            freePromotionName: '',
                            manualDiscount: getManualDiscountAmount(item, (item.unitPrice || 0) * item.quantity),
                            discountPercentage: item.discountPercentage ?? 0,
                            lineTotal: item.lineTotal || 0,
                        },
                    ];
                }
                const unitPrice = getLineUnitPrice(line);
                const promotionDiscount = getLinePromotionDiscount(line);
                return [
                    item,
                    {
                        unitPrice,
                        lineSubtotal: getLineSubtotal(line),
                        promotionDiscount,
                        promotionName: lineName(line),
                        promotionalPrice:
                            promotionDiscount > 0 && typeof line.finalUnitPrice === 'number'
                                ? line.finalUnitPrice
                                : undefined,
                        // Applied free units are shown on their own free row below.
                        freeQuantity: 0,
                        freeDescription: '',
                        freePromotionName: '',
                        manualDiscount: getLineManualDiscount(line),
                        discountPercentage: line.discountPercentage ?? item.discountPercentage ?? 0,
                        lineTotal: getLineTotalAfterDiscounts(line),
                        qualifiesForPromotion:
                            promotionDiscount > 0
                                ? undefined
                                : [...(qualifyingNamesByLineKey.get(getCartEvaluateLineKey(item, index)) ?? [])].join(
                                      ', ',
                                  ) || undefined,
                    },
                ];
            }),
        );

        // Free rows are identified by lineKey: `line-free-N` is the Nth reward line that was
        // sent, which keeps the configured reward's code, description, pricing and tax even
        // when the engine's line omits them. Never matched by product id, because a paid line
        // and a free line can be the same product.
        const freeRows: CartDisplayRow[] = evaluatedFreeLines.map((line) => {
            const reward = cartRewardLines[getRewardIndexFromLineKey(line.lineKey)];
            const details = getEvaluatedFreeLineDetails(line, reward);
            const productId = details.companyStockDetailId;
            // Same product already on a paid row: only used for its product master data
            // (stock, pack size). The free row's own code / description / IDs win.
            const base = cartItems.find((item) => item.id === productId);
            const packSize = details.packSize ?? (Number(base?.packSize) > 0 ? Number(base?.packSize) : undefined);
            const quantity = details.quantity;
            const unitPrice = details.unitPrice;
            const row = {
                ...(base ?? {}),
                id: productId,
                itemCode: details.itemCode || base?.itemCode,
                description: details.description || base?.description || details.itemCode,
                ...(details.companyStockPricingId ? { companyStockPricingId: details.companyStockPricingId } : {}),
                ...(details.companyTaxRateId !== undefined ? { companyTaxRateId: details.companyTaxRateId } : {}),
                ...(packSize ? { packSize } : {}),
                quantity,
                freeQuantity: quantity,
                unitPrice,
                lineKey: line.lineKey,
                isFree: true,
                isEvaluatedFreeLine: true,
                selectedSerialNumber: undefined,
                lineComment: undefined,
                packageScan: undefined,
                stockDispositionId: undefined,
                manualDiscountAmount: 0,
                discountPercentage: 0,
            } as unknown as CartDisplayRow;
            views.set(row, {
                unitPrice,
                lineSubtotal: unitPrice * quantity,
                promotionDiscount: details.rewardValue,
                promotionName: lineName(line),
                promotionalPrice: typeof line.finalUnitPrice === 'number' ? line.finalUnitPrice : 0,
                freeQuantity: quantity,
                freePackSize: packSize,
                freeDescription: row.description || '',
                freePromotionName: lineName(line),
                manualDiscount: 0,
                discountPercentage: 0,
                lineTotal: details.amountCharged,
            });
            return row;
        });

        return {
            cartLineViews: views,
            // The cart table shows the paid rows followed by the evaluated free rows, so the
            // visible lines add up to checkoutTotals.subtotal / total.
            cartDisplayRows: freeRows.length ? [...cartItems, ...freeRows] : cartItems,
        };
    }, [cartItems, cartRewardLines, freshCartEvaluation]);

    // Applied promotions (backend `applications`) for the cart summary.
    const appliedPromotionSummary = useMemo(
        () =>
            ((freshCartEvaluation?.applications ?? []) as unknown as EvaluatedApplicationDisplay[])
                .filter((application) => Number(application.totalDiscount ?? 0) > 0)
                .map((application, index) => ({
                    key: `${application.promotionId ?? application.ruleType ?? 'rule'}-${index}`,
                    name: application.promotionName || application.promotionTypeCode || 'Promotion',
                    typeCode: application.promotionTypeCode || '',
                    discount: Number(application.totalDiscount ?? 0),
                })),
        [freshCartEvaluation],
    );

    // const handleSelectProductForForm = useCallback(
    //     (product: StockDetails | null, companyStockPrice: CartItemPricingType | null) => {
    //         if (!product || !companyStockPrice) return;
    //         const { priceInclusive, priceExclusive } = companyStockPrice;
    //         const taxRate = ((priceInclusive - priceExclusive) / priceExclusive) * 100;

    //         setFormProduct(product);
    //         setFormQuantity(1);
    //         setFormPrice(companyStockPrice);
    //         setFormTaxRate(taxRate || +'0.00');
    //         setFormDiscount(0);
    //         setFormComment('');
    //         setFormLineComment('');
    //         setScannedBarcode('');
    //     },
    //     [],
    // );

    // const handleSelectProductForForm = useCallback(
    //     (product: StockDetails | null, companyStockPrice: CartItemPricingType | null) => {
    //         if (!product || !companyStockPrice) return;
    //         const { priceInclusive, priceExclusive } = companyStockPrice;
    //         const taxRate = ((priceInclusive - priceExclusive) / priceExclusive) * 100;

    //         setFormProduct(product);
    //         setFormQuantity((prev) => {
    //             // If same product is selected again, keep current quantity
    //             if (formProduct?.id === product.id) {
    //                 return prev || 1;
    //             }
    //             return 1;
    //         });
    //         setFormPrice(companyStockPrice);
    //         setFormTaxRate(taxRate || 0);
    //         setFormDiscount((prevDisc) => {
    //             if (formProduct?.id === product.id) return prevDisc || 0;
    //             return 0;
    //         });
    //         setFormComment((prevComment) => {
    //             if (formProduct?.id === product.id) return prevComment;
    //             return '';
    //         });
    //         setFormLineComment((prevLineComment) => {
    //             if (formProduct?.id === product.id) return prevLineComment;
    //             return '';
    //         });
    //         setScannedBarcode('');
    //     },
    //     [formProduct?.id],
    // );

    const formProductIdRef = useRef<string | null>(null);
    useEffect(() => {
        formProductIdRef.current = formProduct?.id ?? null;
    }, [formProduct]);

    const handleSelectProductForForm = useCallback(
        (product: StockDetails | null, companyStockPrice: CartItemPricingType | null) => {
            if (!product || !companyStockPrice) return;
            console.log('selected:', product, companyStockPrice); // fires once per selection

            const sameProduct = formProductIdRef.current === product.id;
            const { priceInclusive, priceExclusive } = companyStockPrice;
            const taxRate = ((priceInclusive - priceExclusive) / priceExclusive) * 100;

            setFormProduct(product);
            setFormQuantity((prev) => (sameProduct ? prev || 1 : 1));
            setFormPrice(companyStockPrice);
            setFormTaxRate(taxRate || 0);
            setFormDiscount((prev) => (sameProduct ? prev || 0 : 0));
            setFormComment((prev) => (sameProduct ? prev : ''));
            setFormLineComment((prev) => (sameProduct ? prev : ''));
            setScannedBarcode('');
        },
        [],
    );

    const addQuickItemToCart = useCallback(
        (
            product: StockDetails,
            pricing: CartItemPricingType,
            quantity: number = 1,
            discount: number = 0,
            packageScan?: PackageScan,
        ) => {
            const quantityToAdd = Math.max(1, quantity);
            const finalDiscount = Math.max(0, discount);
            const lineKey = buildScanLineKey(product.id, packageScan);

            setCartItems((prevItems) => {
                const existingItemIndex = prevItems.findIndex((item) => {
                    if (item.selectedSerialNumber || item.stockDispositionId) return false;
                    // Package-scan lines only merge with the same barcode; a manual line
                    // only merges with another manual line for the same product.
                    if (item.lineKey) return item.lineKey === lineKey;
                    return !packageScan && item.id === product.id && !item.packageScan;
                });

                if (existingItemIndex > -1) {
                    const existingItem = prevItems[existingItemIndex];

                    const newQuantity = existingItem.quantity + quantityToAdd;

                    // An NST line's price is the fixed discounted amount; a quantity bump
                    // must never re-price the line from the normal pricing-type amount.
                    const baseAmount = existingItem.stockDispositionId
                        ? existingItem.unitPrice * newQuantity
                        : pricing.priceInclusive * newQuantity;

                    const effectiveDiscount =
                        existingItem.stockDispositionId ? 0 : Math.min(finalDiscount, Math.max(0, baseAmount));
                    const updatedItems = [...prevItems];

                    const nextPackageScan =
                        packageScan && existingItem.packageScan?.barcode === packageScan.barcode
                            ? {
                                  ...packageScan,
                                  scannedPackageQuantity:
                                      existingItem.packageScan.scannedPackageQuantity +
                                      packageScan.scannedPackageQuantity,
                              }
                            : (packageScan ?? existingItem.packageScan);

                    updatedItems[existingItemIndex] = {
                        ...existingItem,
                        quantity: newQuantity,
                        discount: effectiveDiscount,
                        lineTotal: Math.max(0, baseAmount - effectiveDiscount),
                        comment: '',
                        lineComment: '',
                        companyStockPricingId: pricing.id,
                        selectedPricing: pricing,
                        lineKey,
                        ...(nextPackageScan ? { packageScan: nextPackageScan } : {}),
                    };

                    return updatedItems;
                }

                const unitPrice = pricing.priceInclusive;
                const baseAmount = unitPrice * quantityToAdd;

                return [
                    ...prevItems,
                    {
                        ...product,
                        quantity: quantityToAdd,
                        discount: 0,
                        unitPrice,
                        lineTotal: baseAmount,
                        comment: '',
                        lineComment: '',
                        companyStockPricingId: pricing.id,
                        selectedPricing: pricing,
                        lineKey,
                        ...(packageScan ? { packageScan } : {}),
                    },
                ];
            });
        },
        [],
    );

    const handleQuickAddFromScan = useCallback(
        (
            product: StockDetails | null,
            pricing: CartItemPricingType | null,
            scannedBaseQuantity = 1,
            packageScan?: PackageScan,
        ) => {
            if (!product || !pricing) return;

            const quantityToAdd = Math.max(1, Number(scannedBaseQuantity) || 1);

            console.log('Fast Mode:', fastScanMode);
            console.log('Session:', barcodeSessionActive);

            if (barcodeSessionActive && fastScanMode) {
                addQuickItemToCart(product, pricing, quantityToAdd, 0, packageScan);

                setScannedBarcode('');

                return;
            }

            const { priceInclusive, priceExclusive } = pricing;
            const taxRate = ((priceInclusive - priceExclusive) / priceExclusive) * 100;

            setQuickAddProduct(product);
            setQuickAddPrice(pricing);
            setQuickAddQuantity(quantityToAdd);
            setQuickAddPackageScan(packageScan);
            setQuickAddScanBaseQuantity(packageScan ? quantityToAdd : null);
            setShowQuickAddDialog(true);

            // Clear normal form to avoid conflict
            setFormProduct(null);
            setFormPrice(null);
            setScannedBarcode('');
        },
        [fastScanMode, barcodeSessionActive],
    );

    // const handleConfirmQuickAdd = useCallback(() => {
    //     if (!quickAddProduct || !quickAddPrice) return;

    //     const quantityToAdd = Math.max(1, quickAddQuantity);
    //     const finalDiscount = 0; // Default in quick add

    //     setCartItems((prevItems) => {
    //         const existingItemIndex = prevItems.findIndex(
    //             (item) => item.id === quickAddProduct.id && !item.selectedSerialNumber
    //         );

    //         if (existingItemIndex > -1) {
    //             const existingItem = prevItems[existingItemIndex];
    //             const newQuantity = existingItem.quantity + quantityToAdd;
    //             const baseAmount = quickAddPrice.priceInclusive * newQuantity;
    //             const newLineTotal = baseAmount - finalDiscount;

    //             const updatedItems = [...prevItems];
    //             updatedItems[existingItemIndex] = {
    //                 ...existingItem,
    //                 quantity: newQuantity,
    //                 discount: finalDiscount,
    //                 lineTotal: newLineTotal,
    //                 unitPrice: quickAddPrice.priceInclusive,
    //                 comment: '',
    //                 lineComment: '',
    //                 companyStockPricingId: quickAddPrice.id,
    //                 selectedPricing: quickAddPrice,
    //             };
    //             return updatedItems;
    //         }

    //         // New item - Exact same shape as original handleAddProductToCart
    //         const baseAmount = quickAddPrice.priceInclusive * quantityToAdd;

    //         return [
    //             ...prevItems,
    //             {
    //                 ...quickAddProduct,
    //                 quantity: quantityToAdd,
    //                 discount: finalDiscount,
    //                 unitPrice: quickAddPrice.priceInclusive,
    //                 lineTotal: baseAmount - finalDiscount,
    //                 comment: '',
    //                 lineComment: '',
    //                 companyStockPricingId: quickAddPrice.id,
    //                 selectedPricing: quickAddPrice,
    //             },
    //         ];
    //     });

    //     toast.success(`${quickAddProduct.description} added to cart`);
    //     setShowQuickAddDialog(false);
    //     setQuickAddProduct(null);
    //     setQuickAddPrice(null);
    // }, [quickAddProduct, quickAddPrice, quickAddQuantity]);

    const handleConfirmQuickAdd = useCallback(() => {
        if (!quickAddProduct || !quickAddPrice) return;

        // A manual / matrix discount is not allowed on an already-selected NST line.
        // If the cashier changed the scanned document quantity, keep the scan count
        // consistent; when it no longer maps to whole packages, send a manual line
        // without scan metadata instead of posting a mismatched conversion.
        let effectivePackageScan = quickAddPackageScan;
        if (quickAddPackageScan && quickAddScanBaseQuantity) {
            const unitsPerPackage = quickAddScanBaseQuantity / quickAddPackageScan.scannedPackageQuantity;
            const scanCount = unitsPerPackage > 0 ? quickAddQuantity / unitsPerPackage : 0;
            if (Number.isInteger(scanCount) && scanCount > 0) {
                effectivePackageScan = {
                    ...quickAddPackageScan,
                    scannedPackageQuantity: scanCount,
                };
            } else {
                effectivePackageScan = undefined;
                toast.warning(
                    'The changed quantity no longer matches a whole package. The line was added without scan metadata.',
                );
            }
        }

        addQuickItemToCart(
            quickAddProduct,
            quickAddPrice,
            quickAddQuantity,
            quickAddExistingNstLine ? 0 : quickAddDiscount,
            effectivePackageScan,
        );

        if (!barcodeSessionActive) {
            setBarcodeSessionActive(true);
        }

        console.log('Session Started');
        console.log('Fast Mode:', fastScanMode);

        setShowQuickAddDialog(false);
        setQuickAddProduct(null);
        setQuickAddPrice(null);
        setQuickAddPackageScan(undefined);
        setQuickAddScanBaseQuantity(null);
        setQuickAddDiscount(0);
    }, [
        quickAddProduct,
        quickAddPrice,
        quickAddQuantity,
        quickAddPackageScan,
        quickAddScanBaseQuantity,
        quickAddExistingNstLine,
        addQuickItemToCart,
        quickAddDiscount,
    ]);

    // const handleAddProductToCart = useCallback(async () => {
    //     if (!formProduct || !formPrice) {
    //         toast.error('Please select a product first by clicking the Stock Code input.');
    //         return;
    //     }

    //     const quantityToAdd = Math.max(1, formQuantity);

    //     const existingItem = cartItems.find((item) => item.id === formProduct.id && !item.selectedSerialNumber);

    //     const totalQuantity = existingItem ? existingItem.quantity + quantityToAdd : quantityToAdd;

    //     // if (formProduct.hasSerialNumber) {
    //     //     setIsSerialNumberModalOpen(true);
    //     // } else {

    //     // let discountAmount = 0;
    //     const discountPercent = Math.max(0, Number(formDiscount) || 0);

    //     if (!isCompanyDebtor && isOnline) {
    //         try {
    //             setIsLoading(true);

    //             const result = await getApplicableDiscount({
    //                 isApplicableForCashSale: true,
    //                 companyStockDetailId: formProduct.id,
    //                 quantity: totalQuantity,
    //             });

    //             const discountPercent = result?.data?.discountPercent || 0;
    //             const baseAmount = formPrice.priceInclusive * totalQuantity;
    //             // discountAmount = baseAmount * (discountPercent / 100);

    //             if (discountAmount) {
    //                 toast.success(
    //                     `A discount of ${currencySymbol} ${discountAmount.toFixed(2)} has been applied to ${formProduct.description}.`,
    //                 );
    //             }
    //         } finally {
    //             setIsLoading(false);
    //         }
    //     }

    //     setCartItems((prevItems) => {
    //         const existingItemIndex = prevItems.findIndex(
    //             (item) => item.id === formProduct.id && !item.selectedSerialNumber,
    //         );

    //         if (existingItemIndex > -1) {
    //             const updatedItems = [...prevItems];
    //             const existingItem = updatedItems[existingItemIndex];

    //             if (existingItem.quantity === formProduct.stockOnHand && !supervisorDetails) {
    //                 toast.error('Max limit reached');
    //                 return prevItems;
    //             }

    //             const newQuantity = existingItem.quantity + quantityToAdd;
    //             const baseAmount = existingItem.unitPrice * newQuantity;
    //             const finalDiscount = discountAmount || existingItem.discount + formDiscount;
    //             const newLineTotal = baseAmount - finalDiscount;

    //             updatedItems[existingItemIndex] = {
    //                 ...existingItem,
    //                 quantity: newQuantity,
    //                 discount: finalDiscount,
    //                 lineTotal: newLineTotal,
    //                 comment: formComment,
    //                 lineComment: formLineComment,
    //                 companyStockPricingId: existingItem?.selectedPricing?.id || '',
    //                 selectedPricing: existingItem?.selectedPricing,
    //             };

    //             return updatedItems;
    //         }

    //         const baseAmount = formPrice.priceInclusive * quantityToAdd;
    //         const finalDiscount = baseAmount * (discountPercent / 100);

    //         return [
    //             ...prevItems,
    //             {
    //                 ...formProduct,
    //                 quantity: quantityToAdd,
    //                 discount: finalDiscount,
    //                 unitPrice: formPrice.priceInclusive,
    //                 lineTotal: baseAmount - finalDiscount,
    //                 comment: formComment,
    //                 lineComment: formLineComment,
    //                 companyStockPricingId: formPrice?.id,
    //                 selectedPricing: formPrice,
    //             },
    //         ];
    //     });

    //     setFormProduct(null);

    //     // }
    // }, [formProduct, formPrice, formQuantity, formDiscount, formComment, formLineComment]);
    const handleAddProductToCart = useCallback(async () => {
        if (!formProduct || !formPrice) {
            toast.error('Please select a product first by clicking the Stock Code input.');
            return;
        }

        const quantityToAdd = Math.max(1, formQuantity);

        // Quantity-wise / automatic discounts are priced only by /promotions/evaluate. The FE
        // stores just the cashier's manual discount and never computes a promotion amount.
        const manualDiscountPercent = Math.max(0, Number(formDiscount) || 0);

        setCartItems((prevItems) => {
            const existingItemIndex = prevItems.findIndex(
                (item) => item.id === formProduct.id && !item.selectedSerialNumber && !item.packageScan,
            );

            if (existingItemIndex > -1) {
                const updatedItems = [...prevItems];
                const existingItem = updatedItems[existingItemIndex];

                if (
                    existingItem.quantity === (formProduct.availableStock ?? formProduct.stockOnHand) &&
                    !supervisorDetails
                ) {
                    toast.error('Max limit reached');
                    return prevItems;
                }

                const newQuantity = existingItem.quantity + quantityToAdd;
                const baseAmount = existingItem.unitPrice * newQuantity;

                // The manual percentage entered on the add form replaces an existing manual
                // value; when it is empty, keep the line's stored manual discount.
                const nextManual =
                    !existingItem.stockDispositionId && manualDiscountPercent > 0
                        ? {
                              mode: 'PERCENT' as const,
                              amount: 0,
                              percentage: clampDiscount(manualDiscountPercent, 0, 100),
                          }
                        : getManualDiscountValue(existingItem);
                const manualAmount = existingItem.stockDispositionId
                    ? 0
                    : nextManual.mode === 'PERCENT'
                      ? (baseAmount * nextManual.percentage) / 100
                      : clampDiscount(nextManual.amount, 0, baseAmount);
                // Only the cashier's manual discount is stored locally; the backend adds the
                // promotion result when it evaluates this line.
                const finalDiscount = existingItem.stockDispositionId ? 0 : Math.min(baseAmount, manualAmount);

                updatedItems[existingItemIndex] = {
                    ...existingItem,
                    quantity: newQuantity,
                    discount: roundDiscount(finalDiscount),
                    manualDiscountType: existingItem.stockDispositionId ? 'AMOUNT' : nextManual.mode,
                    manualDiscountAmount:
                        existingItem.stockDispositionId || nextManual.mode === 'PERCENT'
                            ? 0
                            : roundDiscount(manualAmount),
                    discountPercentage:
                        existingItem.stockDispositionId || nextManual.mode === 'AMOUNT'
                            ? 0
                            : roundDiscount(nextManual.percentage),
                    lineTotal: roundDiscount(baseAmount - finalDiscount),
                    comment: formComment,
                    lineComment: formLineComment,
                    companyStockPricingId:
                        existingItem.companyStockPricingId || existingItem?.selectedPricing?.id || '',
                    selectedPricing: existingItem?.selectedPricing,
                };

                return updatedItems;
            }

            // New item
            const unitPrice = formPrice.priceInclusive;
            const baseAmount = unitPrice * quantityToAdd;
            const manualPercent = clampDiscount(manualDiscountPercent, 0, 100);
            const manualAmount = (baseAmount * manualPercent) / 100;
            // No FE-computed automatic discount: /promotions/evaluate supplies the total.
            const finalDiscount = Math.min(baseAmount, manualAmount);

            return [
                ...prevItems,
                {
                    ...formProduct,
                    quantity: quantityToAdd,
                    discount: roundDiscount(finalDiscount),
                    manualDiscountType: manualPercent > 0 ? 'PERCENT' : 'AMOUNT',
                    manualDiscountAmount: 0,
                    discountPercentage: roundDiscount(manualPercent),
                    unitPrice,
                    lineTotal: roundDiscount(baseAmount - finalDiscount),
                    comment: formComment,
                    lineComment: formLineComment,
                    companyStockPricingId: formPrice?.id,
                    selectedPricing: formPrice,
                    lineKey: buildScanLineKey(formProduct.id),
                },
            ];
        });

        setFormProduct(null);
    }, [
        formProduct,
        formPrice,
        formQuantity,
        formDiscount,
        formComment,
        formLineComment,
        cartItems,
        isCompanyDebtor,
        isOnline,
        supervisorDetails,
        currencySymbol,
    ]);

    // const handleSelectSerialNumber = useCallback(
    //     (serialNumber: SerialNumber, selectedProductForSerialNumber: Product) => {
    //         if (selectedProductForSerialNumber) {
    //             setCartItems((prevItems) => {
    //                 return [
    //                     ...prevItems,
    //                     {
    //                         ...selectedProductForSerialNumber,
    //                         quantity: 1,
    //                         selectedSerialNumber: serialNumber.serial,
    //                         discount: formDiscount,
    //                         lineTotal: selectedProductForSerialNumber.unitPrice - formDiscount,
    //                         lineComment: formLineComment,
    //                     },
    //                 ];
    //             });
    //             setFormProduct(null);
    //         }
    //     },
    //     [formDiscount, formLineComment],
    // );

    // Barcode Scan

    const [scannedBarcode, setScannedBarcode] = useState<string>('');

    // Adds a brand-new discounted-stock cart line straight from an NST batch label scan
    // ("NST:<id>") or the "Add Discounted Stock" picker. A fresh /get is always performed
    // so the line reflects the latest discounted price, version and remaining quantity.
    const addScannedNSTLine = useCallback(
        async (dispositionId: string) => {
            let disposition: StockDisposition | null = null;
            try {
                const res = await getStockDispositionById({
                    id: dispositionId,
                    // The allocation owner (selling store / Company-DC), never the buyer.
                    ...(nstCompanyDebtorId ? { companyDebtorId: nstCompanyDebtorId } : {}),
                });
                disposition = res?.data || null;
            } catch {
                disposition = null;
            }
            if (!disposition) {
                toast.error('The scanned discounted-stock record could not be found.');
                return;
            }
            if (!isSellableNST(disposition) || (disposition.remainingQuantity ?? 0) <= 0) {
                toast.error(nstNotSellableReason(disposition));
                return;
            }
            const sellerMismatch = nstSellerMismatchReason(disposition, nstSeller);
            if (sellerMismatch) {
                toast.error(sellerMismatch);
                return;
            }
            const detail = disposition.stockDetail || disposition.CompanyStockDetail;
            if (!detail) {
                toast.error('This discounted-stock record is missing its product details.');
                return;
            }
            const unitPrice = disposition.discountedUnitPrice ?? disposition.unitPrice;
            if (unitPrice == null || unitPrice <= 0) {
                toast.error('This discounted-stock record has no sellable price.');
                return;
            }
            const d = disposition;
            const originalUnitPrice = d.originalUnitPrice ?? unitPrice;
            setCartItems((prev) => {
                const existing = prev.find((i) => i.stockDispositionId === dispositionId);
                if (existing) {
                    const nextQty = Math.min(existing.quantity + 1, d.remainingQuantity ?? existing.quantity + 1);
                    return prev.map((i) =>
                        i.stockDispositionId === dispositionId
                            ? { ...i, quantity: nextQty, lineTotal: (i.unitPrice || 0) * nextQty }
                            : i,
                    );
                }
                return [
                    ...prev,
                    {
                        ...detail,
                        quantity: 1,
                        availableStock: d.remainingQuantity ?? 0,
                        stockOnHand: d.remainingQuantity ?? 0,
                        discount: 0,
                        manualDiscountType: 'AMOUNT',
                        manualDiscountAmount: 0,
                        discountPercentage: 0,
                        unitPrice,
                        lineTotal: unitPrice,
                        comment: '',
                        lineComment: '',
                        companyStockPricingId: d.companyStockPricingId || '',
                        companyTaxRateId: d.companyTaxRateId,
                        selectedPricing: {
                            id: d.companyStockPricingId || '',
                            companyStockPricingTypeId: d.companyStockPricingTypeId || '',
                            priceInclusive: unitPrice,
                            priceExclusive: unitPrice,
                            type: { name: 'NST' },
                        },
                        stockDispositionId: d.id,
                        stockDispositionVersion: nstVersion(d),
                        dispositionType: d.dispositionType,
                        originalUnitPrice,
                        dispositionDiscountAmount: Math.max(originalUnitPrice - unitPrice, 0),
                        dispositionBatchNumber: d.batchNumber,
                        dispositionExpiryDate: d.expiryDate,
                        dispositionRemainingQuantity: d.remainingQuantity,
                        dispositionReason: d.reason,
                        dispositionAllowPromotionStacking: nstAllowsPromotionStacking(d),
                    } as CashSaleCartItem,
                ];
            });
            toast.success('Discounted stock added to the sale.');
        },
        [nstCompanyDebtorId, nstSeller],
    );
    useEffect(() => {
        const handleFastModeShortcut = (e: KeyboardEvent) => {
            const target = e.target as HTMLElement;

            const isTyping =
                target instanceof HTMLInputElement ||
                target instanceof HTMLTextAreaElement ||
                target instanceof HTMLSelectElement ||
                target.isContentEditable;

            if (isTyping) return;

            if (e.shiftKey && e.key.toLowerCase() === 'f') {
                e.preventDefault();

                setFastScanMode((prev) => {
                    const next = !prev;

                    toast.success(next ? 'Fast Scan Mode Enabled' : 'Fast Scan Mode Disabled');

                    return next;
                });
            }
        };

        window.addEventListener('keydown', handleFastModeShortcut);

        return () => {
            window.removeEventListener('keydown', handleFastModeShortcut);
        };
    }, []);

    const handleScannedProduct = (barcode: string) => {
        // NST batch labels scan as NST:<stockDispositionId>; resolve the allocation
        // straight into a cart line instead of treating it as a product barcode.
        const nstScanId = parseNSTLabelScan(barcode);
        if (nstScanId) {
            void addScannedNSTLine(nstScanId);
            return;
        }

        if (!barcodeSessionActive) {
            setPendingBarcode(barcode);
            setBarcodeSessionActive(true);
            setShowBarcodeSessionDialog(true);
            setScannedBarcode(String(barcode));
            return;
        }
        setScannedBarcode(String(barcode));
    };

    // On product Selection close
    function onProductSelectionClose() {
        setScannedBarcode('');
    }

    const handleCartQuantityChange = useCallback(
        async (itemId: string, change: number, serialNumber?: string, lineKey?: string) => {
            const targetItem = cartItems.find((item) => lineMatches(item, itemId, serialNumber, lineKey));

            if (!targetItem) return;

            const newQuantity = targetItem.quantity + change;
            if (newQuantity <= 0) return;

            // An NST line can never be bumped past what the allocation still holds.
            let effectiveQuantity = newQuantity;
            if (targetItem.stockDispositionId && targetItem.dispositionRemainingQuantity != null) {
                if (newQuantity > targetItem.dispositionRemainingQuantity) {
                    effectiveQuantity = Math.max(targetItem.dispositionRemainingQuantity, 0);
                    toast.warning(
                        `Only ${effectiveQuantity} remaining on this discounted-stock line. Quantity updated.`,
                    );
                }
            }

            // Keep a scan-derived line's scannedPackageQuantity consistent with its
            // document quantity. When the new quantity is not a whole multiple of the
            // original package size, the line becomes a plain manual line.
            let nextPackageScan = targetItem.packageScan;
            if (
                targetItem.packageScan &&
                effectiveQuantity !== targetItem.quantity &&
                targetItem.packageScan.scannedPackageQuantity > 0
            ) {
                const unitsPerPackage = targetItem.quantity / targetItem.packageScan.scannedPackageQuantity;
                const scanCount = unitsPerPackage > 0 ? effectiveQuantity / unitsPerPackage : 0;
                if (Number.isInteger(scanCount) && scanCount > 0) {
                    nextPackageScan = {
                        ...targetItem.packageScan,
                        scannedPackageQuantity: scanCount,
                    };
                } else {
                    nextPackageScan = undefined;
                    toast.warning(
                        'The changed quantity no longer matches whole packages. This line is now a manual line.',
                    );
                }
            }

            const baseLineAmount = (targetItem.unitPrice || 0) * effectiveQuantity;
            const hasManual = hasManualDiscount(targetItem);
            // Only the cashier's manual discount is tracked locally. A quantity change alone
            // triggers a fresh /promotions/evaluate, which prices any promotion discount.
            const manualAmount = targetItem.stockDispositionId
                ? 0
                : hasManual
                  ? getManualDiscountAmount(targetItem, baseLineAmount)
                  : 0;
            const discountAmount = targetItem.stockDispositionId ? 0 : Math.min(baseLineAmount, manualAmount);

            setCartItems(
                (prevItems) =>
                    prevItems
                        .map((item) => {
                            const isMatch = lineMatches(item, itemId, serialNumber, lineKey);

                            if (!isMatch) return item;

                            // A near-expiry line is already discounted; never stack another.
                            // For normal lines the value above already reflects the stored
                            // manual discount (amount stays fixed, percentage is recalculated).
                            const finalDiscount = item.stockDispositionId ? 0 : discountAmount;

                            const newLineTotal = (item?.unitPrice || 0) * effectiveQuantity - finalDiscount;

                            return withClampedLineDiscount(
                                {
                                    ...item,
                                    quantity: effectiveQuantity,
                                    discount: finalDiscount,
                                    lineTotal: newLineTotal,
                                    packageScan: nextPackageScan,
                                },
                                baseLineAmount,
                            );
                        })
                        .filter(Boolean) as CashSaleCartItem[],
            );
        },
        [cartItems],
    );

    const handleRemoveFromCart = useCallback((itemId: string, serialNumber?: string, lineKey?: string) => {
        setCartItems((prevItems) => {
            return prevItems.filter((item) => {
                return !lineMatches(item, itemId, serialNumber, lineKey);
            });
        });
    }, []);

    const handleUpdateLineManualDiscount = useCallback(
        (
            itemId: string,
            value: Parameters<typeof withManualDiscount<CashSaleCartItem>>[1],
            selectedSerialNumber?: string,
            lineKey?: string,
        ) => {
            setCartItems((prevItems) =>
                prevItems.map((item) => {
                    const isMatch = lineMatches(item, itemId, selectedSerialNumber, lineKey);
                    if (!isMatch || item.stockDispositionId) return item;
                    return withManualDiscount(item, value, (item.unitPrice || 0) * item.quantity);
                }),
            );
        },
        [],
    );

    // Pricing matrix override helpers (mirrors Account Sales). A line counts as an
    // override when a manual discount was applied or the unit price differs from
    // the configured price; quantity changes are covered because they auto-discount.
    const generateSecurityReference = (): string => {
        return `POS-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    };
    const isItemDiscounted = useCallback((item: CashSaleCartItem) => {
        // An NST line's discount is backend-authorised; it never counts as an override.
        if (item.stockDispositionId) return false;
        if (item.isDiscountOverride || item.discountOverride) return true;
        return (item.discount || 0) > 0 || (item.dispositionDiscountAmount || 0) > 0;
    }, []);
    const isItemPriceOverridden = useCallback((item: CashSaleCartItem) => {
        // An NST line's unit price is the fixed discounted price; never an override.
        if (item.stockDispositionId) return false;
        if (item.isPriceOverride || item.priceOverride) return true;
        const basePrice = item.selectedPricing?.priceInclusive;
        if (basePrice == null) return false;
        return Math.abs((item.unitPrice || 0) - basePrice) > 0.001;
    }, []);

    // Resolve is needed when the cart carries a discount or a changed price. The evaluated
    // total discount (backend) replaces the old FE `item.discount` heuristic.
    const hasPricingOverride = useMemo(() => {
        const evaluatedDiscount = cartEvaluation ? getEvaluationTotalDiscount(cartEvaluation) : 0;
        const hasDocumentDiscount = evaluatedDiscount > 0 || Number(appliedPromotionDiscount || 0) > 0;
        const hasLineOverride = cartItems.some(
            (item) =>
                isItemDiscounted(item) ||
                isItemPriceOverridden(item) ||
                (item.manualDiscountAmount || 0) > 0 ||
                (item.discountPercentage || 0) > 0,
        );
        return hasDocumentDiscount || hasLineOverride;
    }, [cartItems, cartEvaluation, appliedPromotionDiscount, isItemDiscounted, isItemPriceOverridden]);

    // Same item list evaluate/checkout price: paid cart lines plus the free reward lines,
    // all carrying the identical lineKey so the resolve response can be matched precisely.
    const pricingResolveItems = useMemo(
        () => [
            ...cartItems.map((item, index) => ({
                lineKey: getCartEvaluateLineKey(item, index),
                companyStockDetailId: item.id,
                ...(item.companyStockPricingId || item.selectedPricing?.id
                    ? { companyStockPricingId: item.companyStockPricingId || item.selectedPricing?.id }
                    : {}),
                ...(item.selectedPricing?.companyStockPricingTypeId
                    ? { companyStockPricingTypeId: item.selectedPricing.companyStockPricingTypeId }
                    : {}),
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                ...(item.description ? { description: item.description } : {}),
                ...toManualDiscountPayload(item, (item.unitPrice || 0) * item.quantity),
                ...(item.selectedPricing?.priceInclusive != null
                    ? { originalUnitPrice: item.selectedPricing.priceInclusive }
                    : {}),
                isDiscountOverride: isItemDiscounted(item),
                isPriceOverride: isItemPriceOverridden(item),
                ...(item.stockDispositionId
                    ? {
                          stockDispositionId: item.stockDispositionId,
                          stockDispositionVersion: item.stockDispositionVersion,
                      }
                    : {}),
                ...(item.packageScan ? { packageScan: item.packageScan } : {}),
            })),
            ...cartRewardLines.map((reward, index) => ({
                lineKey: `line-free-${index + 1}`,
                companyStockDetailId: reward.companyStockDetailId,
                ...(reward.companyStockPricingId ? { companyStockPricingId: reward.companyStockPricingId } : {}),
                ...(reward.companyStockPricingTypeId
                    ? { companyStockPricingTypeId: reward.companyStockPricingTypeId }
                    : {}),
                ...(reward.description ? { description: reward.description } : {}),
                quantity: 0,
                freeQuantity: reward.freeQuantity,
                isFree: true,
                unitPrice: reward.unitPrice || 0,
            })),
        ],
        [cartItems, cartRewardLines, isItemDiscounted, isItemPriceOverridden],
    );

    const checkPricingOverride = useCallback(
        async (documentDiscount = 0) => {
            // Only include header/document discount here. Item manual discounts are sent on
            // line items; adding evaluated total discount would double-count them.
            const docDiscount = Math.max(0, Number(documentDiscount || 0));
            const hasLineOverride = cartItems.some(
                (item) =>
                    isItemDiscounted(item) ||
                    isItemPriceOverridden(item) ||
                    (item.manualDiscountAmount || 0) > 0 ||
                    (item.discountPercentage || 0) > 0,
            );
            if (!cartItems.length || (!hasLineOverride && docDiscount <= 0)) {
                hasDiscountOverrideRef.current = false;
                setHasDiscountOverride(false);
                setDiscountOverrideLines([]);
                return false;
            }
            try {
                // Send the same items as evaluate: lineKey, manual discount fields, no FE-calculated
                // `discount`. The backend applies the pricing matrix against these exact lines.
                const response = await pricingMatrixMutation.mutateAsync({
                    transactionType: 'POS',
                    ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
                    ...(cartEvaluation ? { promotionApplications: cartEvaluation.applications ?? [] } : {}),
                    discountAmount: docDiscount,
                    items: pricingResolveItems,
                });
                const required = (response?.requiredActions || []).includes('POS_DISCOUNT_OVERRIDE');
                const lineResults = response?.items ?? [];
                const resolveIndexByKey = new Map(
                    pricingResolveItems.map((item, index) => [item.lineKey, index] as const),
                );
                setDiscountOverrideLines(
                    lineResults
                        .map((result, index) => ({ result, index }))
                        .filter(({ result }) => Boolean(result.overrideRequired))
                        .map(({ result, index }) => {
                            const matchedIndex = result.lineKey ? resolveIndexByKey.get(result.lineKey) : undefined;
                            const itemIndex = matchedIndex ?? index;
                            const resolveItem = pricingResolveItems[itemIndex];
                            const directMax =
                                typeof result.maxDiscountPercent === 'number' ? result.maxDiscountPercent : undefined;
                            return {
                                lineKey: result.lineKey || resolveItem?.lineKey || `line-${itemIndex + 1}`,
                                description: result.description || resolveItem?.description,
                                maxDiscountPercent:
                                    directMax ?? result.rule?.maxDiscountPercent ?? result.allowedDiscountPercent,
                            };
                        }),
                );
                hasDiscountOverrideRef.current = required;
                setHasDiscountOverride(required);
                return required;
            } catch {
                hasDiscountOverrideRef.current = false;
                setHasDiscountOverride(false);
                setDiscountOverrideLines([]);
                return false;
            }
        },
        [
            cartItems,
            cartEvaluation,
            selectedDebtor,
            pricingMatrixMutation,
            pricingResolveItems,
            isItemDiscounted,
            isItemPriceOverridden,
        ],
    );

    // Debounced re-resolve while the cashier edits lines — only when the cart
    // actually carries a discount or price override, so a plain cart never hits
    // the resolve endpoint.
    useEffect(() => {
        if (!cartItems.length || !hasPricingOverride) {
            hasDiscountOverrideRef.current = false;
            setHasDiscountOverride(false);
            return;
        }
        const timer = setTimeout(() => {
            void checkPricingOverride();
        }, 600);
        return () => clearTimeout(timer);
    }, [cartItems, hasPricingOverride, appliedPromotionDiscount]);

    const handleAcceptPayment = useCallback(async () => {
        if (cartItems.length === 0) {
            toast.error('Cart is empty. Please add products before accepting payment.');
            return;
        }

        // Refresh the pricing-matrix override state so the reason /
        // securityRequestReference decision in the payment payload is up to date.
        await checkPricingOverride();

        // Till session gate: checkout is blocked until the cashier has an assigned
        // till with an opened session. Offline queue/session handling is not
        // implemented as a separate flow, so the same rule applies regardless of
        // connectivity. The stored (localStorage-persisted) session is checked
        // first so an already-open session never re-prompts the Open Till dialog;
        // a fetched-but-closed session from the server falls through to the prompt.
        if (isOnline) {
            // Ticket 356: online, the server's till/shift status decides. A shift owned by
            // another login (e.g. the EXE) or an unconfirmed status never asks for a float.
            if (tillGate.status === 'checking') {
                toast.info('Checking till status. Please wait.');
                return;
            }
            if (tillGate.status === 'in-use' || tillGate.status === 'error') {
                toast.error(tillGate.message || 'Could not check the till status.');
                return;
            }
            if (tillGate.status === 'closed') {
                setShowOpenTillDialog(true);
                return;
            }
        } else {
            const storeSession = useTillSessionState.getState().tillSession;
            const sessionKnown = activeTillSessionQuery.isFetched && !activeTillSessionQuery.isError;
            const hasOpenTillSession =
                (isTillSessionActive(storeSession) && storeSession.companyId === selectedCompanyId) ||
                (sessionKnown &&
                    isTillSessionActive(activeTillSession) &&
                    activeTillSession.companyId === selectedCompanyId);
            if (!hasOpenTillSession) {
                setShowOpenTillDialog(true);
                return;
            }
        }

        // Cash Sale payments are always collected on the till; they are never
        // routed to the Cash Office Payment Collection screen.
        setShowPaymentScreen(true);
    }, [
        cartItems.length,
        activeTillSessionQuery.isFetched,
        activeTillSessionQuery.isError,
        activeTillSession,
        selectedCompanyId,
        checkPricingOverride,
        isOnline,
        tillGate.status,
        tillGate.message,
    ]);

    // Set when the Open Till dialog succeeds during a checkout; the checkout continues
    // once the re-fetched till/shift status reports this login's till as open.
    const resumeCheckoutAfterOpenRef = useRef(false);
    useEffect(() => {
        if (!resumeCheckoutAfterOpenRef.current) return;
        if (currentShiftQuery.isFetching || activeTillSessionQuery.isFetching) return;
        if (tillGate.status === 'checking') return;
        resumeCheckoutAfterOpenRef.current = false;
        if (tillGate.status === 'own') void handleAcceptPayment();
    }, [tillGate.status, currentShiftQuery.isFetching, activeTillSessionQuery.isFetching, handleAcceptPayment]);

    const handleResetAllSaleState = useCallback(() => {
        setCartItems([]);
        nstBlocksPromotionsRef.current = false;
        setFormProduct(null);
        setSelectedDebtor(null);
        setSelectedRep(null);
        setShowPaymentScreen(false);
        setPrintData(null);
        setCustomerData(null);
        setLoyaltyCustomer(null);
        setLoyaltyRedemption(null);
        loyaltySaleIdRef.current = null;
        setPaymentDocumentDiscount(0);
        setSupervisorDetails(null);
        setAppliedPromotion(null);
        setAppliedPromotionDiscount(0);
        // Promotion state is per-sale. Invalidate any in-flight evaluation and clear the
        // selection/evaluation/reward lines so a MANUAL rule choice cannot leak into the
        // next basket.
        cartEvaluateRequestIdRef.current += 1;
        setPromotionRefreshToken(0);
        setPromotionRefreshEvaluation(undefined);
        setCartEvaluation(null);
        setSettledCartEvaluationKey(null);
        setCartRewardLines([]);
        setPromotionSelection({ mode: 'AUTO', selectedRuleKeys: [], excludedRuleKeys: [] });
        setEvaluationRefreshNonce((nonce) => nonce + 1);
        setDiscountOverrideLines([]);
        setBarcodeSessionActive(false);
        setFastScanMode(false);
        hasDiscountOverrideRef.current = false;
        setHasDiscountOverride(false);
        overrideReasonRef.current = null;
        clearReason();
        negativeStockOverrideRef.current = false;
        negativeStockReasonRef.current = null;
        securityRequestReferenceRef.current = null;
        nstBlocksPromotionsRef.current = false;
        setNstPickerLine(null);
        setIsSaleSubmitted(false);
    }, []);

    const getAppliedDiscountObj = (data: CashSalesDetails) => ({
        id: data.voucherId ? data.voucherId : data.couponId ? data.couponId : '',
        type: data.voucherId ? data.Voucher?.type : data.couponId ? data.Coupon?.type : '',
        value: data?.voucherId ? data.voucherAmount || 0 : data?.couponId ? data?.couponAmount || 0 : 0,
        description: data.voucherId ? data.Voucher?.description : data.couponId ? data.Coupon?.description : '',
    });

    // Recovery for the backend's discounted-stock rejections. The price-changed case
    // reloads the allocation into the basket (updated price, version, remaining) and
    // returns the cashier to the basket WITHOUT auto-retrying: the sale only goes
    // through once the cashier confirms the new total on the payment screen. Other
    // cases refresh or remove lines; a promotion-blocking rule drops the promotion.
    const handleDispositionSaleError = useCallback(
        (error: unknown) => {
            const kind = matchDispositionSaleError(error);
            if (!kind) return null;
            if (kind === 'PROMOTION') {
                setAppliedPromotion(null);
                setAppliedPromotionDiscount(0);
                toast.error('Discounted stock in this sale does not allow promotions. The promotion was removed.');
                return kind;
            }
            const refresh = async () => {
                const nstLines = cartItems.filter((item) => item.stockDispositionId);
                for (const line of nstLines) {
                    try {
                        const res = await getStockDispositionById({
                            id: line.stockDispositionId as string,
                            ...(nstCompanyDebtorId ? { companyDebtorId: nstCompanyDebtorId } : {}),
                        });
                        const d = res?.data;
                        if (!d) continue;
                        if (
                            !isSellableNST(d) ||
                            (d.remainingQuantity ?? 0) <= 0 ||
                            nstSellerMismatchReason(d, nstSeller)
                        ) {
                            setCartItems((prev) => prev.filter((i) => i.stockDispositionId !== d.id));
                            toast.error(
                                kind === 'UNAVAILABLE'
                                    ? 'A discounted-stock item is no longer available and was removed.'
                                    : 'A discounted-stock item has changed and is no longer sellable; it was removed.',
                            );
                            continue;
                        }
                        const price = d.discountedUnitPrice ?? d.unitPrice;
                        setCartItems((prev) =>
                            prev.map((i) => {
                                if (i.stockDispositionId !== d.id) return i;
                                const qty = Math.min(i.quantity, d.remainingQuantity ?? i.quantity);
                                return {
                                    ...i,
                                    stockDispositionVersion: nstVersion(d),
                                    unitPrice: price ?? i.unitPrice,
                                    lineTotal: (price ?? i.unitPrice) * qty,
                                    quantity: qty,
                                    dispositionRemainingQuantity: d.remainingQuantity,
                                };
                            }),
                        );
                    } catch {
                        // Keep the line as-is; the next attempt re-validates.
                    }
                }
                toast.error(
                    kind === 'PRICE'
                        ? 'The discounted-stock price has changed. Review the updated total and confirm the sale again.'
                        : 'A discounted-stock item changed. Review the sale before confirming again.',
                );
            };
            void refresh();
            return kind;
        },
        [cartItems, nstCompanyDebtorId, nstSeller],
    );

    const handlePaymentSuccess = useCallback(
        async (
            paymentArgs: PaymentSuccessType,
            approvedTokens: CashSaleApprovalTokens = {},
            // Held across the 428 retry so the resubmitted request carries the same
            // securityRequestReference the server first saw.
            securityReferenceRef?: string,
            // The exact payload of the first attempt, replayed on retry.
            retainedPayload?: CashSaleCreateSchema,
        ) => {
            const {
                netAmountToPay,
                changeDue,
                selectedPaymentMethod,
                bankAccountNumber,
                chequeReference,
                cardNumber,
                cardExpiryDate,
                manualDiscount,
                documentDiscountAmount: documentDiscountFromPayment,
                appliedDiscount,
                loyaltyPointRes,
                isSplitPayment,
                payments,
                promotionEvaluation,
                promotionSelection,
            } = paymentArgs;
            const selectedPromotion = appliedPromotion?.promotion;

            // The evaluate endpoint prices the whole basket server-side. When the payment
            // screen supplied its result, that is the promotion discount that was charged and
            // its free-item offers are the reward lines that must be recorded on the order.
            const evaluationPromotionDiscount = promotionEvaluation
                ? getEvaluationPromotionDiscount(promotionEvaluation)
                : 0;
            // Manual line discounts are item-level and must not be sent as a header discount.
            // Header discountAmount is only an additional document/invoice discount.
            const documentDiscountAmount = Math.max(
                0,
                Number(documentDiscountFromPayment ?? manualDiscount ?? 0),
            );
            const evaluationPromotion = promotionEvaluation?.freeItemOffers?.[0];
            // The payment screen evaluated the basket WITH its free lines, so it hands back
            // the exact reward rows that were priced. Fall back to the evaluation's offers
            // when an older caller did not supply them.
            const evaluatedRewardItems: EvaluatePromotionRewardItem[] = paymentArgs.promotionRewardLines?.length
                ? paymentArgs.promotionRewardLines
                : promotionEvaluation
                  ? (promotionEvaluation.freeItemOffers ?? []).flatMap((offer) =>
                        offer.rewardItems.filter((reward) => reward.isFree || (reward.freeQuantity || 0) > 0),
                    )
                  : [];
            const rewardLines: CashSaleCreateSchema['items'] = evaluatedRewardItems.map((reward, index) => ({
                lineKey: `line-free-${index + 1}`,
                companyStockDetailId: reward.companyStockDetailId,
                companyStockPricingId: reward.companyStockPricingId || '',
                companyTaxRateId: reward.companyTaxRateId,
                ...(reward.description ? { description: reward.description } : {}),
                quantity: 0,
                freeQuantity: reward.freeQuantity,
                isFree: true,
                unitPrice: reward.unitPrice,
                // No FE-calculated discount: the backend prices the free line from the evaluate result.
                lineTotal: 0,
            }));
            const effectivePromotionDiscount = promotionEvaluation
                ? evaluationPromotionDiscount
                : Number(appliedPromotionDiscount) || 0;
            const effectivePromotionId = evaluationPromotion?.promotionId || selectedPromotion?.id;
            const effectivePromotionName =
                evaluationPromotion?.promotionName || selectedPromotion?.promotionDescription;
            // Applied rule keys + confirmation totals the server returned. Sent verbatim when
            // the engine already provides it, otherwise assembled from the evaluation.
            const clientPromotion = buildClientPromotion(promotionEvaluation);

            // Overlay the server-evaluated price onto each cart line (matched by lineKey) so
            // every downstream value — checkout line totals, totalPrice and the printed /
            // offline lines — uses the evaluated lineTotal, discount and unit price rather
            // than the client-side estimate. The create payload keeps evaluate's pre-manual
            // `lineTotal` because the manual discount travels in its own fields.
            const evaluationLineByKey = new Map((promotionEvaluation?.lines ?? []).map((line) => [line.lineKey, line]));
            const effectiveCartItems = cartItems.map((item, index) => {
                // A discounted-stock line keeps the cart's allocation price. Evaluate is sent
                // the allocation id/version, but the cashier confirmed the allocation price on
                // this line, so the shared correction reconciles the totals instead.
                if (item.stockDispositionId)
                    return {
                        ...item,
                        lineSubtotal: (item.unitPrice || 0) * item.quantity,
                        lineTotal: item.lineTotal,
                    };
                const lineKey = getCartEvaluateLineKey(item, index);
                const line = evaluationLineByKey.get(lineKey);
                if (!line) return item;
                const isPromotionalPrice = line.promotionTypeCode === 'SP' || line.promotionTypeCode === 'BMF';
                return {
                    ...item,
                    lineKey,
                    companyStockPricingId: line.companyStockPricingId || item.companyStockPricingId,
                    unitPrice: getLineUnitPrice(line),
                    // Subtotal stays gross (before promotion/discount); lineTotal is
                    // evaluate's post-promotion, pre-manual total posted with the manual
                    // discount fields. Display uses `lineTotalAfterDiscounts` instead.
                    lineSubtotal: getLineSubtotal(line),
                    discount: getLinePromotionDiscount(line),
                    lineTotal: getLineTotalBeforeManualDiscount(line),
                    ...(isPromotionalPrice && typeof line.finalUnitPrice === 'number'
                        ? { promotionalPrice: line.finalUnitPrice }
                        : {}),
                };
            });
            // Reconcile the backend payable total with any discounted-stock allocation price
            // the cart holds. The correction is 0 when the backend already priced it, so a
            // normal basket always posts the exact evaluated total.
            const nstEvalCorrection = getStockDispositionTotalCorrection(
                promotionEvaluation,
                cartItems,
                getCartEvaluateLineKey,
            );
            // The create API must receive the same amount shown as Amount to Pay. The backend
            // checkoutTotals already includes NST prices, promotions, volume/manual discounts,
            // document discounts and loyalty, so pass it through verbatim as totalPrice.
            const evaluatedTotalPrice =
                getCheckoutPayableTotal(promotionEvaluation) ??
                (promotionEvaluation ? getEvaluationSaleTotal(promotionEvaluation) + nstEvalCorrection : total);

            // Refresh every selected allocation before checkout. The list data on screen
            // can be stale, so the quantity and sellability are re-read from the API and
            // the sale is blocked here if anything changed.
            const nstLines = cartItems.filter((item) => !!item.stockDispositionId);
            if (nstLines.length) {
                setIsLoading(true);
                try {
                    const checks = await verifyNSTLinesForCheckout(
                        nstLines.map((item) => ({
                            stockDispositionId: item.stockDispositionId,
                            // The allocation owner (selling store / Company-DC), never the buyer.
                            companyDebtorId: nstCompanyDebtorId || undefined,
                            productId: item.id,
                            quantity: item.quantity,
                        })),
                        nstSeller,
                    );
                    const failed = checks.find((c) => !c.ok);
                    if (failed) {
                        const line = nstLines.find((i) => i.stockDispositionId === failed.id);
                        toast.error(
                            `${line?.description || 'Item'}: ${failed.message || 'Near-expiry allocation is no longer valid.'}`,
                        );
                        return;
                    }
                } finally {
                    setIsLoading(false);
                }
            }

            // Before creating the sale, re-check the pricing matrix (including any
            // payment-time / promotion / loyalty / voucher / coupon discount). When the
            // resolve flags POS_DISCOUNT_OVERRIDE the cashier must type an override
            // reason, which is sent with the create request (mirrors Account Sales).
            // This is skipped on the approval retry — the reason was already captured.
            const isApprovalRetry = Object.keys(approvedTokens).length > 0;
            if (!isApprovalRetry) {
                // checkPricingOverride expects a header/document discount. Item manual discounts
                // are carried on line items and must not be folded into this value.
                const documentDiscount = Math.max(0, Number(manualDiscount || 0));
                const required = await checkPricingOverride(documentDiscount);
                if (required && !overrideReasonRef.current) {
                    const enteredReason = await askReason();
                    if (!enteredReason) {
                        toast.error('Sale cancelled: an override reason is required.');
                        return;
                    }
                    overrideReasonRef.current = enteredReason;
                }

                // Negative stock: the cart quantity is greater than the available stock.
                // The cashier decides whether to proceed. A reason is demanded only when
                // the POS_NEGATIVE_STOCK_OVERRIDE action is configured requireReason: true.
                // Skipped on an approval retry because it was already confirmed.
                const negativeStockLines = getNegativeStockLines(cartItems);
                if (negativeStockLines.length) {
                    const result = await askNegativeStockOverride(
                        negativeStockLines.map((item) => ({
                            id: item.id,
                            name: item.description || item.itemCode || 'Item',
                            quantity: item.quantity,
                            available: getCartLineStock(item),
                        })),
                        negativeStockRequireReason,
                    );

                    if (!result?.proceed) {
                        toast.error('Sale cancelled: negative stock override was not accepted.');
                        return;
                    }

                    negativeStockOverrideRef.current = true;
                    negativeStockReasonRef.current = result.reason || null;
                } else {
                    negativeStockOverrideRef.current = false;
                    negativeStockReasonRef.current = null;
                }
            }

            // Build the payload from the current cart. On a 428 retry we ignore this and
            // replay the retained first-attempt payload instead, so items, quantities,
            // terminal, store, customer, payments and securityRequestReference stay
            // byte-identical even if the cashier edits the cart behind the dialog.
            const livePayload: CashSaleCreateSchema = {
                ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
                // Same selling location as /promotions/evaluate (NST allocations are bound to it).
                companyWarehouseId: sellingWarehouseId ?? null,
                warehouseId: sellingWarehouseId ?? null,
                // Loyalty earning is automatic from the selected holder. Send only the
                // customer id; the backend finds that holder's one active card and
                // membership and posts the earned points. A sale that used the Loyalty
                // popup also sends its card number (see redeemPoints below).
                ...(loyaltyCustomer?.id || loyaltyPointRes?.customerId
                    ? { customerId: loyaltyCustomer?.id || loyaltyPointRes?.customerId }
                    : {}),
                ...(suspendedSaleId ? { suspendedSaleId } : {}),
                totalPrice: evaluatedTotalPrice,
                ...(payments && payments.length > 0
                    ? {
                          payments: payments.map((payment) => ({
                              tenderTypeId: payment.tenderTypeId,
                              tenderType: payment.tenderType,
                              amount: payment.amount,
                              remarks: payment.remarks,
                          })),
                      }
                    : {
                          tenderTypeId: selectedPaymentMethod?.id,
                          tenderType: selectedPaymentMethod?.type,
                          tenderValue: netAmountToPay,
                      }),
                ...(loyaltyPointRes
                    ? {
                          // Issue 368: the card number and a stable sale id travel with a
                          // loyalty sale so the backend debits the prepared allowance once.
                          id: (loyaltySaleIdRef.current ??= generateUUIDForData()),
                          ...(loyaltyPointRes.loyaltyCardNumber
                              ? { loyaltyCardNumber: loyaltyPointRes.loyaltyCardNumber }
                              : {}),
                          redeemPoints: Number(
                              loyaltyPointRes?.redeemPointsApplied ?? loyaltyPointRes?.redeemPoints ?? 0,
                          ),
                          loyaltyDiscountAmount: getLoyaltyDiscount(loyaltyPointRes),
                      }
                    : {}),
                timezone: moment.tz.guess(),
                ...(documentDiscountAmount > 0 ? { discountAmount: documentDiscountAmount } : { discountAmount: 0 }),
                ...(manualDiscount ? { manualDiscount } : {}),
                ...(isSplitPayment
                    ? {
                          ...(changeDue ? { changeDue } : {}),
                      }
                    : selectedPaymentMethod?.type === TENDER_TYPES?.CASH
                      ? {
                            ...(changeDue ? { changeDue } : {}),
                        }
                      : selectedPaymentMethod?.type === TENDER_TYPES?.CHEQUE
                        ? {
                              bankAccountNumber,
                              reference: chequeReference,
                          }
                        : selectedPaymentMethod?.type === TENDER_TYPES?.CREDIT_CARD ||
                            selectedPaymentMethod?.type === TENDER_TYPES?.DEBIT_CARD
                          ? {
                                cardNumber,
                                cardExpiryDate,
                            }
                          : {}),
                ...(appliedDiscount?.type === TENDER_TYPES?.COUPON
                    ? {
                          couponId: appliedDiscount?.id,
                          couponAmount: appliedDiscount.value,
                      }
                    : appliedDiscount?.type === TENDER_TYPES?.VOUCHER
                      ? {
                            voucherId: appliedDiscount?.id,
                            voucherAmount: appliedDiscount.value,
                        }
                      : {}),
                items: [
                    ...effectiveCartItems.flatMap((item, index) => {
                        const promotionType = appliedPromotion?.promotion?.CompanyStockPromotionType?.code;

                        const baseItem = {
                            // Same line identity used in /promotions/evaluate so the backend can
                            // match the posted line to its evaluated result.
                            lineKey: getCartEvaluateLineKey(item, index),
                            companyStockDetailId: item.id,
                            // A scanned/NST line carries its own pricing record; the normal
                            // line always has selectedPricing. Guard both so a standalone
                            // discounted-stock line never dereferences a missing picker.
                            companyStockPricingId: item.companyStockPricingId || item.selectedPricing?.id || '',
                            companyTaxRateId: item.companyTaxRateId,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            ...(item.promotionalPrice ? { promotionalPrice: item.promotionalPrice } : {}),
                            lineTotal: item.lineTotal,
                            // The FE never sends an automatic / promotion discount. Only the
                            // cashier's manual line discount is forwarded; the backend prices
                            // the promotion from the same evaluate result shown on screen.
                            ...toManualDiscountPayload(item, (item.unitPrice || 0) * item.quantity),
                            comment: item.comment,
                            lineComment: item.lineComment,
                            // Backlog 3013: the scan line posts the exact barcode
                            // conversion the cashier scanned. Free lines must not carry
                            // it because free quantities keep product-unit meaning.
                            ...(item.packageScan ? { packageScan: item.packageScan } : {}),
                            ...(item.stockDispositionId
                                ? {
                                      stockDispositionId: item.stockDispositionId,
                                      stockDispositionVersion: item.stockDispositionVersion,
                                      // A discounted-stock line must name the exact pricing type it
                                      // was allocated against, otherwise the backend re-prices it.
                                      ...(() => {
                                          const pricingTypeId = item.selectedPricing?.companyStockPricingTypeId;
                                          return pricingTypeId ? { companyStockPricingTypeId: pricingTypeId } : {};
                                      })(),
                                  }
                                : {}),
                        };

                        // The evaluate endpoint already returns the reward lines for the whole
                        // basket, so the legacy same-line B1G1 expansion is skipped when an
                        // evaluation is present to avoid double-counting the free item.
                        if (
                            !promotionEvaluation &&
                            selectedPromotion &&
                            promotionType === 'B1G1' &&
                            item.freeQuantity
                        ) {
                            return [
                                baseItem,
                                {
                                    ...baseItem,
                                    packageScan: undefined,
                                    freeQuantity: item.freeQuantity,
                                    quantity: 0,
                                    isFree: true,
                                },
                            ];
                        }

                        return [baseItem];
                    }),
                    ...rewardLines,
                ],
                ...(customerData ? { customer: customerData } : {}),
                ...(selectedRep ? { representativeId: selectedRep?.id } : {}),
                ...(supervisorDetails ? { approvedById: supervisorDetails?.id } : {}),
                ...(effectivePromotionId || effectivePromotionDiscount
                    ? {
                          ...(effectivePromotionId ? { promotionId: effectivePromotionId } : {}),
                          ...(effectivePromotionName ? { promotionName: effectivePromotionName } : {}),
                          promotionDiscountAmount: effectivePromotionDiscount,
                      }
                    : {}),
                ...(clientPromotion ? { clientPromotion } : {}),
                // Only echo the selection when the basket was actually evaluated, so the
                // create endpoint confirms against the same rule set the client priced with.
                ...(promotionEvaluation && promotionSelection ? { promotionSelection } : {}),
            } as unknown as CashSaleCreateSchema;

            // Retry replays the original request and only swaps in the granted tokens.
            const payload: CashSaleCreateSchema = {
                ...(retainedPayload || livePayload),
                ...(Object.keys(approvedTokens).length > 0
                    ? { approvalTokens: approvedTokens as CashSaleCreateSchema['approvalTokens'] }
                    : {}),
            };

            // When the pricing matrix flagged a discount / price override, send the
            // cashier's reason plus a security request reference so the server can run
            // its approval flow (returns 428 when a token is still missing). The
            // reference is generated once and reused on retry so the server can tie the
            // granted approval back to the original request.
            const resolvedSecurityReference =
                securityReferenceRef || securityRequestReferenceRef.current || generateSecurityReference();
            securityRequestReferenceRef.current = resolvedSecurityReference;

            // Discount override -> the cashier's reason + a security request reference.
            // Negative stock override -> negativeStockOverride: true, plus the reason
            // when the action is configured requireReason: true. A negative-stock
            // override is its own security action, so it also carries a reference.
            // Both can apply to one sale, so the reasons are combined rather than
            // overwriting each other.
            const overrideReasons = [
                negativeStockReasonRef.current,
                hasDiscountOverrideRef.current ? overrideReasonRef.current || 'Discount override requested' : null,
            ].filter((value): value is string => Boolean(value));

            const payloadWithOverride = {
                ...payload,
                ...(negativeStockOverrideRef.current ? { negativeStockOverride: true } : {}),
                ...(overrideReasons.length ? { reason: overrideReasons.join(' | ') } : {}),
                ...(hasDiscountOverrideRef.current || negativeStockOverrideRef.current
                    ? { securityRequestReference: resolvedSecurityReference }
                    : {}),
            };

            // The sale is being submitted: from here on the payment screen must not call the
            // promotion evaluate API again (it would otherwise re-run when the screen
            // remounts around the create request, because the cart is still populated).
            setIsSaleSubmitted(true);

            createCashSales(payloadWithOverride, {
                onSuccess: async (data) => {
                    if (data.success) {
                        if (isOnline) {
                            const resData = data.data;
                            setPrintData({
                                cashSales: resData,
                                cartItems: resData.PosCashSaleOrderItems,
                                paymentMethod: resData?.PosTenderType || '',
                                debtor: resData?.PosDebtor || null,
                                appliedDiscount: getAppliedDiscountObj(resData),
                                invoiceDate: resData?.createdAt,
                            });
                            // Earning is server-side now: show the points popup and refresh
                            // the balance/history only when the backend applied it. The sale
                            // document id above is unchanged and is still used for retries.
                            handleLoyaltySaleSummary(queryClient, resData?.loyaltySummary);
                        } else {
                            setPrintData({
                                cashSales: payload,
                                debtor: selectedDebtor,
                                cartItems: effectiveCartItems.map((item) => {
                                    const {
                                        quantity,
                                        discount,
                                        unitPrice,
                                        freeQuantity,
                                        isFree,
                                        promotionalPrice,
                                        comment,
                                        lineComment,
                                        lineTotal,
                                        selectedPricing,
                                        companyStockPricingId,
                                        ...product
                                    } = item;
                                    return {
                                        quantity: quantity,
                                        companyStockPricingId,
                                        discount: discount,
                                        unitPrice: item.unitPrice,
                                        ...(selectedPromotion ? { freeQuantity, isFree, promotionalPrice } : {}),
                                        lineTotal,
                                        comment,
                                        lineComment,
                                        selectedPricing,
                                        CompanyStockDetail: product,
                                    };
                                }),
                                paymentMethod: selectedPaymentMethod,
                                appliedDiscount,
                                invoiceDate: new Date().toISOString(),
                            });

                            // Saving data to indexedDB

                            const offlineCashSalesData = (await getDBData(
                                getIDBKey(apiUrls.cashSales),
                            )) as GetCashSaleResponse;

                            const offlineCashSale: CashSalesDetails = {
                                ...payload,
                                ...(selectedDebtor ? { PosDebtor: selectedDebtor } : {}),
                                id: generateUUIDForData(),
                                PosTenderType: selectedPaymentMethod,
                                PosCashSaleOrderItems: effectiveCartItems.map((item) => {
                                    const {
                                        quantity,
                                        discount,
                                        unitPrice,
                                        comment,
                                        lineComment,
                                        lineTotal,
                                        selectedPricing,
                                        companyStockPricingId,
                                        freeQuantity,
                                        isFree,
                                        promotionalPrice,
                                        ...product
                                    } = item;
                                    // Client-only scan bookkeeping must not leak into the
                                    // product record stored for the offline invoice.
                                    delete product.packageScan;
                                    delete product.lineKey;
                                    return {
                                        companyStockPricingId,
                                        quantity: quantity,
                                        discount: discount,
                                        unitPrice: item.unitPrice,
                                        ...(selectedPromotion ? { freeQuantity, isFree, promotionalPrice } : {}),
                                        lineTotal,
                                        comment,
                                        lineComment,
                                        selectedPricing,
                                        CompanyStockDetail: product,
                                    };
                                }),
                                invoiceDate: new Date().toISOString(),
                                createdAt: new Date().toISOString(),
                                notSynced: true,
                                Voucher: selectedPaymentMethod,
                                Coupon: selectedPaymentMethod,
                                ...(selectedRep ? { representativeId: selectedRep?.id } : {}),
                                ...(selectedRep ? { SalesRepresentative: selectedRep } : {}),
                            };

                            const updateOfflineCashSalesData: GetCashSaleResponse = {
                                success: true,
                                message: 'Cash Sale created successfully',
                                data: {
                                    rows: [offlineCashSale, ...offlineCashSalesData.data.rows],
                                    count: offlineCashSalesData?.data?.count + 1,
                                },
                            };

                            await setDBData(getIDBKey(apiUrls.cashSales), updateOfflineCashSalesData);
                            queryClient.setQueryData([getIDBKey(apiUrls.cashSales), false], updateOfflineCashSalesData);

                            // Stock Update
                            const offlineStockDetailsData = (await getDBData(
                                getIDBKey(apiUrls.stocks),
                            )) as CompanyStockDetailsListResponse;

                            const updatedStockDetailsData: CompanyStockDetailsListResponse = {
                                ...offlineStockDetailsData,
                                data: {
                                    count: offlineStockDetailsData?.data?.count,
                                    rows: offlineStockDetailsData?.data?.rows?.map((row) => {
                                        // A product can appear on several lines (different package
                                        // barcodes), so offline stock decrements by the total.
                                        const orderedQuantity = (payload.items || [])
                                            .filter((item) => item.companyStockDetailId === row.id)
                                            .reduce((sum, item) => sum + item.quantity, 0);
                                        if (orderedQuantity > 0)
                                            return {
                                                ...row,
                                                stockOnHand: row.stockOnHand - orderedQuantity,
                                                availableStock:
                                                    (row.availableStock ?? row.stockOnHand) - orderedQuantity,
                                            };
                                        else return row;
                                    }),
                                },
                            };

                            await setDBData(getIDBKey(apiUrls.stocks), updatedStockDetailsData);
                            queryClient.setQueryData([getIDBKey(apiUrls.stocks), false], updatedStockDetailsData);
                        }

                        // NST sold stock refreshes: allocations with zero remaining drop
                        // out of the management screens, candidate lists and pickers.
                        if (isOnline && payload?.items?.some((item) => item.stockDispositionId)) {
                            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.stockDisposition)] });
                        }

                        toast.success('Payment confirmed! Sale successful.');

                        if (isOnline) {
                            const session = useTillSessionState.getState().tillSession;
                            if (session?.tillId && session.companyId === selectedCompanyId) {
                                getTillBalanceStatus(session.tillId)
                                    .then((res) => {
                                        const balance = res?.data;
                                        if (balance?.isAboveThreshold) {
                                            toast.warning(
                                                `Till balance is above the safe threshold (Safe drop required). Excess: ${currencySymbol}${Number(
                                                    balance.excess || 0,
                                                ).toLocaleString(undefined, {
                                                    minimumFractionDigits: 2,
                                                    maximumFractionDigits: 2,
                                                })}`,
                                            );
                                        } else if (balance?.message) {
                                            toast.warning(balance.message);
                                        }
                                    })
                                    .catch(() => {
                                        // Balance status is a non-blocking safety check.
                                    });
                            }
                        }
                    } else {
                        // The sale was not created; allow the payment screen to evaluate again.
                        setIsSaleSubmitted(false);
                        loyaltySaleIdRef.current = null;
                        toast.error('Cash sales creation failed');
                    }
                },
                onError: (error) => {
                    // The sale was not created (428 approval, discounted-stock rejection or
                    // any other failure); allow the payment screen to evaluate again.
                    setIsSaleSubmitted(false);
                    // Keep the sale id when the outcome is uncertain (timeout, lost response,
                    // server error, approval) so the retry is the same sale; drop it after a
                    // definitive rejection so an edited basket is a new request.
                    if (!isUncertainSaleFailure(error)) loyaltySaleIdRef.current = null;

                    const dispositionHandled = handleDispositionSaleError(error);
                    if (dispositionHandled) return;

                    // The server rejected a stale promotion / volume-discount confirmation.
                    // Refresh the evaluation so the cashier confirms against the current
                    // basket instead of resubmitting a mismatched payload. The 409 body may
                    // carry the fresh evaluation directly (`data.evaluation`); when it does
                    // that is applied, otherwise the payment screen re-evaluates.
                    if (isPromotionMismatchError(error)) {
                        setPromotionRefreshToken((token) => token + 1);
                        const refreshed = getPromotionMismatchEvaluation(error);
                        if (refreshed) {
                            setPromotionRefreshEvaluation({ evaluation: refreshed, nonce: Date.now() });
                        }
                        toast.info(
                            'The promotion changed while you were paying. The basket has been re-evaluated — please confirm the sale again.',
                        );
                        return;
                    }

                    const approvalInfo = isApprovalRequiredError(error);
                    if (approvalInfo) {
                        // Remember the exact payload and any tokens already granted, so a
                        // second 428 (a different action) does not lose the first token and
                        // the retry always replays the identical request.
                        pendingApprovalRef.current = {
                            args: paymentArgs,
                            approvedTokens: { ...approvedTokens },
                            payload: payloadWithOverride,
                            securityReference: resolvedSecurityReference,
                        };
                        setApproval({
                            ...approvalInfo,
                            actionLabel:
                                approvalInfo.actionCode === NEGATIVE_STOCK_ACTION_CODE
                                    ? 'Negative Stock Override'
                                    : 'Create Cash Sale',
                        });
                    } else {
                        // @ts-ignore
                        toast.error(error?.response?.data?.message || 'Internal Server Error!');
                    }
                },
            });
        },
        [
            cartItems,
            customerData,
            appliedPromotion,
            appliedPromotionDiscount,
            total,
            selectedDebtor,
            checkPricingOverride,
            handleDispositionSaleError,
            askReason,
            askNegativeStockOverride,
            negativeStockRequireReason,
            nstCompanyDebtorId,
            nstSeller,
            sellingWarehouseId,
        ],
    );

    const handleCashSaleApproved = useCallback(
        (token: string, tokens?: Record<string, string>) => {
            const meta = pendingApprovalRef.current;
            if (!meta) {
                closeApproval();
                return;
            }
            closeApproval();

            // The dialog approves every approvalRequestId in the 428 and returns an
            // actionCode -> approvalToken map. Fall back to the action code the 428
            // reported, then to the single scalar token, so a token is never sent
            // under the wrong action key.
            const actionCode = approval?.actionCode;
            const nextTokens: CashSaleApprovalTokens = { ...meta.approvedTokens };

            if (tokens && Object.keys(tokens).length) {
                Object.assign(nextTokens, tokens);
            } else if (token) {
                const key =
                    actionCode === NEGATIVE_STOCK_ACTION_CODE || actionCode === DISCOUNT_OVERRIDE_ACTION_CODE
                        ? actionCode
                        : DEFAULT_APPROVAL_ACTION_CODE;
                nextTokens[key] = token;
            }

            if (!Object.keys(nextTokens).length) {
                pendingApprovalRef.current = null;
                toast.error('Approval did not return a token. Sale not completed.');
                return;
            }

            // Keep pendingApprovalRef populated so a second 428 (a different action)
            // can merge into the same token set, and replay the original payload.
            pendingApprovalRef.current = { ...meta, approvedTokens: nextTokens };
            handlePaymentSuccess(
                meta.args,
                nextTokens,
                meta.securityReference || securityRequestReferenceRef.current || undefined,
                meta.payload,
            );
        },
        [handlePaymentSuccess, closeApproval, approval],
    );

    function onCloseInvoice() {
        setPrintData(null);
        handleResetAllSaleState();
    }

    function handleBackFromPaymentScreen() {
        setShowPaymentScreen(false);
        setAppliedPromotion(null);
        setAppliedPromotionDiscount(0);
    }

    // Void Sale

    const [voidSaleReason, setVoidSaleReason] = useState('');

    const handleVoidSale = useCallback(
        (data: { reason: string; representativeId: string }) => {
            const { reason, representativeId } = data;

            const payload: VoidSaleCreateSchema = {
                timezone: moment.tz.guess(),
                reason: voidSaleReason,
                ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
                ...(representativeId ? { representativeId } : {}),
                items: cartItems.map((item) => ({
                    companyStockDetailId: item.id,
                    companyStockPricingId: item.selectedPricing.id,
                    companyTaxRateId: item?.companyTaxRateId,
                    quantity: item.quantity,
                    representaticeId: item.representativeId,
                    unitPrice: item.unitPrice,
                    lineTotal: item.lineTotal,
                    discount: item.discount,
                    comment: item.comment,
                    lineComment: item.lineComment,
                })),
                ...(customerData ? { customer: customerData } : {}),
            };

            createVoidedSale.mutate(payload, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success(`Sale Voided Successfully!`);
                    } else {
                        toast.error('Voiding sale failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
            handleResetAllSaleState();
        },
        [cartItems, customerData, voidSaleReason],
    );

    // Cart Columns
    const cartColumns = useMemo(() => {
        // NST columns only make sense once the basket actually carries a discounted-stock line.
        // A plain sale must not show them at all.
        const hasNstLine = cartItems.some((item) => !!item.stockDispositionId);
        // The old cart showed a Free column only when an evaluated offer granted free items.
        const hasFreeLine = [...cartLineViews.values()].some((view) => view.freeQuantity > 0);

        return [
            {
                key: 'itemCode',
                label: 'Code',
                className: 'w-[80px]',
                render: (item: CashSaleCartItem) => (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <span className="block truncate">
                                    {item.itemCode}
                                    {/* {item.selectedSerialNumber ? `(${item.selectedSerialNumber})` : ''} */}
                                </span>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                                <p>
                                    {item.description}{' '}
                                    {item.selectedSerialNumber ? `(Serial: ${item.selectedSerialNumber})` : ''}
                                </p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                ),
            },
            {
                key: 'description',
                label: 'Description',
                className: 'w-[200px]',
                render: (item: CashSaleCartItem) => (
                    <TooltipProvider>
                        <Tooltip>
                            <TooltipTrigger asChild>
                                <div className="min-w-0">
                                    <span className="block truncate">{item.description}</span>
                                    {item.packageScan && (
                                        <span className="text-muted-foreground block truncate text-[10px]">
                                            Scan: {item.packageScan.barcode} × {item.packageScan.scannedPackageQuantity}
                                        </span>
                                    )}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs">
                                <p>{item.description}</p>
                                {item.packageScan && (
                                    <p className="text-xs">
                                        Barcode: {item.packageScan.barcode} · packages:{' '}
                                        {item.packageScan.scannedPackageQuantity}
                                    </p>
                                )}
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                ),
            },
            // Discounted-stock columns are only rendered while the sale contains an NST line.
            ...(hasNstLine
                ? [
                      {
                          key: 'nstbadge',
                          label: 'NST',
                          className: 'w-[110px]',
                          render: (item: CashSaleCartItem) =>
                              item.stockDispositionId ? (
                                  <TooltipProvider>
                                      <Tooltip>
                                          <TooltipTrigger asChild>
                                              <span className="inline-flex cursor-help items-center rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                                                  {(item.dispositionType || 'NST').replace(/_/g, ' ')}
                                                  {item.dispositionDiscountAmount != null
                                                      ? ` -${currencySymbol}${Number(item.dispositionDiscountAmount).toFixed(2)}`
                                                      : ''}
                                              </span>
                                          </TooltipTrigger>
                                          <TooltipContent className="max-w-xs text-xs">
                                              <div className="space-y-0.5">
                                                  {item.dispositionBatchNumber && (
                                                      <p>Batch: {item.dispositionBatchNumber}</p>
                                                  )}
                                                  {item.dispositionExpiryDate && (
                                                      <p>
                                                          Expiry:{' '}
                                                          {moment(item.dispositionExpiryDate).format('DD MMM, YY')}
                                                      </p>
                                                  )}
                                                  {item.dispositionRemainingQuantity != null && (
                                                      <p>NST remaining: {item.dispositionRemainingQuantity}</p>
                                                  )}
                                                  {item.originalUnitPrice != null && (
                                                      <p>
                                                          Price: {currencySymbol}
                                                          {Number(item.originalUnitPrice).toFixed(2)} → {currencySymbol}
                                                          {Number(item.unitPrice).toFixed(2)}
                                                      </p>
                                                  )}
                                                  {item.dispositionReason && <p>Reason: {item.dispositionReason}</p>}
                                              </div>
                                          </TooltipContent>
                                      </Tooltip>
                                  </TooltipProvider>
                              ) : null,
                      },
                      {
                          key: 'nst',
                          label: 'NST',
                          className: 'w-[90px] text-center',
                          render: (item: CashSaleCartItem) =>
                              showPaymentScreen || isEvaluatedFreeRow(item) ? null : (
                                  <Button
                                      type="button"
                                      variant={item.stockDispositionId ? 'secondary' : 'outline'}
                                      size="sm"
                                      className="h-6 px-2 text-[10px]"
                                      title={
                                          item.stockDispositionId
                                              ? 'Change or remove the near-expiry allocation'
                                              : 'Sell this line at the near-expiry price'
                                      }
                                      onClick={() => setNstPickerLine(item)}
                                  >
                                      {item.stockDispositionId ? 'Change' : 'NST'}
                                  </Button>
                              ),
                      },
                  ]
                : []),
            {
                key: 'quantity',
                label: 'Qty',
                className: 'w-[100px] text-center',
                render: (item: CashSaleCartItem) =>
                    showPaymentScreen || isEvaluatedFreeRow(item) ? (
                        <div className="font-semibold">{item.quantity}</div>
                    ) : (
                        <div className="flex items-center justify-center gap-1">
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-6 w-6 bg-transparent"
                                onClick={() =>
                                    handleCartQuantityChange(item.id, -1, item.selectedSerialNumber, item.lineKey)
                                }
                            >
                                <MinusIcon className="h-3 w-3" />
                                <span className="sr-only">Decrease quantity</span>
                            </Button>
                            <Input
                                type="number"
                                value={item.quantity}
                                readOnly
                                className="h-6 w-10 p-0 text-center text-xs"
                            />
                            <Button
                                variant="outline"
                                size="icon"
                                className="h-6 w-6 bg-transparent"
                                onClick={(e) => {
                                    e.preventDefault();
                                    if (getCartLineStock(item) === item.quantity && !supervisorDetails) {
                                        setIsInventoryZero(true);
                                        toast.error('Max limit reached');
                                    } else {
                                        handleCartQuantityChange(item.id, 1, item.selectedSerialNumber, item.lineKey);
                                    }
                                }}
                            >
                                <PlusIcon className="h-3 w-3" />
                                <span className="sr-only">Increase quantity</span>
                            </Button>
                        </div>
                    ),
            },
            ...(hasFreeLine || (showPaymentScreen && !!appliedPromotion)
                ? [
                      {
                          key: 'freeQuantity',
                          label: 'Free',
                          className: 'w-[100px] text-center font-semibold',
                          render: (item: CashSaleCartItem) => {
                              const view = cartLineViews.get(item);
                              // Keep the legacy applied-promotion free quantity as a fallback
                              // while the evaluated offers are still loading.
                              const freeQuantity =
                                  view?.freeQuantity || (showPaymentScreen ? item.freeQuantity || 0 : 0);
                              if (!freeQuantity) return null;

                              const freeDescription =
                                  view?.freeDescription && view.freeDescription !== item.description
                                      ? view.freeDescription
                                      : '';
                              const promotionName = view?.freePromotionName || '';
                              const title = [freeDescription, promotionName].filter(Boolean).join(' • ');

                              return (
                                  <div className="text-green-700" title={title || undefined}>
                                      {freeQuantity}
                                      {view?.freePackSize && view.freePackSize > 1 ? (
                                          <div className="text-[9px] font-normal">
                                              {freeQuantity === 1 ? 'pack' : 'packs'} · {view.freePackSize} pcs each
                                          </div>
                                      ) : null}
                                      {promotionName ? (
                                          <div className="truncate text-[9px] font-normal">{promotionName}</div>
                                      ) : null}
                                      {freeDescription ? (
                                          <div className="truncate text-[9px] font-normal text-muted-foreground">
                                              {freeDescription}
                                          </div>
                                      ) : null}
                                  </div>
                              );
                          },
                      },
                  ]
                : []),
            {
                key: 'stock',
                label: 'Stock',
                className: 'w-[60px] text-center',
                render: (item: CashSaleCartItem) => {
                    if (isEvaluatedFreeRow(item)) return null;
                    const remainingStock = getCartLineStock(item);
                    return (
                        <div className={`font-semibold ${remainingStock <= 5 ? 'text-red-600' : 'text-green-700'}`}>
                            {remainingStock}
                        </div>
                    );
                },
            },
            {
                key: 'price',
                label: 'Price',
                className: 'w-[80px] text-right',
                render: (item: CashSaleCartItem) => {
                    const view = cartLineViews.get(item);
                    const promotionalPrice = view?.promotionalPrice;
                    return (
                        <div>
                            {promotionalPrice != null ? (
                                <div className="text-green-700">
                                    {currencySymbol} {promotionalPrice.toFixed(2)}
                                </div>
                            ) : null}
                            <div className={promotionalPrice != null ? 'text-gray-500 line-through' : ''}>
                                {currencySymbol} {(view?.unitPrice ?? item.unitPrice ?? 0).toFixed(2)}
                            </div>
                        </div>
                    );
                },
            },
            {
                key: 'discount',
                label: 'Disc.',
                className: 'w-[92px] text-right',
                render: (item: CashSaleCartItem) => {
                    const view = cartLineViews.get(item);
                    // Manual discount input stays exactly as it was: it reflects what the
                    // cashier entered on this cart line and clamps against the local gross.
                    // The evaluate result prices it, but never rewrites the input.
                    const grossAmount = (item.unitPrice || 0) * item.quantity;
                    const promotionDiscount = view?.promotionDiscount ?? 0;

                    // Evaluated free reward line: read-only, no manual discount input.
                    if (isEvaluatedFreeRow(item)) {
                        return (
                            <div className="w-full text-left text-[9px] font-semibold text-green-800">
                                <span className="rounded bg-green-100 px-1.5 py-0.5 text-[10px] text-green-700">
                                    FREE
                                </span>
                                {promotionDiscount > 0 ? (
                                    <div>
                                        -{currencySymbol} {promotionDiscount.toFixed(2)}
                                    </div>
                                ) : null}
                                {view?.promotionName ? <div className="font-normal">{view.promotionName}</div> : null}
                            </div>
                        );
                    }

                    return (
                        <>
                            <ManualDiscountInput
                                mode={item.manualDiscountType ?? 'AMOUNT'}
                                amount={item.manualDiscountAmount ?? 0}
                                percentage={item.discountPercentage ?? 0}
                                grossAmount={grossAmount}
                                currencySymbol={currencySymbol}
                                disabled={!!item.stockDispositionId || showPaymentScreen}
                                onChange={(value) =>
                                    handleUpdateLineManualDiscount(
                                        item.id,
                                        value,
                                        item.selectedSerialNumber,
                                        item.lineKey,
                                    )
                                }
                            />

                            {/* Previous cart style: the backend-priced automatic discount is
                                surfaced as "Auto -R x" and the offer name is shown underneath so
                                the cashier can see exactly which product has which promotion. */}
                            {promotionDiscount > 0 ? (
                                <div className="w-full text-left text-[9px] font-semibold text-green-800">
                                    Auto -{currencySymbol} {promotionDiscount.toFixed(2)}
                                    {view?.promotionName ? (
                                        <div className="font-normal">{view.promotionName}</div>
                                    ) : null}
                                </div>
                            ) : null}

                            {/* Paid line that earned an applied promotion (e.g. the "buy" line of B1G1). */}
                            {promotionDiscount <= 0 && view?.qualifiesForPromotion ? (
                                <div className="w-full text-left text-[9px] font-normal text-green-800">
                                    Qualifies: {view.qualifiesForPromotion}
                                </div>
                            ) : null}
                        </>
                    );
                },
            },
            {
                key: 'lineTotal',
                label: 'Total',
                className: 'w-[80px] text-right font-semibold',
                render: (item: CashSaleCartItem) => {
                    const view = cartLineViews.get(item);
                    const lineSubtotal = view?.lineSubtotal ?? (item.unitPrice || 0) * item.quantity;
                    const lineTotal = view?.lineTotal ?? item.lineTotal ?? 0;
                    const hasDiscount = (view?.promotionDiscount ?? 0) > 0 || (view?.manualDiscount ?? 0) > 0;

                    return (
                        <div>
                            {hasDiscount ? (
                                <div className="text-muted-foreground text-[9px] font-normal line-through">
                                    {currencySymbol} {lineSubtotal.toFixed(2)}
                                </div>
                            ) : null}
                            <div className={hasDiscount ? 'text-green-700' : ''}>
                                {currencySymbol} {lineTotal.toFixed(2)}
                            </div>
                        </div>
                    );
                },
            },
            ...(showPaymentScreen
                ? []
                : [
                      {
                          key: 'delete',
                          label: 'Delete',
                          className: 'w-[60px] text-center',
                          render: (item: CashSaleCartItem) =>
                              isEvaluatedFreeRow(item) ? null : (
                                  <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-6 w-6 text-red-500 hover:text-red-700"
                                      onClick={() =>
                                          handleRemoveFromCart(item.id, item.selectedSerialNumber, item.lineKey)
                                      }
                                  >
                                      <Trash2Icon className="h-4 w-4" />
                                      <span className="sr-only">Remove item</span>
                                  </Button>
                              ),
                      },
                  ]),
        ];
    }, [
        handleCartQuantityChange,
        handleRemoveFromCart,
        handleUpdateLineManualDiscount,
        showPaymentScreen,
        appliedPromotion,
        currencySymbol,
        cartLineViews,
    ]);

    const handleCustomerInfo = (data: CashSaleCustomerSchema) => {
        setCustomerData(data);
    };

    const handleConfirmCreditCharge = (orderNumber: string) => {
        toast.success(`Credit charge Successful for ${selectedDebtor?.name}!`);
        handleResetAllSaleState();
    };

    // Suspended Sales Logic
    const [suspendedSaleId, setSuspendedSaleId] = useState('');

    const handleSuspendPayment = useCallback(
        (customer: SuspendedSaleCustomerSchema) => {
            const payload: SuspendedSaleCreateSchema = {
                timezone: moment.tz.guess(),
                ...(selectedDebtor ? { companyDebtorId: selectedDebtor.id } : {}),
                items: cartItems.map((item) => ({
                    companyStockDetailId: item.id,
                    companyStockPricingId: item.companyStockPricingId || item.selectedPricing?.id || '',
                    companyTaxRateId: item?.companyTaxRateId ?? null,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    lineTotal: item.lineTotal,
                    discount: getAutomaticDiscountAmount(item, (item.unitPrice || 0) * item.quantity),
                    ...toManualDiscountPayload(item, (item.unitPrice || 0) * item.quantity),
                    comment: item.comment,
                    lineComment: item.lineComment,
                })),
                customerName: customer.customerName,
                customerPhoneNumber: customer.customerPhoneNumber,
                representativeId: customer.representativeId,
            };

            createSuspendedSale.mutate(payload, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success(`Cart Suspended Successfully for ${customer.customerName}!`);
                        handleResetAllSaleState();
                    } else {
                        toast.error('Sale suspension failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
            handleResetAllSaleState();
        },
        [cartItems],
    );

    const handleResumeSuspendedSale = (sale: SuspendedSalesDetails) => {
        sale?.PosDebtor && setSelectedDebtor(sale?.PosDebtor);
        setSuspendedSaleId(sale?.id);
        setSelectedRep(sale?.representative);

        const suspendedCart = sale?.companySuspendedSaleItems;
        console.log('suspendedcart', suspendedCart);

        setCartItems(
            suspendedCart?.map((item) => {
                console.log(`Item ${item.id} tax fields:`, {
                    companyTaxRateId: item.companyTaxRateId,
                    taxRateId: item.taxRateId,
                    CompanyStockDetail: item.CompanyStockDetail?.companyTaxRateId,
                });
                const quantity = item?.quantity || 1;
                const unitPrice = item?.unitPrice || 0;
                const hasManualMetadata =
                    item.manualDiscountAmount !== undefined || item.discountPercentage !== undefined;
                const manual = hasManualMetadata
                    ? getManualDiscountValue(item)
                    : { mode: 'AMOUNT' as const, amount: item?.discount || 0, percentage: 0 };
                const manualAmount =
                    manual.mode === 'PERCENT'
                        ? (unitPrice * quantity * manual.percentage) / 100
                        : clampDiscount(manual.amount, 0, unitPrice * quantity);
                const hasManual = manual.mode === 'PERCENT' ? manual.percentage > 0 : manualAmount > 0;
                const grossAmount = unitPrice * quantity;
                const lineDiscount = clampDiscount(
                    hasManual ? manualAmount : item?.discount || 0,
                    0,
                    grossAmount,
                );
                const selectedPricing =
                    item?.selectedPricing ||
                    ({
                        id: item?.companyStockPricingId || '',
                        companyStockPricingTypeId: '',
                        priceInclusive: unitPrice,
                        priceExclusive: unitPrice,
                        type: { name: '' },
                    } as CashSaleCartItem['selectedPricing']);
                return {
                    ...item.CompanyStockDetail,
                    companyStockPricingId: selectedPricing.id || item.companyStockPricingId,
                    companyTaxRateId: item.taxRateId ?? item.companyTaxRateId ?? null,
                    quantity,
                    discount: roundDiscount(lineDiscount),
                    manualDiscountType: manual.mode,
                    manualDiscountAmount:
                        manual.mode === 'PERCENT'
                            ? 0
                            : roundDiscount(clampDiscount(manual.amount, 0, unitPrice * quantity)),
                    discountPercentage:
                        manual.mode === 'PERCENT' ? roundDiscount(clampDiscount(manual.percentage, 0, 100)) : 0,
                    unitPrice,
                    lineTotal: roundDiscount(unitPrice * quantity - lineDiscount),
                    comment: item?.comment,
                    lineComment: item?.lineComment,
                    selectedPricing,
                };
            }),
        );
    };

    // Promotions

    function handleApplyPromotion(appliedPromo: AppliedPromotionDetails) {
        // The backend owns promotion pricing. Selecting an offer only changes the rule
        // selection and forces a fresh /promotions/evaluate; no discount amount is computed
        // here. The key MUST be the one the engine returned in candidates[] — building one
        // from promotionTypeCode (B1G1, SP, ...) makes evaluate reject the request with 400.
        setAppliedPromotion(appliedPromo);
        const ruleKey = getEvaluatedRuleKeyForPromotion(cartEvaluation, appliedPromo?.promotion?.id);
        setPromotionSelection({
            mode: ruleKey ? 'MANUAL' : 'AUTO',
            selectedRuleKeys: ruleKey ? [ruleKey] : [],
            excludedRuleKeys: [],
        });
        setAppliedPromotionDiscount(0);
        setEvaluationRefreshNonce((nonce) => nonce + 1);
    }

    useEffect(() => {
        if (!appliedPromotion) {
            setAppliedPromotionDiscount(0);
            setPromotionSelection({ mode: 'AUTO', selectedRuleKeys: [], excludedRuleKeys: [] });
            setEvaluationRefreshNonce((nonce) => nonce + 1);
        }
    }, [appliedPromotion]);

    // Re-reads the chosen allocation before attaching it to the line. The picker list can
    // be stale, so the line always quotes the backend's latest discountedUnitPrice and
    // version, never the normal pricing-type amount.
    const handleNSTSelect = useCallback(
        async (line: CashSaleCartItem, disposition: StockDisposition) => {
            let fresh = disposition;
            try {
                const res = await getStockDispositionById({
                    id: disposition.id,
                    // The allocation owner (selling store / Company-DC), never the buyer.
                    ...(nstCompanyDebtorId ? { companyDebtorId: nstCompanyDebtorId } : {}),
                });
                if (res?.data) fresh = res.data;
            } catch {
                // Keep the picked row; the pre-checkout re-check still validates it.
            }
            if (!isSellableNST(fresh) || (fresh.remainingQuantity ?? 0) <= 0) {
                toast.error(nstNotSellableReason(fresh));
                return;
            }
            const sellerMismatch = nstSellerMismatchReason(fresh, nstSeller);
            if (sellerMismatch) {
                toast.error(sellerMismatch);
                return;
            }
            const price = fresh.discountedUnitPrice ?? fresh.unitPrice;
            if (price == null || price <= 0) {
                toast.error('This discounted-stock record has no sellable price.');
                return;
            }
            applyDispositionToLine(line, fresh);
        },
        [applyDispositionToLine, nstCompanyDebtorId, nstSeller],
    );

    return (
        <PageLoader isLoading={isPending || isLoading}>
            {/* Loaded only on demand: stockDisposition/list is never called for a normal sale. */}
            <NSTPickerDialog
                open={!!nstPickerLine}
                productId={nstPickerLine?.id}
                productName={nstPickerLine?.description}
                itemCode={nstPickerLine?.itemCode}
                quantity={nstPickerLine?.quantity}
                selectedId={nstPickerLine?.stockDispositionId}
                inventoryScope={nstInventoryScope}
                companyDebtorId={nstCompanyDebtorId}
                warehouseId={sellingWarehouseId}
                onClose={() => setNstPickerLine(null)}
                onSelect={(disposition) => {
                    if (nstPickerLine) void handleNSTSelect(nstPickerLine, disposition);
                    setNstPickerLine(null);
                }}
            />
            <NSTPickerDialog
                open={nstAllOpen}
                all
                quantity={1}
                inventoryScope={nstInventoryScope}
                companyDebtorId={nstCompanyDebtorId}
                warehouseId={sellingWarehouseId}
                onClose={() => setNstAllOpen(false)}
                onSelect={(disposition) => {
                    setNstAllOpen(false);
                    void addScannedNSTLine(disposition.id);
                }}
            />
            <div className="flex w-full gap-4 p-2">
                <div className={`flex ${screenHeight} w-1/2 min-w-0 flex-col rounded-lg bg-white p-4`}>
                    <h2 className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xl font-semibold">
                        <span className="whitespace-nowrap">Tax Invoice (Inclusive)</span>
                        {cartItems?.length === 0 ? (
                            <SuspendedCashSales onResumption={handleResumeSuspendedSale} />
                        ) : (
                            <div className="flex min-w-0 flex-wrap items-center justify-end gap-2">
                                <LoyaltyCustomerSelection
                                    value={loyaltyCustomer?.id}
                                    onChange={setLoyaltyCustomer}
                                    disabled={showPaymentScreen}
                                />
                                <CustomerInfo onSubmit={handleCustomerInfo} />
                                {showPaymentScreen ? null : (
                                    // <VoidSale onClick={handleVoidSale}>
                                    //     <div className="space-y-2">
                                    //         <Label>Reason for Voiding the sale:</Label>
                                    //         <Input
                                    //             placeholder="Enter Reason"
                                    //             value={voidSaleReason}
                                    //             onChange={(e) => setVoidSaleReason(e.target.value)}
                                    //         />
                                    //     </div>
                                    // </VoidSale>
                                    <VoidSale
                                        onClick={handleVoidSale}
                                        defaultRepresentativeId={selectedRep?.id || undefined}
                                    />
                                )}
                            </div>
                        )}
                    </h2>

                    <div className="min-h-0 flex-1 overflow-hidden">
                        <div className="h-full overflow-auto">
                            <ListOnlyTable
                                columns={cartColumns}
                                data={cartDisplayRows}
                                showLineComments={true}
                                lineCommentExtractor={(item) => item.lineComment}
                                showNoDataMessage="Please add items to the cart."
                                staticTable={true}
                            />
                        </div>
                    </div>

                    {hasDiscountOverride && (
                        <div className="px-4 py-2">
                            <span className="text-xs text-amber-600">
                                Approval required: a line discount or price exceeds the allowed limit
                            </span>
                            {discountOverrideLines.length > 0 && (
                                <ul className="mt-1 list-disc pl-4 text-[11px] text-amber-600">
                                    {discountOverrideLines.map((line) => (
                                        <li key={line.lineKey}>
                                            {line.description || `Line ${line.lineKey}`}
                                            {line.maxDiscountPercent != null
                                                ? ` — max ${line.maxDiscountPercent}%`
                                                : ''}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    )}

                    <div className="mt-4 shrink-0 border-t pt-4">
                        {/* Wraps onto a second row on narrow screens instead of overflowing. */}
                        <div className="flex w-full flex-wrap items-center gap-2">
                            {canChooseSellingWarehouse && (
                                <Select
                                    value={chosenSellingWarehouseId || COMPANY_DC_LOCATION}
                                    onValueChange={(value) =>
                                        setChosenSellingWarehouseId(value === COMPANY_DC_LOCATION ? null : value)
                                    }
                                    disabled={showPaymentScreen}
                                >
                                    <SelectTrigger
                                        className="h-9 w-44 shrink-0 text-xs"
                                        title="Selling location: discounted stock and promotions are evaluated for it"
                                    >
                                        <SelectValue placeholder="Selling location" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={COMPANY_DC_LOCATION}>Company/DC</SelectItem>
                                        {sellingWarehouseOptions.map((warehouse) => (
                                            <SelectItem key={warehouse.id} value={warehouse.id}>
                                                {warehouse.warehouse || warehouse.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                            {/* Debtor Customer (credit charge). Shown for every login; the Loyalty
                                button in the cart header is the separate loyalty customer. */}
                            <div className="flex min-w-[260px] flex-1 items-center gap-2">
                                <DebtorSelection
                                    selectedDebtor={selectedDebtor}
                                    onSelectDebtor={setSelectedDebtor}
                                    isOnline={isOnline}
                                />
                            </div>

                            {selectedDebtor && (
                                <CreditCharge
                                    onConfirmClick={handleConfirmCreditCharge}
                                    key={selectedDebtor.id || null}
                                />
                            )}
                        </div>
                    </div>
                </div>

                {showPaymentScreen ? (
                    <PaymentScreen
                        cartTotal={displayTotal}
                        onBack={handleBackFromPaymentScreen}
                        onPaymentSuccess={handlePaymentSuccess}
                        screenHeight={screenHeight}
                        isOnline={isOnline}
                        cartItems={cartItems}
                        onApplyPromotion={handleApplyPromotion}
                        appliedPromotion={appliedPromotion}
                        setAppliedPromotion={setAppliedPromotion}
                        appliedPromotionDiscount={appliedPromotionDiscount}
                        companyDebtorId={selectedDebtor?.id}
                        sellingWarehouseId={sellingWarehouseId}
                        customerId={evaluateCustomerId}
                        loyaltyPointRes={loyaltyRedemption}
                        onLoyaltyChange={setLoyaltyRedemption}
                        onDocumentDiscountChange={setPaymentDocumentDiscount}
                        manualDiscount={formDiscount}
                        evaluationEnabled={!isSaleSubmitted}
                        promotionRefreshToken={promotionRefreshToken}
                        promotionRefreshEvaluation={promotionRefreshEvaluation}
                        promotionEvaluation={cartEvaluation}
                        promotionSelection={promotionSelection}
                        promotionRewardLines={cartRewardLines}
                        isPromotionPricingPending={isCartEvaluationPending}
                    />
                ) : (
                    <div
                        className={`flex ${screenHeight} w-1/2 min-w-0 flex-col justify-between rounded-lg bg-white p-4 shadow-md`}
                    >
                        <div className="mb-4 grid grid-cols-2 gap-x-4 gap-y-2">
                            <div className="col-span-2 flex items-center gap-2">
                                <Label htmlFor="stockCode" className="w-24 text-right">
                                    Stock Code:
                                </Label>

                                <div className="relative flex-1">
                                    <ProductSearchSelection
                                        onClose={onProductSelectionClose}
                                        onSelectProduct={(product, price, scannedBaseQuantity, packageScan) => {
                                            if (scannedBarcode) {
                                                handleQuickAddFromScan(
                                                    product,
                                                    price,
                                                    scannedBaseQuantity,
                                                    packageScan,
                                                );
                                            } else {
                                                handleSelectProductForForm(product, price);
                                            }
                                        }}
                                        selectedProduct={formProduct}
                                        companyDebtorId={selectedDebtor?.id || null}
                                        isOnline={isOnline}
                                        scannedBarcode={scannedBarcode}
                                        warehouseId={authUser?.warehouseId}
                                        key={scannedBarcode}
                                        isEmptyStockValidation={!allowCashSaleNegativeStock}
                                        storeBilling={isCompanyDebtor}
                                    />
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="unitPrice" className="w-24 text-right">
                                    Unit Price:
                                </Label>
                                <Input
                                    id="unitPrice"
                                    value={formPrice?.priceInclusive?.toFixed(2) || ''}
                                    readOnly
                                    className="flex-1"
                                />
                            </div>

                            {/* Quantity */}
                            <div className="flex items-center gap-2">
                                <Label htmlFor="quantity" className="w-24 text-right">
                                    {isCompanyDebtor ? 'Units:' : 'Quantity:'}
                                </Label>
                                <Input
                                    id="quantity"
                                    type="number"
                                    step="1"
                                    min="1"
                                    value={formQuantity}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') {
                                            setFormQuantity(0);
                                        } else {
                                            const num = parseFloat(val);
                                            if (!isNaN(num)) {
                                                setFormQuantity(num);
                                            }
                                        }
                                    }}
                                    disabled={!formProduct}
                                    className="flex-1"
                                />
                            </div>

                            {formProduct && isPackSellingUnit(formProduct) && (
                                <div className="flex items-center gap-2">
                                    <span className="w-24" aria-hidden="true" />
                                    <p className="text-muted-foreground flex-1 text-xs">
                                        Each pack: {unitsPerSellingUnit(formProduct)} units · Physical quantity:{' '}
                                        {formQuantity * unitsPerSellingUnit(formProduct)} units
                                    </p>
                                </div>
                            )}

                            {/* Line Total */}
                            <div className="flex items-center gap-2">
                                <Label htmlFor="lineTotal" className="w-24 text-right">
                                    Line Total:
                                </Label>
                                <Input
                                    id="lineTotal"
                                    value={lineTotal.toFixed(2)}
                                    readOnly
                                    className="flex-1 font-bold text-green-600"
                                />
                            </div>

                            {/* Discount */}
                            <div className="flex items-center gap-2">
                                <Label htmlFor="discount" className="w-24 text-right">
                                    Discount %:
                                </Label>
                                <Input
                                    id="discount"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    max="100"
                                    value={formDiscount}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') {
                                            setFormDiscount(0);
                                        } else {
                                            const num = parseFloat(val);
                                            if (!isNaN(num)) {
                                                setFormDiscount(clampDiscount(num, 0, 100));
                                            }
                                        }
                                    }}
                                    disabled={!formProduct}
                                    className="flex-1"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <Label htmlFor="taxRate" className="w-24 text-right">
                                    Tax Rate:
                                </Label>
                                <Input id="taxRate" value={`${formTaxRate.toFixed(2)}%`} readOnly className="flex-1" />
                            </div>

                            <RepSelection selectedRep={selectedRep} onSelectRep={setSelectedRep} isOnline={isOnline} />

                            <div className="col-span-2 flex items-center gap-2">
                                <Label htmlFor="lineComment" className="w-24 text-right">
                                    Line Comment:
                                </Label>
                                <Input
                                    id="lineComment"
                                    value={formLineComment}
                                    onChange={(e) => setFormLineComment(e.target.value.slice(0, 30))}
                                    onFocus={() => setIsCommentFieldFocused(true)}
                                    onBlur={() => setIsCommentFieldFocused(false)}
                                    autoComplete="off"
                                    disabled={!formProduct}
                                    className="flex-1"
                                    maxLength={30}
                                    placeholder="Max 30 characters"
                                />
                            </div>

                            <div className="col-span-2 flex items-center gap-2">
                                <Label htmlFor="comment" className="w-24 text-right">
                                    Comment:
                                </Label>
                                <Input
                                    id="comment"
                                    value={formComment}
                                    onChange={(e) => setFormComment(e.target.value)}
                                    onFocus={() => setIsCommentFieldFocused(true)}
                                    onBlur={() => setIsCommentFieldFocused(false)}
                                    autoComplete="off"
                                    disabled={!formProduct}
                                    className="flex-1"
                                />
                            </div>

                            <div className="col-span-2 mt-2 flex items-center justify-between">
                                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                    <span>Fast Mode:</span>
                                    <div className="flex items-center gap-1">
                                        <kbd className="bg-muted rounded border px-2 py-1 text-xs font-semibold shadow-sm">
                                            Shift
                                        </kbd>
                                        <span>+</span>
                                        <kbd className="bg-muted rounded border px-2 py-1 text-xs font-semibold shadow-sm">
                                            F
                                        </kbd>
                                    </div>
                                    <span>to enable quick barcode scanning</span>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        size="lg"
                                        variant="outline"
                                        onClick={() => setNstAllOpen(true)}
                                        className="h-10"
                                    >
                                        Add Discounted Stock
                                    </Button>
                                    <Button size="lg" onClick={handleAddProductToCart} disabled={!formProduct}>
                                        <PackagePlus className="!h-5 !w-5 shrink-0" />
                                        Add to Cart
                                    </Button>
                                </div>
                            </div>
                        </div>

                        <div>
                            <div className="border-t pt-4">
                                {appliedPromotionSummary.length > 0 ? (
                                    <div className="mb-2 space-y-0.5 text-xs">
                                        <div className="font-semibold text-green-700">Applied promotions</div>
                                        {appliedPromotionSummary.map((promotion) => (
                                            <div key={promotion.key} className="flex items-center justify-between gap-4">
                                                <span>
                                                    {promotion.name}
                                                    {promotion.typeCode && promotion.typeCode !== promotion.name
                                                        ? ` (${promotion.typeCode})`
                                                        : ''}
                                                </span>
                                                <span className="font-medium text-green-700 tabular-nums">
                                                    -{currencySymbol} {promotion.discount.toFixed(2)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                ) : null}
                                <CheckoutTotalsSummary
                                    currencySymbol={currencySymbol}
                                    subtotal={displaySubTotal}
                                    promotionDiscountAmount={displayPromotionDiscount}
                                    manualDiscountAmount={displayManualDiscount}
                                    documentDiscountAmount={displayDocumentDiscount}
                                    loyaltyDiscountAmount={displayLoyaltyDiscount}
                                    total={displayTotal}
                                />
                            </div>

                            {tillGate.status === 'checking' ? (
                                <div className="text-muted-foreground mt-4 flex items-center gap-2 text-sm">
                                    <Loader2 className="h-4 w-4 animate-spin" /> Checking till status...
                                </div>
                            ) : tillGate.status === 'in-use' ? (
                                <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                                    <div className="font-medium">Till already in use</div>
                                    <div className="mt-1">{tillGate.message}</div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="mt-2"
                                        onClick={retryTillStatus}
                                        disabled={currentShiftQuery.isFetching}
                                    >
                                        {currentShiftQuery.isFetching ? 'Refreshing...' : 'Refresh till status'}
                                    </Button>
                                </div>
                            ) : tillGate.status === 'error' ? (
                                <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                                    <div className="font-medium">Till status could not be checked</div>
                                    <div className="mt-1">{tillGate.message}</div>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="mt-2"
                                        onClick={retryTillStatus}
                                        disabled={currentShiftQuery.isFetching || activeTillSessionQuery.isFetching}
                                    >
                                        Retry
                                    </Button>
                                </div>
                            ) : tillGate.status === 'closed' && hasActiveTillAssignment ? (
                                <div className="mt-4 flex items-center justify-between gap-2 rounded-md border p-3 text-sm">
                                    <span>No till is open for this login.</span>
                                    <Button type="button" size="sm" onClick={() => setShowOpenTillDialog(true)}>
                                        Open Till
                                    </Button>
                                </div>
                            ) : null}

                            <div className="mt-4 flex gap-2">
                                <Button
                                    className="flex-1 bg-green-600 text-white hover:bg-green-700"
                                    size="lg"
                                    onClick={handleAcceptPayment}
                                    disabled={['checking', 'in-use', 'error'].includes(tillGate.status)}
                                >
                                    Accept
                                </Button>

                                <SuspendSale onClick={handleSuspendPayment} isCartEmpty={cartItems?.length || 0} />
                            </div>
                        </div>
                    </div>
                )}

                {isInventoryZero && !supervisorDetails && (
                    <SupervisorLogin
                        open={isInventoryZero}
                        onClose={() => setIsInventoryZero(false)}
                        onSuccess={(user) => setSupervisorDetails(user)}
                    />
                )}

                <BarcodeScanner onScan={handleScannedProduct} active={true} />

                {printData && <CashSaleInvoiceDialog printData={printData} onClose={onCloseInvoice} />}

                <OpenTillDialog
                    open={showOpenTillDialog}
                    onOpenChange={setShowOpenTillDialog}
                    onOpened={() => {
                        void queryClient.invalidateQueries({ queryKey: ['shift', 'current'] });
                        // Only continue a pending checkout when one is actually in progress.
                        // It resumes once the refreshed till status confirms the till is open;
                        // calling handleAcceptPayment here would use the stale "closed" status
                        // and re-open this dialog.
                        if (cartItems.length === 0) return;
                        resumeCheckoutAfterOpenRef.current = true;
                    }}
                />

                <TillDrawerStatus
                    tillId={openSessionForDrawer?.tillId || null}
                    tillName={openSessionForDrawer?.till?.name}
                    userId={authUser?.id}
                    companyDebtorId={isCompanyDebtor ? authUser?.companyDebtorId : undefined}
                    enabled={isOnline && !!openSessionForDrawer && tillGate.status === 'own'}
                />
            </div>

            <Dialog open={showQuickAddDialog} onOpenChange={setShowQuickAddDialog}>
                <DialogContent
                    className="overflow-hidden p-0 sm:max-w-3xl"
                    onEscapeKeyDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setShowQuickAddDialog(false);
                        setQuickAddProduct(null);
                        setQuickAddPrice(null);
                        setQuickAddPackageScan(undefined);
                        setQuickAddScanBaseQuantity(null);
                    }}
                >
                    {/* Header */}
                    <div className="from-primary/10 to-primary/5 border-b bg-gradient-to-r px-6 py-5">
                        <DialogHeader>
                            <DialogTitle className="text-center text-2xl font-bold">
                                {quickAddProduct?.description}
                            </DialogTitle>

                            <div className="mt-2 flex justify-center">
                                <span className="bg-background rounded-full border px-4 py-1 text-sm font-medium">
                                    Barcode: {quickAddProduct?.itemCode}
                                </span>
                            </div>
                        </DialogHeader>
                    </div>

                    <div className="p-6">
                        <div className="grid gap-6">
                            <div className="grid grid-cols-3 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="quick-quantity">{isCompanyDebtor ? 'Units' : 'Quantity'}</Label>
                                    <div className="flex overflow-hidden rounded-xl border">
                                        <Button
                                            type="button"
                                            className="h-16 w-16 rounded-none bg-red-600 text-4xl font-black text-white hover:bg-red-700"
                                            onClick={() => setQuickAddQuantity((prev) => Math.max(1, prev - 1))}
                                        >
                                            −
                                        </Button>
                                        <Input
                                            id="quick-quantity"
                                            ref={quantityInputRef}
                                            type="number"
                                            value={quickAddQuantity}
                                            autoFocus
                                            onChange={(e) =>
                                                setQuickAddQuantity(Math.max(1, Number(e.target.value) || 1))
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    e.preventDefault();
                                                    handleConfirmQuickAdd();
                                                    return;
                                                }

                                                if (e.key === 'Tab') {
                                                    e.preventDefault();
                                                    priceInputRef.current?.focus();
                                                }
                                            }}
                                            className="h-16 [appearance:textfield] border-0 text-center text-3xl font-bold focus-visible:ring-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                                        />

                                        <Button
                                            type="button"
                                            className="h-16 w-16 rounded-none bg-blue-600 text-4xl font-black text-white hover:bg-blue-700"
                                            onClick={() => setQuickAddQuantity((prev) => prev + 1)}
                                        >
                                            +
                                        </Button>
                                    </div>
                                </div>

                                {/* Price */}
                                <div className="space-y-2">
                                    <Label htmlFor="quick-price">
                                        {quickAddExistingNstLine
                                            ? `Unit Price (${currencySymbol}) - NST (fixed)`
                                            : `Unit Price (${currencySymbol})`}
                                    </Label>

                                    <Input
                                        id="quick-price"
                                        ref={priceInputRef}
                                        type="number"
                                        step="0.01"
                                        disabled={!!quickAddExistingNstLine}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleConfirmQuickAdd();
                                                return;
                                            }

                                            if (e.key === 'Tab') {
                                                e.preventDefault();
                                                discountInputRef.current?.focus();
                                            }
                                        }}
                                        value={
                                            quickAddExistingNstLine?.unitPrice ?? (quickAddPrice?.priceInclusive || 0)
                                        }
                                        onChange={(e) => {
                                            if (!quickAddPrice) return;
                                            if (quickAddExistingNstLine) return;

                                            setQuickAddPrice({
                                                ...quickAddPrice,
                                                priceInclusive: Math.max(0, Number(e.target.value) || 0),
                                            });
                                        }}
                                        className="h-16 text-center text-3xl font-bold"
                                    />
                                </div>

                                {/* Discount */}
                                <div className="space-y-2">
                                    <Label htmlFor="quick-discount">
                                        {quickAddExistingNstLine
                                            ? 'Discount - NST (not allowed)'
                                            : `Discount (${currencySymbol})`}
                                    </Label>

                                    <Input
                                        id="quick-discount"
                                        ref={discountInputRef}
                                        type="number"
                                        step="0.01"
                                        disabled={!!quickAddExistingNstLine}
                                        value={quickAddExistingNstLine ? 0 : quickAddDiscount}
                                        onChange={(e) =>
                                            setQuickAddDiscount(
                                                quickAddExistingNstLine
                                                    ? 0
                                                    : clampDiscount(Number(e.target.value) || 0, 0, quickAddLineTotal),
                                            )
                                        }
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') {
                                                e.preventDefault();
                                                handleConfirmQuickAdd();
                                                return;
                                            }

                                            if (e.key === 'Tab') {
                                                handleConfirmQuickAdd();
                                            }
                                        }}
                                        className="h-16 text-center text-3xl font-bold text-orange-600"
                                    />
                                </div>
                            </div>

                            {/* Summary */}
                            <div className="bg-muted/30 rounded-xl border p-6">
                                <div className="space-y-3">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Subtotal</span>
                                        <span className="font-medium">
                                            {currencySymbol}
                                            {subtotal.toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between text-orange-600">
                                        <span>Discount</span>
                                        <span>
                                            - {currencySymbol}
                                            {(quickAddDiscount || 0).toFixed(2)}
                                        </span>
                                    </div>

                                    <div className="flex justify-between border-t pt-3 text-lg font-semibold">
                                        <span>Total</span>
                                        <span>
                                            {currencySymbol}
                                            {finalTotal.toFixed(2)}
                                        </span>
                                    </div>
                                </div>

                                <div className="mt-5 text-center">
                                    <div className="text-muted-foreground text-xs tracking-widest uppercase">
                                        Final Amount
                                    </div>

                                    <div className="mt-2 text-6xl font-extrabold text-green-600">
                                        {currencySymbol}
                                        {finalTotal.toFixed(2)}
                                    </div>
                                </div>
                            </div>

                            {/* <div className="rounded-xl border bg-muted/20 p-4">
                                <div className="flex items-center gap-3">
                                    <Checkbox
                                        id="fast-scan-mode"
                                        checked={fastScanMode}
                                        onCheckedChange={(checked) =>
                                            setFastScanMode(!!checked)
                                        }
                                    />

                                    <Label
                                        htmlFor="fast-scan-mode"
                                        className="cursor-pointer font-medium"
                                    >
                                        Enable Fast Scan Mode
                                    </Label>
                                </div>

                                <p className="mt-2 text-sm text-muted-foreground">
                                    Future barcode scans will be added directly
                                    to the cart without showing this popup until
                                    checkout.
                                </p>
                            </div> */}
                        </div>
                    </div>

                    {/* Footer */}
                    <div className="bg-muted/20 border-t px-6 py-4">
                        <div className="flex justify-end gap-3">
                            <Button
                                type="button"
                                variant={fastScanMode ? 'default' : 'outline'}
                                onClick={() => setFastScanMode((prev) => !prev)}
                                className="min-w-[180px]"
                            >
                                {fastScanMode ? 'Fast Scan: ON' : 'Fast Scan: OFF'}
                            </Button>
                            <Button variant="outline" size="lg" onClick={() => setShowQuickAddDialog(false)}>
                                Cancel (Esc)
                            </Button>

                            <Button size="lg" className="min-w-[180px] font-semibold" onClick={handleConfirmQuickAdd}>
                                Add to Cart
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId || undefined}
                approvals={approval?.approvals}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={handleCashSaleApproved}
            />

            <OverrideReasonDialog
                open={overrideReasonOpen}
                onConfirm={(reason) => closeOverrideReason(reason)}
                onCancel={() => closeOverrideReason(null)}
            />

            <NegativeStockOverrideDialog
                open={negativeStockOverrideOpen}
                requireReason={negativeStockDialogRequireReason}
                lines={negativeStockLines}
                onConfirm={(result) =>
                    closeNegativeStockOverride({
                        proceed: true,
                        reason: result.reason,
                    })
                }
                onCancel={() => closeNegativeStockOverride(null)}
            />
        </PageLoader>
    );
}
