import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Plus, Power, Repeat, SlidersHorizontal } from 'lucide-react';
import DebtorLoyaltyCardForm from './debtor-loyalty-card-form';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    useGetDebtorLoyaltyCards,
    FilterProps,
    useRemoveDebtorLoyaltyCard,
    useUpdateDebtorLoyaltyCard,
    DebtorLoyaltyCardDetails,
} from '@/api-queries/loyalty/debtor-cards';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { useHasLoyaltyPointsAdjust } from '@/api-queries/security';
import ReplaceLoyaltyCardDialog from '../../components/replace-loyalty-card-dialog';
import AdjustLoyaltyPointsDialog from '../../components/adjust-loyalty-points-dialog';
import moment from 'moment';

const STATUS_FILTERS = [
    { label: 'All statuses', value: 'ALL' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
];

const DebtorLoyaltyCards = () => {
    const userGroupPermissions = useUsersPermissions();
    const { canAdjust } = useHasLoyaltyPointsAdjust();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [selectedItem, setSelectedItem] = useState<DebtorLoyaltyCardDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [replaceItem, setReplaceItem] = useState<DebtorLoyaltyCardDetails | null>(null);
    const [adjustItem, setAdjustItem] = useState<DebtorLoyaltyCardDetails | null>(null);

    const initialFilters = { search: '', status: 'ALL' };
    const {
        filters,
        setFilters,
        handleFilters,
        clearFilters,
        appliedFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<FilterProps & { status: string }>(initialFilters);

    const query = useGetDebtorLoyaltyCards({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.status && appliedFilters.status !== 'ALL' ? { status: appliedFilters.status } : {}),
    });
    const { data: accounts, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const canCreate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.CREATE,
    ]);
    const canUpdate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.UPDATE,
    ]);
    const canDelete = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.DELETE,
    ]);

    const { mutate: updateAccount } = useUpdateDebtorLoyaltyCard();

    const columns: ColumnDef<DebtorLoyaltyCardDetails>[] = [
        {
            id: 'debtor',
            header: (data) => <TableHeaderToggle {...data}>Debtor</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    <div className="font-medium">{row.original.CompanyDebtor?.name || '—'}</div>
                    <div className="text-xs text-gray-500">
                        {row.original.CompanyDebtor?.accountNumber || row.original.CompanyDebtor?.contact || ''}
                    </div>
                </div>
            ),
        },
        {
            id: 'card',
            header: 'Card',
            cell: ({ row }) => (
                <div>
                    <div>{row.original.loyaltyCard?.name || '—'}</div>
                    <div className="font-mono text-xs text-gray-500">{row.original.loyaltyCard?.cardNumber}</div>
                </div>
            ),
        },
        {
            id: 'membership',
            header: 'Membership',
            cell: ({ row }) => (
                <div>
                    <div>{row.original.membership?.name || '—'}</div>
                    <div className="text-xs text-gray-500">{row.original.membership?.code}</div>
                </div>
            ),
        },
        {
            accessorKey: 'availablePoints',
            header: 'Points',
            cell: ({ row }) => {
                const points = Number(row.original.availablePoints || 0);
                return (
                    <span className={points < 0 ? 'font-semibold text-red-600' : 'font-semibold'}>
                        {points}
                        {points < 0 && <span className="ml-1 text-xs">(redemption blocked)</span>}
                    </span>
                );
            },
        },
        {
            id: 'validity',
            header: 'Validity',
            cell: ({ row }) => (
                <div className="text-xs">
                    <div>
                        Issued: {row.original.issueDate ? moment(row.original.issueDate).format('DD MMM YYYY') : '—'}
                    </div>
                    <div>
                        Expires:{' '}
                        {row.original.expiryDate ? moment(row.original.expiryDate).format('DD MMM YYYY') : 'No expiry'}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <div className="space-y-1">
                    <Badge
                        className={
                            row.original.status === 'ACTIVE'
                                ? 'bg-green-100 text-green-700'
                                : 'bg-gray-200 text-gray-700'
                        }
                    >
                        {row.original.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                    </Badge>
                    {row.original.isExpired && <Badge className="bg-red-100 text-red-700">Expired</Badge>}
                    {row.original.isNotYetActive && (
                        <Badge className="bg-amber-100 text-amber-700">Not yet active</Badge>
                    )}
                </div>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        title={row.original.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            if (!canUpdate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            updateAccount(
                                {
                                    id: row.original.id,
                                    debtorId: row.original.debtorId,
                                    loyaltyCardId: row.original.loyaltyCardId,
                                    membershipId: row.original.membershipId,
                                    status: row.original.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                },
                                {
                                    onSuccess: (data) =>
                                        data.success
                                            ? toast.success('Account status updated')
                                            : toast.error(data.message || 'Account status update failed'),
                                    onError: (error: any) =>
                                        toast.error(error?.response?.data?.message || 'Internal Server Error!'),
                                },
                            );
                        }}
                    >
                        <Power className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Replace card"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            if (!canUpdate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            setReplaceItem(row.original);
                        }}
                    >
                        <Repeat className="h-4 w-4" />
                    </Button>
                    {canAdjust && (
                        <Button
                            variant="ghost"
                            size="sm"
                            title="Adjust points"
                            className="h-8 w-8 p-0"
                            onClick={() => setAdjustItem(row.original)}
                        >
                            <SlidersHorizontal className="h-4 w-4" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Edit"
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            if (!canUpdate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            onEditData(row.original);
                        }}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Delete zero-points account"
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => {
                            if (!canDelete) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            setSelectedItem(row.original);
                            setIsDeleteOpen(true);
                        }}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<DebtorLoyaltyCardDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: DebtorLoyaltyCardDetails) => {
        setEditData(data);
        setSelectedItem(null);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(false);
    };

    const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') handleFilters(filters);
    };

    const { mutate: removeAccount } = useRemoveDebtorLoyaltyCard();

    const handleDelete = () => {
        if (!selectedItem?.id) return;
        removeAccount(selectedItem.id, {
            onSuccess: () => {
                setSelectedItem(null);
                setIsDeleteOpen(false);
                toast.success('Debtor account deleted successfully');
            },
            onError: (error: any) => {
                const message = error?.response?.data?.message || 'Internal Server Error!';
                setIsDeleteOpen(false);
                toast.error(message, {
                    description: /point|transaction|use|assign/i.test(message)
                        ? 'Only an eligible zero-points account can be deleted. Deactivate it instead.'
                        : undefined,
                });
            },
        });
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex w-full items-center gap-2">
                        <Input
                            placeholder="Search by debtor or card..."
                            value={filters.search || ''}
                            onChange={(event) => setFilters({ ...filters, search: event.target.value })}
                            onKeyDown={handleKeyDown}
                            className="!max-w-sm"
                        />
                        <Select
                            value={filters.status || 'ALL'}
                            onValueChange={(value) => handleFilters({ ...filters, status: value })}
                        >
                            <SelectTrigger className="w-[160px]">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUS_FILTERS.map((option) => (
                                    <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <FilterActionButtons
                            onApplyFilters={() => handleFilters(filters)}
                            onClearClick={clearFilters}
                            showClearButton={showClearButton}
                        />
                    </div>
                    <Button
                        className="gap-2"
                        onClick={() => {
                            if (!canCreate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            onAddData();
                        }}
                    >
                        <Plus className="h-4 w-4" />
                        Issue Debtor Card
                    </Button>
                </div>

                <DataTable
                    query={query}
                    data={accounts?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />

                <DebtorLoyaltyCardForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                <ReplaceLoyaltyCardDialog
                    open={!!replaceItem}
                    onClose={() => setReplaceItem(null)}
                    ownerType="DEBTOR"
                    accountId={replaceItem?.id || ''}
                    holderName={replaceItem?.CompanyDebtor?.name}
                    currentCardNumber={replaceItem?.loyaltyCard?.cardNumber}
                    currentMembershipName={replaceItem?.membership?.name}
                />

                <AdjustLoyaltyPointsDialog
                    open={!!adjustItem}
                    onClose={() => setAdjustItem(null)}
                    ownerType="DEBTOR"
                    accountId={adjustItem?.id || ''}
                    holderName={adjustItem?.CompanyDebtor?.name}
                    cardNumber={adjustItem?.loyaltyCard?.cardNumber}
                    currentBalance={Number(adjustItem?.availablePoints || 0)}
                />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete the account for ${selectedItem?.CompanyDebtor?.name || 'this debtor'}?`}
                    onConfirm={handleDelete}
                />
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to maintain debtor loyalty accounts." }}
            />
        </PageLoader>
    );
};

export default DebtorLoyaltyCards;
