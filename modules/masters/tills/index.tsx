import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Edit, Trash2, Plus, RotateCcw } from 'lucide-react';
import { useAuthUser } from '@/stores/auth-user.store';
import TillForm from './till-form';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    useGetTills,
    FilterProps,
    TillDetails,
    useRemoveTill,
    useResetTillInstallation,
} from '@/api-queries/masters/tills';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { getTerminalErrorMessage } from '@/utils/terminal-errors';

const TillsList = () => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const isAdmin = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.group?.name?.toLowerCase() === 'admin');
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [selectedItem, setSelectedItem] = useState<TillDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isResetOpen, setIsResetOpen] = useState(false);
    const [registeredInstallationId, setRegisteredInstallationId] = useState('');
    const [resetReason, setResetReason] = useState('');
    const resetInstallation = useResetTillInstallation();

    const initialFilters = {
        search: '',
        scope: 'ALL' as FilterProps['scope'],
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
    } = useTableFilters<FilterProps>(initialFilters);

    const query = useGetTills({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
        scope: appliedFilters?.scope || 'ALL',
    });
    const { data: tills, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const columns: ColumnDef<TillDetails>[] = [
        {
            accessorKey: 'tillNumber',
            header: (data) => <TableHeaderToggle {...data}>Till Number</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('tillNumber')}</div>,
        },
        {
            accessorKey: 'name',
            header: (data) => <TableHeaderToggle {...data}>Till Name</TableHeaderToggle>,
            cell: ({ row }) => {
                const value = row.getValue('name') as string;
                return <div>{value || 'N/A'}</div>;
            },
        },
        {
            id: 'scope',
            header: (data) => <TableHeaderToggle {...data}>Scope</TableHeaderToggle>,
            cell: ({ row }) => {
                const isStore = !!row.original.companyDebtorId;
                return isStore ? (
                    <Badge variant="outline" className="bg-blue-50 text-blue-700">
                        Store
                    </Badge>
                ) : (
                    <Badge variant="outline" className="bg-gray-50 text-gray-700">
                        Company
                    </Badge>
                );
            },
        },
        {
            id: 'companyDebtor',
            header: (data) => <TableHeaderToggle {...data}>Store</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.companyDebtor?.name || '—'}</div>,
        },
        {
            accessorKey: 'cashThreshold',
            header: (data) => <TableHeaderToggle {...data}>Cash Threshold</TableHeaderToggle>,
            cell: ({ row }) => {
                const threshold = row.original.cashThreshold;
                return (
                    <div className="text-right">
                        {threshold === null || threshold === undefined || threshold === ''
                            ? '—'
                            : `${currencySymbol} ${Number(threshold).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                    </div>
                );
            },
        },
        {
            accessorKey: 'balanceStatus',
            header: (data) => <TableHeaderToggle {...data}>Balance</TableHeaderToggle>,
            cell: ({ row }) => {
                const balance = row.original.balanceStatus;
                const currentBalance = row.original.currentBalance;
                const displayValue =
                    currentBalance !== null && currentBalance !== undefined
                        ? `${currencySymbol} ${Number(currentBalance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                        : null;
                if (!balance && !displayValue) return <div className="text-muted-foreground">—</div>;
                if (balance?.isAboveThreshold) {
                    return (
                        <Badge variant="outline" className="bg-red-50 text-red-700">
                            {displayValue || '—'} · +{currencySymbol}
                            {Number(balance.excess || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </Badge>
                    );
                }
                return (
                    <Badge variant="outline" className="bg-green-50 text-green-700">
                        {displayValue || 'OK'}
                    </Badge>
                );
            },
        },
        {
            id: 'actions',
            header: ({ column }) => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    {isAdmin && (
                        <Button
                            variant="ghost"
                            size="sm"
                            title="Reset EXE installation"
                            aria-label="Reset EXE installation"
                            onClick={(event) => {
                                event.stopPropagation();
                                setSelectedItem(row.original);
                                setRegisteredInstallationId('');
                                setResetReason('');
                                setIsResetOpen(true);
                            }}
                            className="h-8 w-8 p-0"
                        >
                            <RotateCcw className="h-4 w-4" />
                        </Button>
                    )}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.TILLS.code,
                                    [SYSTEM_PERMISSIONS.UPDATE],
                                )
                            ) {
                                e.stopPropagation();
                                onEditData(row.original);
                            } else {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                        }}
                        className="h-8 w-8 p-0"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>

                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.TILLS.code,
                                    [SYSTEM_PERMISSIONS.DELETE],
                                )
                            ) {
                                e.preventDefault();
                                setSelectedItem(row.original);
                                setIsDeleteOpen(true);
                            } else {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                        }}
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<TillDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: TillDetails) => {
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
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    const { mutate: removeTill } = useRemoveTill();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeTill(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    toast.success('Till deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response.data.message || 'Internal Server Error!');
                },
            });
    };

    const handleResetInstallation = () => {
        const terminalId = selectedItem?.terminalId?.trim();
        const installationId = registeredInstallationId.trim();
        const reason = resetReason.trim();
        if (!terminalId || !installationId || !reason) {
            toast.error('Terminal ID, registered installation ID, and reset reason are required.');
            return;
        }
        if (reason.length > 200) {
            toast.error('Reset reason cannot exceed 200 characters.');
            return;
        }
        resetInstallation.mutate(
            { terminalId, installationId, reason },
            {
                onSuccess: (response) => {
                    if (!response.success) {
                        toast.error(getTerminalErrorMessage(response.message, 'Installation reset failed.'));
                        return;
                    }
                    toast.success(response.message || 'Installation registration reset.');
                    setIsResetOpen(false);
                    setSelectedItem(null);
                },
                onError: (error) => {
                    const apiError = error as typeof error & {
                        response?: { data?: { message?: string; error?: string } };
                    };
                    toast.error(
                        getTerminalErrorMessage(
                            apiError.response?.data?.message || apiError.response?.data?.error || apiError.message,
                            'Installation reset failed.',
                        ),
                    );
                },
            },
        );
    };

    const onClosePermissionDenied = () => {
        setIsPermissionDeniedOpen(false);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-4">
                <DataTable
                    query={query}
                    data={tills?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by till name, code or terminal id..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="!max-w-sm"
                            />
                            <Select
                                value={filters.scope || 'ALL'}
                                onValueChange={(value) => setFilters({ ...filters, scope: value as FilterProps['scope'] })}
                            >
                                <SelectTrigger className="h-9 w-[150px]">
                                    <SelectValue placeholder="All scopes" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="ALL">All scopes</SelectItem>
                                    <SelectItem value="COMPANY">Company</SelectItem>
                                    <SelectItem value="STORE">Store</SelectItem>
                                </SelectContent>
                            </Select>
                            <FilterActionButtons
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                        <Button
                            onClick={() => {
                                if (
                                    hasPermission(
                                        userGroupPermissions,
                                        SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.TILLS.code,
                                        [SYSTEM_PERMISSIONS.CREATE],
                                    )
                                ) {
                                    onAddData();
                                } else {
                                    setIsPermissionDeniedOpen(true);
                                    return;
                                }
                            }}
                            className="flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Register Till
                        </Button>
                    </div>
                </DataTable>

                <TillForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete ${selectedItem?.name}`}
                    onConfirm={handleDelete}
                />

                <Dialog open={isResetOpen} onOpenChange={setIsResetOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Reset EXE Installation</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                            <p className="text-sm text-muted-foreground">
                                Complete cashier handover and logout before resetting this terminal registration.
                            </p>
                            <div className="space-y-2">
                                <Label>Terminal ID</Label>
                                <Input readOnly value={selectedItem?.terminalId || ''} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="reset-installation-id">Current registered installation ID</Label>
                                <Input
                                    id="reset-installation-id"
                                    value={registeredInstallationId}
                                    onChange={(event) => setRegisteredInstallationId(event.target.value)}
                                    required
                                />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="reset-installation-reason">Reason (required, maximum 200 characters)</Label>
                                <Input
                                    id="reset-installation-reason"
                                    value={resetReason}
                                    maxLength={200}
                                    onChange={(event) => setResetReason(event.target.value)}
                                    required
                                />
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button type="button" variant="outline" onClick={() => setIsResetOpen(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    variant="destructive"
                                    onClick={handleResetInstallation}
                                    disabled={resetInstallation.isPending}
                                >
                                    {resetInstallation.isPending ? 'Resetting…' : 'Reset Installation'}
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={onClosePermissionDenied}
                options={{ description: "You don't have access to add/update the tills." }}
            />
        </PageLoader>
    );
};

export default TillsList;
