import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import TableDateFilter from '@/components/table/table-date-filter';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import {
    buildLoyaltyReportDateParams,
    EMPTY_POINTS_COMPARISON_TOTALS,
    getPointsComparisonTotals,
    hasPointsComparisonFields,
    resolvePointsComparisonData,
    type FilterProps,
    type PointsComparisonTotals,
    type TransactionSummaryType,
    useGetReports,
} from '@/api-queries/loyalty/reports';
import { getSignedPoints } from '@/api-queries/loyalty/transactions';
import { type ColumnDef } from '@tanstack/react-table';
import { CalendarDays, CreditCard, Gift, HandCoins, Scale, User } from 'lucide-react';
import moment from 'moment';
import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/**
 * Points comparison: the period summary (cards + movement breakdown) comes from the
 * points-comparison aggregate, and the detailed transaction list comes from the paginated
 * transaction-summary endpoint. Both are called with the exact same date filters. The
 * cards are never derived from transaction-summary rows, because that list is paginated
 * and may hold only the first page.
 */
const formatPoints = (value: number) =>
    Number.isInteger(value) ? value.toLocaleString() : value.toLocaleString(undefined, { maximumFractionDigits: 2 });

const formatLabel = (value?: string | null) =>
    value
        ? value
              .replaceAll('_', ' ')
              .toLowerCase()
              .replace(/\b\w/g, (char) => char.toUpperCase())
        : '—';

const typeStyles: Record<string, string> = {
    EARN: 'bg-green-100 text-green-700',
    REDEEM: 'bg-red-100 text-red-700',
    ADJUST: 'bg-blue-100 text-blue-700',
    REVERSAL: 'bg-amber-100 text-amber-700',
};

/** Resolves the account holder and card number for a transaction row. */
function getTransactionHolder(row: TransactionSummaryType) {
    const isCustomer = !!row.customerLoyaltyCardId || (!row.debtorLoyaltyCardId && !!row.customerLoyaltyCard);

    if (isCustomer) {
        const customerCard = row.customerLoyaltyCard;
        return {
            kind: 'Customer',
            name: customerCard?.customer?.name || row.customer?.name || 'N/A',
            cardNumber: customerCard?.loyaltyCard?.cardNumber || '',
        };
    }

    const debtorCard = row.debtorLoyaltyCard;
    return {
        kind: 'Debtor',
        name: debtorCard?.CompanyDebtor?.name || row.debtor?.name || 'N/A',
        cardNumber: debtorCard?.loyaltyCard?.cardNumber || '',
    };
}

export default function PointsComparison() {
    const initialFilters = { fromDate: '', toDate: '' };
    const {
        filters,
        setFilters,
        appliedFilters,
        handleFilters,
        clearFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<FilterProps & { fromDate: string; toDate: string }>(initialFilters);

    // Both endpoints share one filter object so the summary and the list describe the
    // same period. An empty bound is omitted, which the backend reads as all time.
    const dateParams = buildLoyaltyReportDateParams(appliedFilters?.fromDate, appliedFilters?.toDate);

    const pointsQuery = useGetReports({
        reportUrl: 'pointsComparison',
        label: 'POINTS_COMPARISON',
        payload: dateParams,
    });

    const transactionsQuery = useGetReports({
        reportUrl: 'transactionSummary',
        label: 'TRANSACTION_SUMMARY',
        payload: {
            limit: pagination.pageSize,
            offset: pagination.pageIndex * pagination.pageSize,
            ...dateParams,
        },
    });

    // The aggregate may arrive nested (`data`), flat, or under `summary`, so resolve it
    // before reading. When a 304 / empty body arrives the response carries no points fields
    // (`hasFields` is false) and we keep the last valid totals instead of flashing zeros.
    const comparisonData = resolvePointsComparisonData(pointsQuery.data);
    const hasFields = hasPointsComparisonFields(comparisonData);
    const lastTotalsRef = useRef<PointsComparisonTotals>(EMPTY_POINTS_COMPARISON_TOTALS);
    useEffect(() => {
        if (hasFields) {
            lastTotalsRef.current = getPointsComparisonTotals(comparisonData);
        }
    }, [hasFields, comparisonData]);
    const totals = hasFields ? getPointsComparisonTotals(comparisonData) : lastTotalsRef.current;

    const rows = transactionsQuery.data?.data?.rows || [];
    const totalRowCount = transactionsQuery.data?.data?.count || 0;
    const hasPeriod = !!appliedFilters?.fromDate || !!appliedFilters?.toDate;
    const periodLabel = hasPeriod
        ? `${appliedFilters?.fromDate ? moment(appliedFilters.fromDate).format('DD MMM YYYY') : 'Start'} → ${
              appliedFilters?.toDate ? moment(appliedFilters.toDate).format('DD MMM YYYY') : 'Today'
          }`
        : 'All-time loyalty activity';

    const errorMessage =
        (pointsQuery?.error as any)?.response?.data?.message ||
        (pointsQuery?.error as any)?.message ||
        (transactionsQuery?.error as any)?.response?.data?.message ||
        (transactionsQuery?.error as any)?.message;

    const columns: ColumnDef<TransactionSummaryType>[] = [
        {
            id: 'date',
            header: 'Date',
            cell: ({ row }) => {
                const date = row.original.transactionDate || row.original.createdAt;
                return (
                    <span className="whitespace-nowrap">{date ? moment(date).format('DD MMM YYYY HH:mm') : 'N/A'}</span>
                );
            },
        },
        {
            id: 'holder',
            header: 'Customer / Debtor',
            cell: ({ row }) => {
                const holder = getTransactionHolder(row.original);
                return (
                    <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                            <User className="!h-4 !w-4" />
                            {holder.name}
                        </div>
                        <div className="text-xs text-gray-500">{holder.kind}</div>
                    </div>
                );
            },
        },
        {
            id: 'cardNumber',
            header: 'Card No.',
            cell: ({ row }) => {
                const holder = getTransactionHolder(row.original);
                return (
                    <div className="flex items-center gap-2 whitespace-nowrap">
                        <CreditCard className="!h-4 !w-4" />
                        {holder.cardNumber || 'N/A'}
                    </div>
                );
            },
        },
        {
            id: 'type',
            header: 'Type',
            cell: ({ row }) => {
                const type = row.original.transactionType;
                return (
                    <Badge className={cn('text-xs font-semibold', typeStyles[type] || 'bg-gray-100 text-gray-700')}>
                        {formatLabel(type)}
                    </Badge>
                );
            },
        },
        {
            id: 'points',
            header: 'Points +/-',
            cell: ({ row }) => {
                const signed = getSignedPoints(row.original);
                return (
                    <span className={cn('font-semibold', signed < 0 ? 'text-red-600' : 'text-green-700')}>
                        {signed > 0 ? `+${formatPoints(signed)}` : formatPoints(signed)}
                    </span>
                );
            },
        },
        {
            id: 'reference',
            header: 'Reference',
            cell: ({ row }) => {
                const referenceType = row.original.referenceTypeLabel || row.original.referenceType;
                const documentNumber = row.original.referenceDetails?.documentNumber || row.original.referenceId;
                return (
                    <div className="space-y-0.5">
                        <div>{referenceType ? formatLabel(referenceType) : '—'}</div>
                        {documentNumber ? <div className="text-xs text-gray-500">{documentNumber}</div> : null}
                    </div>
                );
            },
        },
        {
            id: 'user',
            header: 'User',
            cell: ({ row }) => {
                const userDetails = row.original.userDetails;
                const userName = [userDetails?.firstName, userDetails?.surname].filter(Boolean).join(' ').trim();
                return (
                    <span className="whitespace-nowrap">
                        {userDetails?.name || userName || row.original.user?.name || row.original.createdBy || '—'}
                    </span>
                );
            },
        },
    ];

    const breakdownRows = [
        { label: 'Earned', value: totals.earned, tone: 'text-green-700' },
        { label: 'Redeemed', value: totals.redeemed, tone: 'text-red-700' },
        { label: 'Adjustments', value: totals.adjustments, tone: 'text-blue-700' },
        { label: 'Return Reversals', value: totals.returnReversals, tone: 'text-amber-700' },
    ];

    // Only a genuinely empty period shows the empty state: every aggregate bucket is zero
    // and the paginated transaction list has no rows at all.
    const showEmptyState =
        !pointsQuery.isLoading &&
        !transactionsQuery.isLoading &&
        !totals.hasMovement &&
        totalRowCount === 0 &&
        rows.length === 0;

    return (
        <PageLoader isLoading={pointsQuery.isLoading || transactionsQuery.isLoading}>
            <div className="space-y-4 p-3">
                <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Points Comparison</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-3">
                        <TableDateFilter filters={filters} setFilters={setFilters} />
                        <Button onClick={() => handleFilters(filters)}>Apply</Button>
                        {showClearButton && (
                            <Button variant="outline" onClick={clearFilters}>
                                Clear
                            </Button>
                        )}
                        <span className="text-sm font-medium text-gray-600">{periodLabel}</span>
                    </CardContent>
                </Card>

                {errorMessage && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {errorMessage}
                    </div>
                )}

                {showEmptyState ? (
                    <Card className="shadow-sm">
                        <CardContent className="flex flex-col items-center justify-center gap-2 p-10 text-center">
                            <Scale className="h-8 w-8 text-gray-400" />
                            <p className="text-sm font-semibold text-gray-700">No loyalty points activity</p>
                            <p className="text-xs text-gray-500">
                                There is no earned, redeemed, adjusted or reversed activity for{' '}
                                {periodLabel.toLowerCase()}.
                            </p>
                        </CardContent>
                    </Card>
                ) : (
                    <DataTable
                        query={transactionsQuery}
                        data={rows}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                        totalRowCount={totalRowCount}
                        emptyMessage={
                            <div className="p-4 text-center text-gray-500">
                                No loyalty transactions for this period.
                            </div>
                        }
                    >
                        <div className="space-y-4">
                            <div className="grid gap-3 md:grid-cols-3">
                                <Card className="shadow-sm">
                                    <CardContent className="flex items-center gap-3 p-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                                            <HandCoins className="h-5 w-5 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500">Total Earned</p>
                                            <p className="text-xl font-bold text-green-700">
                                                {formatPoints(totals.earned)} points
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="shadow-sm">
                                    <CardContent className="flex items-center gap-3 p-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                                            <Gift className="h-5 w-5 text-red-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500">Total Redeemed</p>
                                            <p className="text-xl font-bold text-red-700">
                                                {formatPoints(totals.redeemed)} points
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="shadow-sm">
                                    <CardContent className="flex items-center gap-3 p-4">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                                            <Scale className="h-5 w-5 text-blue-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500">Net Movement</p>
                                            <p
                                                className={cn(
                                                    'text-xl font-bold',
                                                    totals.netMovement < 0 ? 'text-red-700' : 'text-blue-700',
                                                )}
                                            >
                                                {formatPoints(totals.netMovement)} points
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="overflow-hidden rounded-md border">
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-100 text-left text-xs">
                                        <tr>
                                            <th className="p-2">Movement</th>
                                            <th className="p-2 text-right">Points</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {breakdownRows.map((item) => (
                                            <tr key={item.label} className="border-t">
                                                <td className="p-2">{item.label}</td>
                                                <td className={cn('p-2 text-right font-semibold', item.tone)}>
                                                    {formatPoints(item.value)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <CalendarDays className="h-4 w-4 text-gray-500" />
                                <h3 className="text-sm font-semibold text-gray-700">Transactions</h3>
                            </div>
                        </div>
                    </DataTable>
                )}
            </div>
        </PageLoader>
    );
}
