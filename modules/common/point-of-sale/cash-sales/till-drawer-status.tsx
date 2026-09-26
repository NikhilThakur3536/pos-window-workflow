import { useMemo, useState } from 'react';
import moment from 'moment-timezone';
import { AlertTriangle, Banknote, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
    useGetLiveTillDrawerBalance,
    useGetTillBalanceStatus,
} from '@/api-queries/till-session';
import SafeDropDialog from './safe-drop-dialog';

interface TillDrawerStatusProps {
    tillId: string | null;
    tillName?: string;
    userId?: string;
    companyDebtorId?: string;
    // Only poll while a session is open and the POS is online.
    enabled: boolean;
}

const formatAmount = (value: number | string | undefined | null) =>
    Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Live drawer status for the open till session. The drawer amount comes from
// /api/company/reports/till-cashier (available as soon as the session is open and
// not dependent on Cash-Up), and the safe threshold comes from
// /api/company/till/balance-status. When the threshold is exceeded the cashier is
// given an actionable Safe Drop / handover instead of a passive warning.
const TillDrawerStatus = ({ tillId, tillName, userId, companyDebtorId, enabled }: TillDrawerStatusProps) => {
    const [showSafeDrop, setShowSafeDrop] = useState(false);
    const [safeDropRefreshToken, setSafeDropRefreshToken] = useState(0);

    const today = useMemo(() => moment().format('YYYY-MM-DD'), []);

    const reportFilter = useMemo(
        () => ({
            ...(tillId ? { tillId } : {}),
            ...(userId ? { userId } : {}),
            ...(companyDebtorId ? { companyDebtorId } : {}),
            fromDate: today,
            toDate: today,
        }),
        [tillId, userId, companyDebtorId, today],
    );

    const isActive = enabled && !!tillId;

    const reportQuery = useGetLiveTillDrawerBalance(reportFilter, isActive);
    const balanceStatusQuery = useGetTillBalanceStatus(isActive ? tillId : null);

    // Invalidate the polled report after a safe drop so the drawer amount refreshes.
    const safeDropCompleted = () => {
        setSafeDropRefreshToken((token) => token + 1);
        reportQuery.refetch();
        balanceStatusQuery.refetch();
    };

    const reportRows = reportQuery.data?.data || [];
    const tillRow = useMemo(
        () => reportRows.find((row) => row.tillId === tillId),
        [reportRows, tillId],
    );

    const drawerBalance = Number(
        tillRow?.netDrawerBalance ?? reportQuery.data?.summary?.totalCashCurrentlyInTills ?? 0,
    );
    const openingFloat = Number(tillRow?.openingFloat ?? 0);
    const totalDropsToSafe = Number(tillRow?.totalDropsToSafe ?? 0);
    const totalCashSales = Number(tillRow?.totalCashSales ?? 0);

    const balanceStatus = balanceStatusQuery.data?.data;
    const isAboveThreshold = !!balanceStatus?.isAboveThreshold;
    const excess = Number(balanceStatus?.excess || 0);

    if (!isActive) return null;

    return (
        <>
            <Card
                className={`fixed bottom-4 right-4 z-30 w-[300px] shadow-lg ${
                    isAboveThreshold ? 'border-amber-400 bg-amber-50' : 'bg-background'
                }`}
                data-testid="till-drawer-status"
                data-refresh-token={safeDropRefreshToken}
            >
                <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-medium">
                            {isAboveThreshold ? (
                                <AlertTriangle className="h-4 w-4 text-amber-600" />
                            ) : (
                                <Banknote className="h-4 w-4 text-muted-foreground" />
                            )}
                            <span>{tillName || 'Till Drawer'}</span>
                        </div>
                        {reportQuery.isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                    </div>

                    <div className="space-y-0.5">
                        <div className="text-xs text-muted-foreground">In drawer</div>
                        <div className="text-xl font-semibold tabular-nums">
                            {formatAmount(drawerBalance)}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <div>
                            <div>Opening float</div>
                            <div className="font-medium text-foreground tabular-nums">{formatAmount(openingFloat)}</div>
                        </div>
                        <div>
                            <div>Cash sales</div>
                            <div className="font-medium text-foreground tabular-nums">{formatAmount(totalCashSales)}</div>
                        </div>
                        <div>
                            <div>Safe drops</div>
                            <div className="font-medium text-foreground tabular-nums">
                                {formatAmount(totalDropsToSafe)}
                            </div>
                        </div>
                        <div>
                            <div>Transactions</div>
                            <div className="font-medium text-foreground tabular-nums">
                                {tillRow?.transactionCount ?? 0}
                            </div>
                        </div>
                    </div>

                    {isAboveThreshold && (
                        <div className="space-y-2 rounded-md border border-amber-300 bg-amber-100/60 p-2">
                            <div className="flex items-start gap-1.5 text-xs text-amber-900">
                                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                <span>
                                    {balanceStatus?.message ||
                                        'Till balance is above the safe threshold. Drop the excess to the safe or hand it over to the supervisor.'}
                                </span>
                            </div>
                            {excess > 0 && (
                                <div className="text-xs text-amber-900">
                                    Excess: <span className="font-semibold tabular-nums">{formatAmount(excess)}</span>
                                </div>
                            )}
                            <Button
                                type="button"
                                size="sm"
                                className="h-8 w-full bg-amber-600 text-xs hover:bg-amber-700"
                                onClick={() => setShowSafeDrop(true)}
                            >
                                Safe Drop
                            </Button>
                        </div>
                    )}

                    {!isAboveThreshold && balanceStatusQuery.isFetched && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            Within safe threshold
                        </div>
                    )}
                </CardContent>
            </Card>

            {tillId && (
                <SafeDropDialog
                    open={showSafeDrop}
                    onClose={() => setShowSafeDrop(false)}
                    tillId={tillId}
                    tillName={tillName}
                    suggestedAmount={excess > 0 ? excess : drawerBalance}
                    onCompleted={safeDropCompleted}
                />
            )}
        </>
    );
};

export default TillDrawerStatus;
