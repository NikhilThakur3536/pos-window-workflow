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
    useCreateCashOfficeTransaction,
    useSubmitCashOfficeTransaction,
    usePostCashOfficeTransaction,
    generateCashOfficeDocumentId,
    type CashOfficeConfiguration,
    type CashOfficePaymentMethod,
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
    const [clientDocumentId, setClientDocumentId] = useState(() => generateCashOfficeDocumentId('CO-RCP'));

    const selectedMethod = paymentMethods.find((m) => m.id === paymentMethodId);
    const tenderType = selectedMethod?.type || '';

    const createMut = useCreateCashOfficeTransaction();
    const submitMut = useSubmitCashOfficeTransaction();
    const postMut = usePostCashOfficeTransaction();

    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();
    const pendingPostRef = useRef<{ cashOfficeTransactionId: string } | null>(null);

    const isSubmitting = createMut.isPending || submitMut.isPending || postMut.isPending;

    const reset = () => {
        setPaymentMethodId('');
        setReference('');
        setDebtorId('');
        setDebtorName('');
        if (!query.invoiceAmount) setAmount('');
        setClientDocumentId(generateCashOfficeDocumentId('CO-RCP'));
        toast.success('Payment recorded and posted');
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
        if (!tenderType) {
            toast.error('Payment method has no tender type');
            return;
        }

        const isCash = tenderType === TENDER_TYPES.CASH;
        const isCheque = tenderType === TENDER_TYPES.CHEQUE;

        let createdId = '';
        try {
            const created = await createMut.mutateAsync({
                cashOfficeSessionId: openSessionId,
                transactionType: 'RECEIPT',
                cashAmount: isCash ? value : 0,
                chequeAmount: isCheque ? value : 0,
                amount: value,
                tenderType,
                tenderTypeId: paymentMethodId,
                sourceDocumentType: 'INVOICE',
                sourceDocumentId: reference.trim() || undefined,
                recipientId: debtorId.trim() || undefined,
                recipientName: debtorName.trim() || undefined,
                reason: reference.trim() ? `Invoice payment reference ${reference.trim()}` : undefined,
                clientDocumentId,
            });
            if (created?.success === false) {
                toast.error(created?.message || 'Failed to record payment');
                return;
            }
            createdId = created?.data?.id || '';
            if (!createdId) {
                toast.error('No transaction id returned by the server');
                return;
            }

            const submitted = await submitMut.mutateAsync({ cashOfficeTransactionId: createdId });
            if (submitted?.success === false) {
                toast.error(submitted?.message || 'Failed to submit receipt');
                return;
            }

            await postMut.mutateAsync({ cashOfficeTransactionId: createdId });
            reset();
        } catch (error: unknown) {
            const info = isApprovalRequiredError(error);
            if (info) {
                if (createdId) {
                    pendingPostRef.current = { cashOfficeTransactionId: createdId };
                    setApproval({ ...info, actionLabel: 'Post Cash Office Receipt' });
                } else {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Payment could not be recorded');
                }
            } else {
                // @ts-ignore
                toast.error(error?.response?.data?.message || error?.message || 'Internal Server Error!');
            }
        }
    };

    const handleApproved = async (token: string) => {
        const pending = pendingPostRef.current;
        closeApproval();
        pendingPostRef.current = null;
        if (!pending) return;
        try {
            await postMut.mutateAsync({
                cashOfficeTransactionId: pending.cashOfficeTransactionId,
                approvalToken: token,
            });
            reset();
        } catch (error: unknown) {
            const info = isApprovalRequiredError(error);
            if (info) {
                setApproval({ ...info, actionLabel: 'Post Cash Office Receipt' });
            } else {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Posting failed');
            }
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
                    Collect invoice payments that were routed to the Cash Office. Cash and Cheque amounts are added to the
                    safe; EFT / Card payments do not change the physical safe balance.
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
                        <Landmark className="h-4 w-4" /> Recorded as a Cash Office RECEIPT against the open session and posted to
                        the safe ledger.
                    </div>
                </div>
            </div>

            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={(token) => handleApproved(token)}
            />
        </PageLoader>
    );
};

export default PaymentCollection;