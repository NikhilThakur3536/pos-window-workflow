import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Plus, Power, Printer, History, ScanLine, UserPlus } from 'lucide-react';
import LoyaltyCardForm from './loyalty-card-form';
import LoyaltyCardLabelDialog from './loyalty-card-label-dialog';
import LoyaltyCardHistoryDialog from './loyalty-card-history-dialog';
import ResolveLoyaltyCardDialog from './resolve-loyalty-card-dialog';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    useGetLoyaltyCards,
    FilterProps,
    useRemoveLoyaltyCard,
    useUpdateLoyaltyCard,
    LoyaltyCardDetails,
    getCardAssignments,
    getAssignmentHolderName,
    formatLoyaltyPoints,
} from '@/api-queries/loyalty/loyalty-cards';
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
import IssueLoyaltyCardDialog from '../../components/issue-loyalty-card-dialog';

const STATUS_FILTERS = [
    { label: 'All statuses', value: 'ALL' },
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Blocked', value: 'INACTIVE' },
];

const LoyaltyCards = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [selectedItem, setSelectedItem] = useState<LoyaltyCardDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [labelCard, setLabelCard] = useState<LoyaltyCardDetails | null>(null);
    const [historyCard, setHistoryCard] = useState<LoyaltyCardDetails | null>(null);
    const [isResolveOpen, setIsResolveOpen] = useState(false);
    const [isIssueOpen, setIsIssueOpen] = useState(false);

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

    const query = useGetLoyaltyCards({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        ...(appliedFilters?.status && appliedFilters.status !== 'ALL' ? { status: appliedFilters.status } : {}),
    });
    const { data: loyaltyCards, isLoading } = query;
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

    const { mutate: updateCard } = useUpdateLoyaltyCard();

    const columns: ColumnDef<LoyaltyCardDetails>[] = [
        {
            accessorKey: 'name',
            header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle>,
            cell: ({ row }) => <div className="font-medium">{row.original.name}</div>,
        },
        {
            accessorKey: 'cardNumber',
            header: 'Card Number',
            cell: ({ row }) => <div className="font-mono">{row.original.cardNumber || 'N/A'}</div>,
        },
        {
            accessorKey: 'barcode',
            header: 'Barcode',
            cell: ({ row }) => <div className="font-mono">{row.original.barcode || 'N/A'}</div>,
        },
        {
            id: 'holder',
            header: 'Holder / Assignment',
            cell: ({ row }) => {
                const assignments = getCardAssignments(row.original);
                if (!assignments.length) return <span className="text-gray-400">Unissued</span>;
                return (
                    <div className="space-y-1 text-xs">
                        {assignments.map((assignment) => {
                            const name = getAssignmentHolderName(assignment) || 'Assigned';
                            const membership = assignment.membership?.name;
                            const ownerLabel =
                                assignment.ownerType === 'DEBTOR'
                                    ? 'Debtor'
                                    : assignment.ownerType === 'CUSTOMER'
                                      ? 'Customer'
                                      : undefined;
                            return (
                                <div key={assignment.id}>
                                    <div className="font-medium">{name}</div>
                                    <div className="text-gray-500">
                                        {[ownerLabel, membership].filter(Boolean).join(' • ') || '—'}
                                        {assignment.availablePoints !== undefined
                                            ? ` • ${formatLoyaltyPoints(assignment.availablePoints)} pts`
                                            : ''}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                );
            },
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    className={
                        row.original.status === 'ACTIVE' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                    }
                >
                    {row.original.status === 'ACTIVE' ? 'Active' : 'Blocked'}
                </Badge>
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
                        title={row.original.status === 'ACTIVE' ? 'Block card' : 'Activate card'}
                        className="h-8 w-8 p-0"
                        onClick={() => {
                            if (!canUpdate) {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                            updateCard(
                                {
                                    id: row.original.id,
                                    status: row.original.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE',
                                },
                                {
                                    onSuccess: (data) =>
                                        data.success
                                            ? toast.success('Card status updated')
                                            : toast.error(data.message || 'Card status update failed'),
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
                        title="Print label"
                        className="h-8 w-8 p-0"
                        onClick={() => setLabelCard(row.original)}
                    >
                        <Printer className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Setup history"
                        className="h-8 w-8 p-0"
                        onClick={() => setHistoryCard(row.original)}
                    >
                        <History className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        title="Edit descriptive fields"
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
                        title="Delete unissued card"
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
    const [editData, setEditData] = useState<LoyaltyCardDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: LoyaltyCardDetails) => {
        setEditData(data);
        setSelectedItem(null);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleFilters(filters);
    };

    const { mutate: removeCard } = useRemoveLoyaltyCard();

    const handleDelete = () => {
        if (!selectedItem?.id) return;
        removeCard(selectedItem.id, {
            onSuccess: () => {
                setSelectedItem(null);
                setIsDeleteOpen(false);
                toast.success('Loyalty Card deleted successfully');
            },
            onError: (error: any) => {
                const message = error?.response?.data?.message || 'Internal Server Error!';
                setIsDeleteOpen(false);
                toast.error(message, {
                    description: /assign|issue|use/i.test(message)
                        ? 'Issued cards cannot be deleted. Block or replace the card instead.'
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
                            placeholder="Search by card name, number or barcode..."
                            value={filters.search || ''}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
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
                    <div className="flex gap-2">
                        <Button variant="outline" onClick={() => setIsResolveOpen(true)} className="gap-2">
                            <ScanLine className="h-4 w-4" />
                            Scan / Resolve
                        </Button>
                        <Button
                            variant="outline"
                            className="gap-2"
                            onClick={() => {
                                if (!canCreate) {
                                    setIsPermissionDeniedOpen(true);
                                    return;
                                }
                                setIsIssueOpen(true);
                            }}
                        >
                            <UserPlus className="h-4 w-4" />
                            Issue Card
                        </Button>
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
                            Add Loyalty Card
                        </Button>
                    </div>
                </div>

                <DataTable
                    query={query}
                    data={loyaltyCards?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />

                <LoyaltyCardForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />
                <LoyaltyCardLabelDialog open={!!labelCard} onClose={() => setLabelCard(null)} card={labelCard} />
                <LoyaltyCardHistoryDialog
                    open={!!historyCard}
                    onClose={() => setHistoryCard(null)}
                    card={historyCard}
                />
                <ResolveLoyaltyCardDialog open={isResolveOpen} onClose={() => setIsResolveOpen(false)} />
                {canCreate && <IssueLoyaltyCardDialog open={isIssueOpen} onClose={() => setIsIssueOpen(false)} />}

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete ${selectedItem?.name}?`}
                    onConfirm={handleDelete}
                />
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to maintain loyalty cards." }}
            />
        </PageLoader>
    );
};

export default LoyaltyCards;
