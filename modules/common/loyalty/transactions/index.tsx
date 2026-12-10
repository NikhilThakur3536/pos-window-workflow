import { useMemo, useState } from 'react';
import { Eye, Gift, HandCoins, SlidersHorizontal, Tags, User } from 'lucide-react';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    useGetLoyaltyTransactions,
    FilterProps,
    LoyaltyTransactionDetails,
    getSignedPoints,
    type LoyaltyTransactionType,
} from '@/api-queries/loyalty/transactions';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { CustomerLoyaltyCardSelect, DebtorLoyaltyCardSelect } from '@/components/custom-components/loyalty-card-select';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import moment from 'moment';
import { useHasLoyaltyPointsAdjust } from '@/api-queries/security';
import AdjustLoyaltyPointsDialog from '../components/adjust-loyalty-points-dialog';
import LoyaltyTransactionDetailDialog from './transaction-detail-dialog';

const TRANSACTION_TYPE_FILTERS = [
    { label: 'All types', value: 'ALL' },
    { label: 'Earned', value: 'EARN' },
    { label: 'Redeemed', value: 'REDEEM' },
    { label: 'Other', value: 'OTHER' },
    { label: 'Adjustment', value: 'ADJUST' },
];

const HOLDER_TYPE_FILTERS = [
    { label: 'All holders', value: 'ALL' },
    { label: 'Customer', value: 'CUSTOMER' },
    { label: 'Debtor', value: 'DEBTOR' },
];

const typeStyles: Record<string, string> = {
    EARN: 'bg-green-100 text-green-700',
    REDEEM: 'bg-red-100 text-red-700',
    OTHER: 'bg-blue-100 text-blue-700',
    ADJUST: 'bg-amber-100 text-amber-800',
    REVERSAL: 'bg-purple-100 text-purple-700',
};

const typeIcon = (type?: LoyaltyTransactionType) => {
    const value = (type || '').toUpperCase();
    if (value.includes('EARN')) return <HandCoins className="!h-4 !w-4" />;
    if (value.includes('REDEEM')) return <Gift className="!h-4 !w-4" />;
    if (value.includes('ADJUST')) return <SlidersHorizontal className="!h-4 !w-4" />;
    return <Tags className="!h-4 !w-4" />;
};

const typeLabel = (type?: string) => {
    if (!type) return '—';
    return type
        .replaceAll('_', ' ')
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

const LoyaltyTransactions = () => {
    const { canAdjust } = useHasLoyaltyPointsAdjust();
    const [detailId, setDetailId] = useState<string | undefined>();
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [adjustAccount, setAdjustAccount] = useState<{
        ownerType: 'CUSTOMER' | 'DEBTOR';
        accountId: string;
        holderName: string;
        cardNumber?: string;
        balance: number;
    } | null>(null);

    const initialFilters = {
        search: '',
        transactionType: 'ALL',
        holderType: 'ALL',
        customerLoyaltyCardId: '',
        debtorLoyaltyCardId: '',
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
    } = useTableFilters<FilterProps & { transactionType: string }>(initialFilters);

    // The holder-type filter decides which card filter is meaningful. It is applied through
    // `handleFilters`, so the visible state (`filters`) and the applied state stay in sync.
    const appliedHolderType = appliedFilters?.holderType || 'ALL';
    const visibleHolderType = filters.holderType || 'ALL';
    const showCustomerCard = visibleHolderType === 'ALL' || visibleHolderType === 'CUSTOMER';
    const showDebtorCard = visibleHolderType === 'ALL' || visibleHolderType === 'DEBTOR';

    const query = useGetLoyaltyTransactions({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.transactionType && appliedFilters.transactionType !== 'ALL'
            ? { status: appliedFilters.transactionType }
            : {}),
        ...(appliedHolderType !== 'ALL' ? { holderType: appliedHolderType } : {}),
        ...((appliedHolderType === 'ALL' || appliedHolderType === 'CUSTOMER') && appliedFilters?.customerLoyaltyCardId
            ? { customerLoyaltyCardId: appliedFilters.customerLoyaltyCardId }
            : {}),
        ...((appliedHolderType === 'ALL' || appliedHolderType === 'DEBTOR') && appliedFilters?.debtorLoyaltyCardId
            ? { debtorLoyaltyCardId: appliedFilters.debtorLoyaltyCardId }
            : {}),
    });
    const { data: loyaltyTransactions, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    // Filtering by type is also applied locally so the table stays correct even when the
    // backend treats the status/type filter differently from the UI label.
    const rows = useMemo(() => {
        const data = loyaltyTransactions?.data?.rows || [];
        if (!appliedFilters?.transactionType || appliedFilters.transactionType === 'ALL') return data;
        return data.filter((row) => row.transactionType === appliedFilters.transactionType);
    }, [loyaltyTransactions?.data?.rows, appliedFilters?.transactionType]);

    const getHolder = (row: LoyaltyTransactionDetails) =>
        row.customerLoyaltyCard?.customer || row.customer || row.debtorLoyaltyCard?.CompanyDebtor || row.debtor || null;

    const columns: ColumnDef<LoyaltyTransactionDetails>[] = [
        {
            id: 'date',
            header: 'Date / Time',
            cell: ({ row }) => {
                const date = row.original.transactionDate || row.original.createdAt;
                return (
                    <div className="text-xs">
                        <div>{date ? moment(date).format('DD MMM YYYY') : 'N/A'}</div>
                        <div className="text-gray-500">{date ? moment(date).format('HH:mm') : ''}</div>
                    </div>
                );
            },
        },
        {
            id: 'holder',
            header: 'Holder',
            cell: ({ row }) => {
                const holder = getHolder(row.original);
                const isCustomer = !!row.original.customerLoyaltyCardId || !!row.original.customerId;
                return (
                    <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2 font-medium">
                            <User className="!h-4 !w-4" />
                            {holder?.name || '—'}
                        </div>
                        <div className="text-gray-500">
                            {isCustomer ? 'Customer' : 'Debtor'}
                            {holder && 'phone' in holder && holder.phone ? ` • ${holder.phone}` : ''}
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'card',
            header: 'Card',
            cell: ({ row }) => {
                const card =
                    row.original.customerLoyaltyCard?.loyaltyCard || row.original.debtorLoyaltyCard?.loyaltyCard;
                return (
                    <div className="text-xs">
                        <div>{card?.name || '—'}</div>
                        <div className="font-mono text-gray-500">{card?.cardNumber || '—'}</div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'transactionType',
            header: 'Type',
            cell: ({ row }) => (
                <Badge className={typeStyles[row.original.transactionType] || 'bg-gray-100 text-gray-700'}>
                    <span className="mr-1">{typeIcon(row.original.transactionType)}</span>
                    {typeLabel(row.original.transactionType)}
                </Badge>
            ),
        },
        {
            id: 'points',
            header: 'Points',
            cell: ({ row }) => {
                const absolute = Math.abs(Number(row.original.points) || 0);
                const signed = getSignedPoints(row.original);
                return (
                    <div className="text-xs">
                        <div className="font-semibold">{absolute}</div>
                        <div className={signed < 0 ? 'text-red-600' : 'text-green-700'}>
                            {signed > 0 ? `+${signed}` : signed} signed
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'reference',
            header: 'Reference',
            cell: ({ row }) => {
                const referenceLabel = row.original.referenceTypeLabel || row.original.referenceType;
                const documentNumber = row.original.referenceDetails?.documentNumber;
                return (
                    <div className="max-w-[180px] text-xs">
                        <div>{typeLabel(referenceLabel)}</div>
                        <div className="truncate text-gray-500">{documentNumber || row.original.referenceId || '—'}</div>
                        {row.original.reversalOfTransactionId && (
                            <div className="text-amber-700">Reversal of {row.original.reversalOfTransactionId}</div>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'remarks',
            header: 'Remarks',
            cell: ({ row }) => (
                <div className="max-w-[200px] truncate text-xs text-gray-600">{row.original.remarks || '—'}</div>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => {
                const account = row.original.customerLoyaltyCard || row.original.debtorLoyaltyCard;
                const ownerType = row.original.customerLoyaltyCardId ? 'CUSTOMER' : 'DEBTOR';
                const holder = getHolder(row.original);
                return (
                    <div className="flex items-center justify-center gap-1">
                        <Button
                            variant="ghost"
                            size="sm"
                            title="View transaction"
                            className="h-8 w-8 p-0"
                            onClick={() => {
                                setDetailId(row.original.id);
                                setIsDetailOpen(true);
                            }}
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        {canAdjust && account?.id && (
                            <Button
                                variant="ghost"
                                size="sm"
                                title="Adjust points"
                                className="h-8 w-8 p-0"
                                onClick={() =>
                                    setAdjustAccount({
                                        ownerType,
                                        accountId: account.id,
                                        holderName: holder?.name || 'Selected account',
                                        cardNumber: account.loyaltyCard?.cardNumber,
                                        balance: Number(account.availablePoints || 0),
                                    })
                                }
                            >
                                <SlidersHorizontal className="h-4 w-4" />
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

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
                <DataTable
                    query={query}
                    data={rows}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex w-full flex-wrap items-center gap-2">
                            <Input
                                placeholder="Search by holder, membership, card name or card number"
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="!max-w-sm"
                            />
                            <Select
                                value={filters.transactionType || 'ALL'}
                                onValueChange={(value) => handleFilters({ ...filters, transactionType: value })}
                            >
                                <SelectTrigger className="w-[170px]">
                                    <SelectValue placeholder="Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {TRANSACTION_TYPE_FILTERS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={filters.holderType || 'ALL'}
                                onValueChange={(value) =>
                                    handleFilters({
                                        ...filters,
                                        holderType: value,
                                        // Drop the card filter that no longer belongs to the chosen holder type.
                                        ...(value === 'CUSTOMER' ? { debtorLoyaltyCardId: '' } : {}),
                                        ...(value === 'DEBTOR' ? { customerLoyaltyCardId: '' } : {}),
                                    })
                                }
                            >
                                <SelectTrigger className="w-[150px]">
                                    <SelectValue placeholder="Holder" />
                                </SelectTrigger>
                                <SelectContent>
                                    {HOLDER_TYPE_FILTERS.map((option) => (
                                        <SelectItem key={option.value} value={option.value}>
                                            {option.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            {showCustomerCard && (
                                <CustomerLoyaltyCardSelect
                                    value={filters.customerLoyaltyCardId || ''}
                                    onChange={(id) => handleFilters({ ...filters, customerLoyaltyCardId: id })}
                                />
                            )}
                            {showDebtorCard && (
                                <DebtorLoyaltyCardSelect
                                    value={filters.debtorLoyaltyCardId || ''}
                                    onChange={(id) => handleFilters({ ...filters, debtorLoyaltyCardId: id })}
                                />
                            )}
                            <FilterActionButtons
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                    </div>
                </DataTable>

                <LoyaltyTransactionDetailDialog
                    open={isDetailOpen}
                    onClose={() => setIsDetailOpen(false)}
                    transactionId={detailId}
                    fallback={rows.find((row) => row.id === detailId) || null}
                />

                {adjustAccount && canAdjust && (
                    <AdjustLoyaltyPointsDialog
                        open={!!adjustAccount}
                        onClose={() => setAdjustAccount(null)}
                        ownerType={adjustAccount.ownerType}
                        accountId={adjustAccount.accountId}
                        holderName={adjustAccount.holderName}
                        cardNumber={adjustAccount.cardNumber}
                        currentBalance={adjustAccount.balance}
                    />
                )}
            </div>
        </PageLoader>
    );
};

export default LoyaltyTransactions;
