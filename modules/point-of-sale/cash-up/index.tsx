import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Eye, Trash2, Plus } from 'lucide-react';
import CashUpForm from './form';
import CashUpViewDialog from './view-dialog';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import {
    CashUpFilterProps,
    CashUpDetails,
    useGetCashUps,
    useRemoveCashUp,
} from '@/api-queries/till-management/cash-up';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';

interface CashUpListProps {
    moduleCode: string;
}

const CashUpList = ({ moduleCode }: CashUpListProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const [selectedItem, setSelectedItem] = useState<CashUpDetails | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [viewData, setViewData] = useState<CashUpDetails | null>(null);

    const initialFilters: CashUpFilterProps = {
        search: '',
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
    } = useTableFilters<CashUpFilterProps>(initialFilters);

    const query = useGetCashUps({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: cashUps, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const formatMoney = (value?: string | null) => {
        const num = Number(value || 0) || 0;
        return `${currencySymbol} ${num.toFixed(2)}`;
    };

    const platformDisplay = (row: CashUpDetails) =>
        row.till?.name || row.till?.tillNumber || row.till?.terminalId || row.tillId || 'N/A';

    const cashTotal = (row: CashUpDetails) =>
        (row.denominations || []).reduce((sum, d) => sum + (Number(d.value) || 0), 0);

    const columns: ColumnDef<CashUpDetails>[] = [
        {
            accessorKey: 'till',
            header: (data) => <TableHeaderToggle {...data}>Platform / Till</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {platformDisplay(row.original)}
                    {row.original.till?.tillNumber && (
                        <div className="text-xs text-muted-foreground">{row.original.till.tillNumber}</div>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'cashUpDate',
            header: (data) => <TableHeaderToggle {...data}>Cash Up Date</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>{row.getValue('cashUpDate') ? moment(row.getValue('cashUpDate')).format('DD/MM/YYYY') : 'N/A'}</div>
            ),
        },
        {
            accessorKey: 'store',
            header: (data) => <TableHeaderToggle {...data}>Store</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.store?.name || 'N/A'}</div>,
        },
        {
            accessorKey: 'shift',
            header: (data) => <TableHeaderToggle {...data}>Shift</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {row.original.shift?.currentShiftNumber
                        ? `Shift ${row.original.shift.currentShiftNumber}`
                        : 'N/A'}
                    {row.original.shift?.status && (
                        <div className="text-xs text-blue-600">{row.original.shift.status}</div>
                    )}
                </div>
            ),
        },
        {
            accessorKey: 'cashFloat',
            header: (data) => <TableHeaderToggle {...data}>Cash Float</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(row.original.cashFloat)}</div>,
        },
        {
            accessorKey: 'discountAmount',
            header: (data) => <TableHeaderToggle {...data}>Discount</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(row.original.discountAmount)}</div>,
        },
        {
            accessorKey: 'couponAmount',
            header: (data) => <TableHeaderToggle {...data}>Coupon</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(row.original.couponAmount)}</div>,
        },
        {
            accessorKey: 'totalAmount',
            header: (data) => <TableHeaderToggle {...data}>Total Counted</TableHeaderToggle>,
            cell: ({ row }) => <div>{formatMoney(String(cashTotal(row.original)))}</div>,
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setViewData(row.original)}
                        className="h-8 w-8 p-0"
                    >
                        <Eye className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setSelectedItem(row.original);
                            setIsDeleteOpen(true);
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
    const [editData, setEditData] = useState<CashUpDetails | null>(null);

    const onAddData = () => {
        setEditData(null);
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

    const { mutate: removeCashUp } = useRemoveCashUp();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeCashUp(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    toast.success('Cash up deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2 p-4">
                <div className="text-lg font-bold">Cash-Up</div>
                <DataTable
                    query={query}
                    data={cashUps?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="mt-2 flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search cash ups..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="!max-w-sm"
                            />
                            <FilterActionButtons
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                        <Button onClick={onAddData} className="flex items-center gap-2">
                            <Plus className="h-4 w-4" />
                            New Cash Up
                        </Button>
                    </div>
                </DataTable>

                <CashUpForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                <CashUpViewDialog data={viewData} onClose={() => setViewData(null)} />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete this cash up?`}
                    onConfirm={handleDelete}
                />
            </div>
        </PageLoader>
    );
};

export default CashUpList;
