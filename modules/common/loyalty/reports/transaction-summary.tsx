import { DataTable } from '@/components/dynamic-table/data-table';
import { Button } from '@/components/ui/button';
import {
    Barcode,
    Calendar,
    CreditCard,
    Gift,
    HandCoins,
    Mail,
    Phone,
    QrCode,
    Star,
    Tags,
    User,
    Wallet,
    Download,
} from 'lucide-react';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { Input } from '@/components/ui/input';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import {
    buildLoyaltyReportDateParams,
    getPointsComparisonTotals,
    resolvePointsComparisonData,
    type TransactionSummaryType,
    type FilterProps,
    getReports,
    useGetReports,
} from '@/api-queries/loyalty/reports';
import { getSignedPoints } from '@/api-queries/loyalty/transactions';
import { type ColumnDef } from '@tanstack/react-table';
import moment from 'moment';
import TableDateFilter from '@/components/table/table-date-filter';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

const TransactionSummary = () => {
    const initialFilters = {
        fromDate: '',
        toDate: '',
    };

    const {
        filters,
        setFilters,
        handleFilters,
        clearFilters,
        appliedFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<FilterProps & { fromDate: string; toDate: string }>(initialFilters);

    // Both activity endpoints share the same plain `YYYY-MM-DD` filters so the summary
    // and the list always describe one period.
    const dateParams = buildLoyaltyReportDateParams(appliedFilters?.fromDate, appliedFilters?.toDate);

    const query = useGetReports({
        reportUrl: 'transactionSummary',
        label: 'TRANSACTION_SUMMARY',
        payload: {
            limit: pagination.pageSize,
            offset: pagination.pageIndex * pagination.pageSize,
            ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
            ...dateParams,
        },
    });

    const { data: reports, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;
    const queryError = (query?.error as any)?.response?.data?.message || (query?.error as any)?.message || '';

    // These are whole-period aggregate totals from the backend, not a sum of the visible page.
    const pointsComparisonQuery = useGetReports({
        reportUrl: 'pointsComparison',
        label: 'POINTS_COMPARISON',
        payload: dateParams,
    });

    // Resolve across envelope shapes so the summary reads the aggregate, never the rows.
    const pointsTotals = getPointsComparisonTotals(resolvePointsComparisonData(pointsComparisonQuery.data));
    const earn = pointsTotals.earned;
    const redeem = pointsTotals.redeemed;

    const columns: ColumnDef<TransactionSummaryType>[] = [
        {
            accessorKey: 'referenceType',
            header: 'Reference Type',
            cell: ({ row }) => {
                const type = row.original.referenceTypeLabel || row.original.referenceType;
                const documentNumber = row.original.referenceDetails?.documentNumber;
                return (
                    <div className="space-y-0.5">
                        <div className="capitalize">{type?.replaceAll('_', ' ')?.toLowerCase()}</div>
                        {documentNumber ? <div className="text-xs text-gray-500">{documentNumber}</div> : null}
                    </div>
                );
            },
        },
        {
            accessorKey: 'transactionType',
            header: 'Type / Date',
            cell: ({ row }) => {
                const type = row.original.transactionType;
                const date = row.original.transactionDate;

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            {type?.toLowerCase()?.includes('earn') ? (
                                <HandCoins className="!h-4 !w-4" />
                            ) : type?.toLowerCase()?.includes('redeem') ? (
                                <Gift className="!h-4 !w-4" />
                            ) : (
                                <Tags className="!h-4 !w-4" />
                            )}
                            {type}
                        </div>
                        <div className="flex items-center gap-2">
                            <Calendar className="!h-4 !w-4" /> {date ? moment(date).format('Do MMM, YY HH:mm') : 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'user',
            header: 'User Details',
            cell: ({ row }) => {
                if (row.original.customerLoyaltyCardId) {
                    const customer = row?.original?.customerLoyaltyCard?.customer;
                    const name = customer?.name || 'N/A';
                    const email = customer?.email || 'N/A';
                    const contact = customer?.phone || 'N/A';
                    return (
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <User className="!h-4 !w-4" />
                                {name}
                            </div>
                            <div className="flex items-center gap-2">
                                <Phone className="!h-4 !w-4" /> {contact}
                            </div>
                            <div className="flex items-center gap-2">
                                <Mail className="!h-4 !w-4" /> {email}
                            </div>
                        </div>
                    );
                } else {
                    const debtor = row?.original?.debtorLoyaltyCard?.CompanyDebtor;
                    const name = debtor?.name || 'N/A';
                    const accountNumber = debtor?.accountNumber || 'N/A';
                    const contact = debtor?.contact || 'N/A';
                    return (
                        <div className="space-y-1">
                            <div className="flex items-center gap-2">
                                <User className="!h-4 !w-4" />
                                {name}
                            </div>
                            <div className="flex items-center gap-2">
                                <CreditCard className="!h-4 !w-4" /> {accountNumber}
                            </div>
                            <div className="flex items-center gap-2">
                                <Phone className="!h-4 !w-4" /> {contact}
                            </div>
                        </div>
                    );
                }
            },
        },
        {
            accessorKey: 'loyaltyCard',
            header: 'Card Details',
            cell: ({ row }) => {
                const loyaltyCard = row.original.debtorLoyaltyCardId
                    ? row.original.debtorLoyaltyCard
                    : row.original.customerLoyaltyCard;
                const card = loyaltyCard?.loyaltyCard;
                const name = card?.name;
                const cardNumber = card?.cardNumber;
                const barcode = card?.barcode || 'N/A';

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Wallet className="!h-4 !w-4" />
                            {name}
                        </div>
                        <div className="flex items-center gap-2">
                            <CreditCard className="!h-4 !w-4" /> {cardNumber}
                        </div>
                        <div className="flex items-center gap-2">
                            <Barcode className="!h-4 !w-4" /> {barcode}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'membership',
            header: 'Membership Details',
            cell: ({ row }) => {
                const loyaltyCard = row.original.debtorLoyaltyCardId
                    ? row.original.debtorLoyaltyCard
                    : row.original.customerLoyaltyCard;
                const membership = loyaltyCard?.membership;
                const name = membership?.name;
                const code = membership?.code;

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Star className="!h-4 !w-4" />
                            {name}
                        </div>
                        <div className="flex items-center gap-2">
                            <QrCode className="!h-4 !w-4" /> {code}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'points',
            header: 'Points',
            cell: ({ row }) => {
                const loyaltyCard = row.original.debtorLoyaltyCardId
                    ? row.original.debtorLoyaltyCard
                    : row.original.customerLoyaltyCard;
                const absolutePoints = Math.abs(Number(row.original.points) || 0);
                const signedPoints = getSignedPoints(row.original);
                const issueDate = loyaltyCard?.issueDate;
                const expiryDate = loyaltyCard?.expiryDate;

                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <div className="font-semibold">Points :</div>
                            <div className="font-bold">{absolutePoints}</div>
                            <div className={signedPoints < 0 ? 'text-red-600' : 'text-green-700'}>
                                ({signedPoints > 0 ? `+${signedPoints}` : signedPoints})
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="font-semibold">Issue Date :</div>
                            {issueDate ? moment(issueDate).format('DD/MM/YYYY') : 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="font-semibold">Expiry Date :</div>
                            {expiryDate ? moment(expiryDate).format('DD/MM/YYYY') : 'N/A'}
                        </div>
                    </div>
                );
            },
        },
    ];

    async function downloadCSV() {
        try {
            await getReports({
                reportUrl: 'transactionSummary',
                label: 'TRANSACTION_SUMMARY',
                payload: {
                    isCsv: true,
                    ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
                    ...dateParams,
                },
            });
        } catch (error: any) {
            // Includes the backend's 10,000-transaction limit message.
            toast.error(error?.message || 'Unable to download the report');
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                {queryError && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {queryError}
                    </div>
                )}

                <DataTable
                    query={query}
                    data={reports?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <Card className="w-full border border-gray-200 !p-0 shadow-sm">
                        <CardContent className="space-y-2 p-4">
                            <div className="flex flex-wrap items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-100">
                                            <HandCoins className="h-5 w-5 text-green-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500">Total Earned (period)</p>
                                            <p className="text-base font-bold text-green-700">{earn} points</p>
                                        </div>
                                    </div>

                                    <div className="hidden h-8 w-[1px] bg-gray-200 sm:block" />

                                    <div className="flex items-center gap-2">
                                        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-red-100">
                                            <Gift className="h-5 w-5 text-red-600" />
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-500">
                                                Total Redeemed (period)
                                            </p>
                                            <p className="text-base font-bold text-red-700">{redeem} points</p>
                                        </div>
                                    </div>
                                </div>

                                <Badge
                                    className={cn(
                                        'ml-auto text-xs font-semibold',
                                        earn > redeem ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700',
                                    )}
                                >
                                    {earn > 0
                                        ? `${((redeem / earn) * 100).toFixed(2)}% redeemed`
                                        : 'No points activity for this period'}
                                </Badge>
                            </div>

                            <div className="flex items-center justify-between">
                                <div className="flex w-full items-center gap-2">
                                    <Input
                                        placeholder="Search by user, membership & card name, card number"
                                        value={filters.search || ''}
                                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                        onKeyDown={handleKeyDown}
                                        className="!max-w-sm"
                                    />

                                    <TableDateFilter filters={filters} setFilters={setFilters} />

                                    <FilterActionButtons
                                        onApplyFilters={handleApplyFilters}
                                        onClearClick={handleClearSearch}
                                        showClearButton={showClearButton}
                                    />
                                </div>

                                <div>
                                    <Button onClick={downloadCSV} variant={'outline'} size={'sm'}>
                                        <Download /> Download
                                    </Button>
                                </div>
                            </div>

                            <p className="text-[11px] text-gray-500">
                                The summary above covers the selected period. The list below shows the current page
                                only. Exports are limited to 10,000 transactions; choose a shorter period if the backend
                                reports the limit was exceeded.
                            </p>
                        </CardContent>
                    </Card>
                </DataTable>
            </div>
        </PageLoader>
    );
};

export default TransactionSummary;
