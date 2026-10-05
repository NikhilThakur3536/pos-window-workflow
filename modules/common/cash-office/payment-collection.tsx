import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageLoader } from '@/components/custom-components/PageLoader';
import SelectPopover from '@/components/select-popover';
import { Landmark, Wallet, CheckCircle2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import {
    useGetCashOfficeConfigurations,
    useGetCashOfficeSessionCurrent,
    useGetCashOfficePaymentMethods,
    useCreateCashOfficeReceipt,
    generateCashOfficeDocumentId,
    type CashOfficeConfiguration,
    type CashOfficePaymentMethod,
    type CreateCashOfficeReceiptInput,
} from '@/api-queries/cash-office';
import { useAuthUser } from '@/stores/auth-user.store';
import { useDebtorList } from '@/api-queries/debtor';
import { TENDER_TYPES } from '@/lib/constant';
import { formatMoney } from './shared';

const PaymentCollection = () => {
    const router = useRouter();
    const query = (router.query || {}) as {
        cashOfficeId?: string;
        invoiceAmount?: string;
        companyDebtorId?: string;
        debtorName?: string;
        reference?: string;
        debtorInvoicingOrderId?: string;
        invoiceId?: string;
    };

    const userType = useAuthUser((state) => state.user?.userType);
    const myDebtorId = useAuthUser((state) => state.user?.companyDebtorId) || '';
    const myWarehouseId = useAuthUser((state) => state.user?.warehouseId) || '';
    const isDebtorUser = userType === 'COMPANY-DEBTOR-USER';
    const isWarehouseUser = userType === 'WAREHOUSE-USER';

    const configsQuery = useGetCashOfficeConfigurations({
        ...(isDebtorUser ? { companyDebtorId: myDebtorId } : {}),
        ...(isWarehouseUser ? { companyWarehouseId: myWarehouseId } : {}),
        status: 'ACTIVE',
        limit: 200,
        offset: 0,
    });
    const configs: CashOfficeConfiguration[] = configsQuery?.data?.data?.rows || [];

    const [cashOfficeId, setCashOfficeId] = useState(query.cashOfficeId || '');

    const currentSession = useGetCashOfficeSessionCurrent(cashOfficeId || configs[0]?.id || '');
    const openSessionId = currentSession?.data?.data?.status === 'OPEN' ? currentSession.data.data.id : null;
    const currentSessionLoading = currentSession.isLoading;

    const paymentMethodsQuery = useGetCashOfficePaymentMethods(
        { limit: 200, offset: 0, status: 'ACTIVE' },
        !!cashOfficeId || !!configs.length,
    );
    const paymentMethods: CashOfficePaymentMethod[] = paymentMethodsQuery?.data?.data?.rows || [];
    const paymentMethodOptions = useMemo(
        () =>
            paymentMethods.map((m) => ({
                label: `${m.code ? m.code + ' - ' : ''}${m.name || m.type || m.id}`,
                value: m.id,
            })),
        [paymentMethods],
    );

    const debtors = useDebtorList({ companyDebtorType: 'COMPANY_OWNED' })?.data?.data?.rows || [];
    const debtorOptions = useMemo(
        () =>
            debtors.map((d) => ({
                label: `${d?.name} (${d?.accountNumber})`,
                value: d?.id,
            })),
        [debtors],
    );

    const [paymentMethodId, setPaymentMethodId] = useState('');
    const [amount, setAmount] = useState(query.invoiceAmount || '');
    const [reference, setReference] = useState(query.reference || '');
    const [debtorId, setDebtorId] = useState(query.companyDebtorId || '');
    const [debtorName, setDebtorName] = useState(query.debtorName || '');
    // debtorInvoicingOrderId must be the real invoice UUID. The display reference
    // (e.g. "ref-001") is never a valid fallback for this field.
    const [debtorInvoicingOrderId, setDebtorInvoicingOrderId] = useState(
        query.debtorInvoicingOrderId || query.invoiceId || '',
    );
    const [clientDocumentId, setClientDocumentId] = useState(() => generateCashOfficeDocumentId('CO-RCP'));

    const selectedMethod = paymentMethods.find((m) => m.id === paymentMethodId);
    const tenderType = selectedMethod?.type || '';

    const createReceiptMut = useCreateCashOfficeReceipt();

    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();
    // Holds the exact receipt payload that hit the 428 so it can be replayed
    // unchanged with the supervisor's approval token.
    const pendingReceiptRef = useRef<CreateCashOfficeReceiptInput | null>(null);

    const isSubmitting = createReceiptMut.isPending;

    const reset = () => {
        setPaymentMethodId('');
        setReference('');
        setDebtorId('');
        setDebtorName('');
        if (!query.invoiceAmount) setAmount('');
        setDebtorInvoicingOrderId('');
        setClientDocumentId(generateCashOfficeDocumentId('CO-RCP'));
        toast.success('Receipt created and allocated');
    };

    const goToCashOfficeDashboard = () => {
        const officeId = cashOfficeId || configs[0]?.id || '';
        router.push(officeId ? `/operations/cash-office/dashboard?cashOfficeId=${officeId}` : '/operations/cash-office/dashboard');
    };

    const handleCollect = async () => {
        const officeId = cashOfficeId || configs[0]?.id || '';
        if (!officeId) {
            toast.error('Select a cash office first');
            return;
        }
        if (!openSessionId) {
            toast.error('No open cash office session for the selected office. Open a session on the Cash Office dashboard.', {
                action: {
                    label: 'Cash Office Dashboard',
                    onClick: goToCashOfficeDashboard,
                },
            });
            return;
        }
        if (!paymentMethodId) {
            toast.error('Select a payment method');
            return;
        }
        const value = Number(amount) || 0;
        if (value <= 0) {
            toast.error('Enter a valid amount to collect');
            return;
        }
        const invoiceUuid = debtorInvoicingOrderId.trim();
        if (!invoiceUuid) {
            toast.error('Invoice UUID (debtorInvoicingOrderId) is required');
            return;
        }
        const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        if (!UUID_RE.test(invoiceUuid)) {
            toast.error('Invoice UUID must be a valid UUID, not the display reference (e.g. ref-001)');
            return;
        }
        if (!debtorId.trim()) {
            toast.error('Select a debtor (companyDebtorId)');
            return;
        }

        const payload: CreateCashOfficeReceiptInput = {
            cashOfficeSessionId: openSessionId,
            debtorInvoicingOrderId: invoiceUuid,
            companyDebtorId: debtorId.trim(),
            amount: value,
            payments: [
                {
                    tenderTypeId: paymentMethodId,
                    tenderType: tenderType,
                    amount: value,
                    referenceNumber: reference.trim() || invoiceUuid,
                },
            ],
            reason: reference.trim() ? `Invoice payment ${reference.trim()}` : 'Invoice payment',
            clientDocumentId,
        };

        try {
            const created = await createReceiptMut.mutateAsync(payload);
            if (created?.success === false) {
                toast.error(created?.message || 'Failed to create receipt');
                return;
            }
            reset();
        } catch (error: unknown) {
            const info = isApprovalRequiredError(error);
            if (info) {
                pendingReceiptRef.current = payload;
                setApproval({ ...info, actionLabel: 'Create Cash Office Receipt' });
            } else {
                // @ts-ignore
                toast.error(error?.response?.data?.message || error?.message || 'Internal Server Error!');
            }
        }
    };

    const handleApproved = async (token: string) => {
        const pending = pendingReceiptRef.current;
        closeApproval();
        pendingReceiptRef.current = null;
        if (!pending) {
            toast.error('The original request was lost. Please submit the collection again.');
            return;
        }
        try {
            // Replay the original payload unchanged, adding only the approval token.
            const created = await createReceiptMut.mutateAsync({ ...pending, approvalToken: token });
            if (created?.success === false) {
                toast.error(created?.message || 'Failed to create receipt');
                return;
            }
            reset();
        } catch (error: unknown) {
            // @ts-ignore
            toast.error(error?.response?.data?.message || error?.message || 'Internal Server Error!');
        }
    };

    const cashOfficeOptions = configs.map((c) => ({ label: `${c.code} — ${c.name}`, value: c.id }));

    const isCash = tenderType === TENDER_TYPES.CASH;
    const isCheque = tenderType === TENDER_TYPES.CHEQUE;
    const isNonPhysical = tenderType === TENDER_TYPES.EFT || tenderType === TENDER_TYPES.CARD || tenderType === TENDER_TYPES.CREDIT_CARD || tenderType === TENDER_TYPES.DEBIT_CARD;

    return (
        <PageLoader isLoading={configsQuery.isLoading}>
            <div className="space-y-4 p-3">
                <div className="text-lg font-bold">Cash Office Payment Collection</div>
                    <p className="text-sm text-muted-foreground">
                        Collect invoice payments that were routed to the Cash Office using the receipt creation endpoint
                        ({' '}
                        <span className="font-mono text-xs">/api/company/cashOffice/receipt/create</span>). Send the real
                        invoice UUID in <span className="font-mono text-xs">debtorInvoicingOrderId</span>.
                    </p>

                <div className="grid max-w-3xl gap-4 rounded-md border bg-white p-4 sm:grid-cols-2">
                    <div>
                        <Label>Cash Office</Label>
                        <SelectPopover
                            title="Cash Office"
                            onlyTitle="Select cash office"
                            selectedValue={cashOfficeId || configs[0]?.id || ''}
                            options={cashOfficeOptions}
                            onSelect={(val) => setCashOfficeId(String(val || ''))}
                        />
                    </div>
                    <div>
                        <Label>Payment Method</Label>
                        <SelectPopover
                            title="Payment Method"
                            onlyTitle="Select payment method"
                            selectedValue={paymentMethodId}
                            options={paymentMethodOptions}
                            onSelect={(val) => setPaymentMethodId(String(val || ''))}
                        />
                    </div>
                    <div>
                        <Label>Amount</Label>
                        <Input
                            type="number"
                            min={0}
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            placeholder="0.00"
                        />
                    </div>
                    <div>
                        <Label>Reference</Label>
                        <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Invoice / document reference" />
                    </div>
                    <div>
                        <Label>Received From</Label>
                        <SelectPopover
                            title="Received From"
                            onlyTitle="Select debtor"
                            selectedValue={debtorId || query.companyDebtorId || ''}
                            options={debtorOptions}
                            onSelect={(val) => {
                                const id = String(val || '');
                                setDebtorId(id);
                                setDebtorName(id ? debtors.find((d) => d?.id === id)?.name || '' : '');
                            }}
                            selectClass="w-full"
                        />
                    </div>
                    <div className="flex items-end">
                        <Button
                            className="w-full bg-blue-600 hover:bg-blue-700"
                            disabled={isSubmitting || currentSessionLoading}
                            onClick={handleCollect}
                        >
                            {isSubmitting ? <RefreshCw className="mr-1 h-4 w-4 animate-spin" /> : <Wallet className="mr-1 h-4 w-4" />}
                            Collect Payment
                        </Button>
                    </div>
                    <div>
                        <Label>Invoice UUID (debtorInvoicingOrderId)</Label>
                        <Input
                            value={debtorInvoicingOrderId}
                            onChange={(e) => setDebtorInvoicingOrderId(e.target.value)}
                            placeholder="e.g. 123e4567-e89b-12d3-a456-426614174000"
                        />
                    </div>
                </div>

                <div className="max-w-3xl space-y-2">
                    {!openSessionId && !currentSessionLoading && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                            <span>
                                No open cash office session for the selected office. Open a session first on the Cash Office
                                dashboard before collecting payments.
                            </span>
                            <Button
                                size="sm"
                                variant="outline"
                                className="h-7 border-amber-300 text-xs text-amber-800 hover:bg-amber-100"
                                onClick={goToCashOfficeDashboard}
                            >
                                Go to Cash Office Dashboard
                            </Button>
                        </div>
                    )}
                    {selectedMethod && (
                        <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>
                                {selectedMethod.code ? `${selectedMethod.code} — ` : ''}
                                {selectedMethod.name || selectedMethod.type} ({tenderType})
                            </span>
                            {isCash && <span className="text-xs">added to safe as Cash</span>}
                            {isCheque && <span className="text-xs">added to safe as Cheque</span>}
                            {isNonPhysical && <span className="text-xs">EFT / Card — no physical safe impact</span>}
                        </div>
                    )}
                    {Number(amount) > 0 && isCash && (
                        <div className="rounded-md border bg-white px-3 py-2 text-sm">
                            <span className="text-muted-foreground">Collected: </span>
                            <span className="font-semibold">{formatMoney(Number(amount))}</span>
                        </div>
                    )}
                    <div className="flex items-center gap-2 rounded-md border bg-white px-3 py-2 text-sm text-muted-foreground">
                            <Landmark className="h-4 w-4" /> Creates and allocates a debtor receipt against the invoice, reduces
                            outstanding, posts to the safe ledger in one transaction.
                    </div>
                </div>
            </div>

            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                approverGroupName={approval?.approverGroupName}
                scopeLabel={approval?.scopeLabel}
                onApproved={(token) => handleApproved(token)}
            />
        </PageLoader>
    );
};

export default PaymentCollection;