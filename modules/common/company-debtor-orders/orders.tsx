'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageLoader } from '@/components/custom-components/PageLoader';
import {
    useGetCompanyDebtorOrderList,
    useGetCompanyDebtorOrderById,
    useCreateCompanyDebtorOrder,
    useUpdateCompanyDebtorOrder,
    useScheduleDelivery,
    useAllocateInventory,
    useConfirmPicked,
    useDispatchOrder,
    useConfirmDelivery,
    useCancelCompanyDebtorOrder,
    useGetCheckingTemplate,
    useGetAllocationPreview,
    ORDER_LIFECYCLE_STATUSES,
    COMPANY_DEBTOR_ORDER_SOURCES,
    type AllocationPreviewItem,
    type CompanyDebtorOrder,
    type CompanyDebtorOrderItem,
    type CompanyDebtorOrderSource,
    type OrderLifecycleStatus,
} from '@/api-queries/company-debtor-orders';
import type { CompanyCreditor } from '@/types';
import { useDebtorList } from '@/api-queries/debtor';
import { useGetUsers } from '@/api-queries/user';
import { useGetWarehouses, type WarehouseDetails } from '@/api-queries/warehouse';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/dynamic-table/data-table';
import SelectPopover from '@/components/select-popover';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { toast } from 'sonner';
import { Plus, CalendarClock, PackageCheck, Truck, ClipboardList, HandCoins, XCircle, Eye, Loader2, PenLine } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import OrderItemsEditor from './components/order-items-editor';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import { useAuthUser } from '@/stores/auth-user.store';
import { generateUniqueInvoiceId } from '@/utils/helpers';

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
    REQUESTED: { label: 'Requested', className: 'bg-sky-100 text-sky-800' },
    SCHEDULED: { label: 'Scheduled', className: 'bg-indigo-100 text-indigo-800' },
    PART_ALLOCATED: { label: 'Part Allocated', className: 'bg-violet-50 text-violet-700' },
    ALLOCATED: { label: 'Allocated', className: 'bg-violet-100 text-violet-800' },
    PART_PICKED: { label: 'Part Picked', className: 'bg-amber-50 text-amber-700' },
    PICKED: { label: 'Picked', className: 'bg-amber-100 text-amber-800' },
    PART_DISPATCHED: { label: 'Part Dispatched', className: 'bg-blue-50 text-blue-700' },
    DISPATCHED: { label: 'Dispatched', className: 'bg-blue-100 text-blue-800' },
    PART_DELIVERED: { label: 'Part Delivered', className: 'bg-emerald-50 text-emerald-700' },
    DELIVERED: { label: 'Delivered', className: 'bg-emerald-100 text-emerald-800' },
    DELIVERED_WITH_EXCEPTION: { label: 'Delivered w/ Exception', className: 'bg-orange-100 text-orange-800' },
    CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-800' },
};

const ACTION_OK_MESSAGES: Record<string, string> = {
    schedule: 'Delivery scheduled',
    allocate: 'Inventory allocated',
    pick: 'Picked quantities confirmed',
    dispatch: 'Order dispatched',
    delivery: 'Delivery confirmed',
    cancel: 'Company debtor order cancelled',
};

const ACTION_TITLES: Record<string, string> = {
    schedule: 'Schedule Delivery',
    allocate: 'Allocate Inventory',
    pick: 'Confirm Picked Quantities',
    dispatch: 'Dispatch Order',
    delivery: 'Confirm Delivery',
    cancel: 'Cancel Order',
};

const Orders = () => {
    const currentUser = useAuthUser((state) => state.user);
    const myDebtorId = currentUser?.companyDebtorId || '';
    const isStoreUser = currentUser?.userType === 'COMPANY-DEBTOR-USER';

    const [createOpen, setCreateOpen] = useState(false);
    const [viewTarget, setViewTarget] = useState<CompanyDebtorOrder | null>(null);
    const [editTarget, setEditTarget] = useState<CompanyDebtorOrder | null>(null);
    const [actionTarget, setActionTarget] = useState<CompanyDebtorOrder | null>(null);
    const [actionKind, setActionKind] = useState<string>('');

    const initialFilters: {
        lifecycleStatus: string;
        store: string;
    } = { lifecycleStatus: '', store: myDebtorId };

    const { filters, appliedFilters, handleFilters, pagination, setPagination } = useTableFilters(initialFilters);

    const query = useGetCompanyDebtorOrderList({
        ...(appliedFilters.lifecycleStatus ? { lifecycleStatus: appliedFilters.lifecycleStatus as OrderLifecycleStatus } : {}),
        ...(appliedFilters.store ? { companyDebtorId: appliedFilters.store } : {}),
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
    });

    const rows: CompanyDebtorOrder[] = query?.data?.data?.rows || [];
    const totalRowCount = query?.data?.data?.count || 0;

    const { data: debtorsRes } = useDebtorList({ limit: 1000, offset: 0 });
    const stores: CompanyCreditor[] = debtorsRes?.data?.rows || [];

    const debtorNameById = useMemo(() => {
        const map: Record<string, string> = {};
        stores.forEach((s) => {
            if (s.id) map[s.id] = s.name || s.tradingAs || s.id;
        });
        return map;
    }, [stores]);

    const storeName = (debtorId?: string) => {
        if (!debtorId) return '—';
        return debtorNameById[debtorId] || '—';
    };

    const openLifecycle = (record: CompanyDebtorOrder, kind: string) => {
        setActionTarget(record);
        setActionKind(kind);
    };

    const columns: ColumnDef<CompanyDebtorOrder>[] = [
        {
            accessorKey: 'clientDocumentId',
            header: 'Reference',
            cell: ({ row }) => (
                <div>
                    <div className="line-clamp-2 max-w-[110px] break-words font-semibold">
                        {row.original.clientDocumentId || '—'}
                    </div>
                    <div className="font-mono text-xs text-muted-foreground">v{row.original.lifecycleVersion ?? 0}</div>
                </div>
            ),
        },
        {
            accessorKey: 'companyDebtorName',
            header: 'Debtor / Store',
            cell: ({ row }) =>
                row.original.companyDebtorName || storeName(row.original.companyDebtorId),
        },
        {
            accessorKey: 'orderSource',
            header: 'Source',
            cell: ({ row }) => row.original.orderSource || '—',
        },
        {
            accessorKey: 'lifecycleStatus',
            header: 'Status',
            cell: ({ row }) => {
                const s = STATUS_BADGE[row.original.lifecycleStatus] || {
                    label: row.original.lifecycleStatus,
                    className: '',
                };
                return <Badge variant="outline" className={s.className}>{s.label}</Badge>;
            },
        },
        {
            accessorKey: 'requestedDeliveryDate',
            header: 'Requested Delivery',
            cell: ({ row }) =>
                row.original.requestedDeliveryDate ? new Date(row.original.requestedDeliveryDate).toLocaleDateString() : '—',
        },
        {
            accessorKey: 'scheduledDeliveryDate',
            header: 'Scheduled',
            cell: ({ row }) =>
                row.original.scheduledDeliveryDate ? new Date(row.original.scheduledDeliveryDate).toLocaleDateString() : '—',
        },
        {
            accessorKey: 'totalAmount',
            header: 'Total',
            cell: ({ row }) => (
                <div className="font-mono tabular-nums">
                    {row.original.totalAmount != null ? Number(row.original.totalAmount).toFixed(2) : '—'}
                </div>
            ),
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => {
                const r = row.original;
                const status = r.lifecycleStatus;
                return (
                    <div className="flex items-center justify-center gap-0.5">
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="View" onClick={() => setViewTarget(r)}>
                            <Eye className="h-4 w-4 text-gray-600" />
                        </Button>
                        {status === 'REQUESTED' && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Edit order" onClick={() => setEditTarget(r)}>
                                <PenLine className="h-4 w-4 text-gray-600" />
                            </Button>
                        )}
                        {status === 'REQUESTED' && !isStoreUser && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Schedule delivery" onClick={() => openLifecycle(r, 'schedule')}>
                                <CalendarClock className="h-4 w-4 text-indigo-600" />
                            </Button>
                        )}
                        {['SCHEDULED', 'PART_ALLOCATED'].includes(status) && !isStoreUser && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Allocate inventory" onClick={() => openLifecycle(r, 'allocate')}>
                                <PackageCheck className="h-4 w-4 text-violet-600" />
                            </Button>
                        )}
                        {['ALLOCATED', 'PART_PICKED'].includes(status) && !isStoreUser && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Confirm picked" onClick={() => openLifecycle(r, 'pick')}>
                                <ClipboardList className="h-4 w-4 text-amber-600" />
                            </Button>
                        )}
                        {['PICKED', 'PART_DISPATCHED'].includes(status) && !isStoreUser && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Dispatch" onClick={() => openLifecycle(r, 'dispatch')}>
                                <Truck className="h-4 w-4 text-blue-600" />
                            </Button>
                        )}
                        {status === 'DISPATCHED' && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Confirm delivery" onClick={() => openLifecycle(r, 'delivery')}>
                                <HandCoins className="h-4 w-4 text-emerald-600" />
                            </Button>
                        )}
                        {!['DELIVERED', 'PART_DELIVERED', 'DELIVERED_WITH_EXCEPTION', 'CANCELLED'].includes(status) && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Cancel" onClick={() => openLifecycle(r, 'cancel')}>
                                <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                        )}
                    </div>
                );
            },
        },
    ];

    return (
        <PageLoader isLoading={query.isLoading}>
            <div className="space-y-4 px-2">
                <DataTable query={query} data={rows} columns={columns} pagination={pagination} setPagination={setPagination} totalRowCount={totalRowCount}>
                    <div className="space-y-3">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div className="flex flex-wrap items-end gap-3">
                                <div className="min-w-[180px]">
                                    <Label className="text-xs">Status</Label>
                                    <div className="mt-1">
                                        <SelectPopover
                                            title="Status"
                                            onlyTitle="All Statuses"
                                            selectedValue={filters.lifecycleStatus || ''}
                                            options={[{ label: 'All Statuses', value: '' }, ...ORDER_LIFECYCLE_STATUSES.map((s) => ({ label: s, value: s }))]}
                                            onSelect={(value) => handleFilters({ ...filters, lifecycleStatus: String(value || '') })}
                                        />
                                    </div>
                                </div>
                                <div className="min-w-[200px]">
                                    <Label className="text-xs">Debtor / Store</Label>
                                    <div className="mt-1">
                                        {isStoreUser && myDebtorId ? (
                                            <div className="flex h-10 items-center rounded-md border bg-muted px-3 text-sm text-muted-foreground">
                                                {storeName(myDebtorId)}
                                            </div>
                                        ) : (
                                            <SelectPopover
                                                title="Debtor / Store"
                                                onlyTitle={myDebtorId ? 'My store' : 'All stores'}
                                                selectedValue={filters.store || ''}
                                                options={[{ label: 'All stores', value: '' }, ...stores.map((s) => ({ label: s.name || s.tradingAs || s.id, value: s.id }))]}
                                                onSelect={(value) => handleFilters({ ...filters, store: String(value || '') })}
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                            <Button className="bg-blue-600 hover:bg-blue-700" onClick={() => setCreateOpen(true)}>
                                <Plus className="mr-1 h-4 w-4" /> New Order
                            </Button>
                        </div>
                        <div className="text-xs text-muted-foreground">Showing {totalRowCount} orders</div>
                    </div>
                </DataTable>

                <CreateOrderDialog
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    stores={stores}
                    defaultStoreId={myDebtorId}
                    isStoreUser={isStoreUser}
                />

                {viewTarget && (
                    <OrderViewDialog
                        record={viewTarget}
                        onClose={() => setViewTarget(null)}
                        storeName={storeName}
                    />
                )}

                {editTarget && (
                    <UpdateOrderDialog record={editTarget} onClose={() => setEditTarget(null)} />
                )}

                {actionTarget && <LifecycleActionDialog record={actionTarget} kind={actionKind} onClose={() => setActionTarget(null)} />}
            </div>
        </PageLoader>
    );
};

// --------------------------------------- Create ---------------------------------------

interface CreateOrderDialogProps {
    open: boolean;
    onClose: () => void;
    stores: CompanyCreditor[];
    defaultStoreId?: string;
    isStoreUser?: boolean;
}

const CreateOrderDialog = ({ open, onClose, stores, defaultStoreId, isStoreUser = false }: CreateOrderDialogProps) => {
    const createMutation = useCreateCompanyDebtorOrder();
    const [storeId, setStoreId] = useState(defaultStoreId || '');
    const [source, setSource] = useState<string>('OFFLINE');
    const [date, setDate] = useState('');
    const [memo, setMemo] = useState('');
    const [items, setItems] = useState<CompanyDebtorOrderItem[]>([]);

    const clientDocumentId = useMemo(() => `CDO-${generateUniqueInvoiceId()}`, [open]);

    const handleCreate = () => {
        if (!storeId) return toast.error('Select a store');
        if (!date) return toast.error('Select a requested delivery date');
        if (!items.length) return toast.error('Add at least one item');
        createMutation.mutate(
            {
                clientDocumentId,
                companyDebtorId: storeId,
                orderSource: source as CompanyDebtorOrderSource,
                requestedDeliveryDate: date,
                salesMemo: memo || undefined,
                items: items.map((i) => ({
                    companyStockDetailId: i.companyStockDetailId,
                    quantity: i.quantity,
                    unitPrice: i.unitPrice,
                })),
            },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success(`Company debtor order created (${data.data?.clientDocumentId || data.data?.salesOrderNumber || ''})`);
                        setStoreId(defaultStoreId || '');
                        setSource('OFFLINE');
                        setDate('');
                        setMemo('');
                        setItems([]);
                        onClose();
                    } else {
                        toast.error(data.message || 'Create failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Create Company Debtor Order</DialogTitle>
                    <DialogDescription>
                        Reference: <span className="font-mono">{clientDocumentId}</span>. Creating does not reserve inventory.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                            <div className="mb-1 text-sm font-medium text-muted-foreground">Debtor / Store</div>
                            {isStoreUser && defaultStoreId ? (
                                <div className="flex h-10 items-center rounded-md border bg-muted px-3 text-sm">
                                    {stores.find((s) => s.id === defaultStoreId)?.name ||
                                        stores.find((s) => s.id === defaultStoreId)?.tradingAs ||
                                        'My store'}
                                </div>
                            ) : (
                                <SelectPopover
                                    title="Debtor / Store"
                                    onlyTitle="Select store"
                                    selectedValue={storeId || ''}
                                    options={stores.map((s) => ({ label: s.name || s.tradingAs || s.id, value: s.id }))}
                                    onSelect={(value) => setStoreId(String(value || ''))}
                                />
                            )}
                        </div>
                        <div>
                            <div className="mb-1 text-sm font-medium text-muted-foreground">Order Source</div>
                            <SelectPopover
                                title="Source"
                                onlyTitle="Select source"
                                selectedValue={source || ''}
                                options={COMPANY_DEBTOR_ORDER_SOURCES.map((s) => ({ label: s, value: s }))}
                                onSelect={(value) => setSource(String(value || 'OFFLINE'))}
                            />
                        </div>
                        <div>
                            <Label className="text-sm font-medium">Requested Delivery Date</Label>
                            <Input type="date" className="mt-1" value={date} onChange={(e) => setDate(e.target.value)} />
                        </div>
                    </div>
                    <div>
                        <Label className="text-sm font-medium">Sales Memo</Label>
                        <Input className="mt-1" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Optional" />
                    </div>
                    <OrderItemsEditor items={items} onChange={setItems} companyDebtorId={storeId} />
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={createMutation.isPending} onClick={handleCreate}>
                        Create Order
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

// --------------------------------------- Update ---------------------------------------

const UpdateOrderDialog = ({ record, onClose }: { record: CompanyDebtorOrder; onClose: () => void }) => {
    const updateMutation = useUpdateCompanyDebtorOrder();
    const saleOrderId = record.saleOrderId || record.id;
    const { data: res, isLoading } = useGetCompanyDebtorOrderById(saleOrderId, record.companyDebtorId);
    const liveOrder = res?.data || record;

    const [date, setDate] = useState(
        liveOrder.requestedDeliveryDate ? String(liveOrder.requestedDeliveryDate).slice(0, 10) : '',
    );
    const [memo, setMemo] = useState(liveOrder.salesMemo || '');
    const [items, setItems] = useState<CompanyDebtorOrderItem[]>(
        (liveOrder.items || []).map((i) => ({ ...i })),
    );

    const version = liveOrder.lifecycleVersion ?? 0;
    // Stable per edit-session so a retry reuses the same clientEventId (idempotent updates).
    const [clientEventId] = useState(() => `${liveOrder.clientDocumentId || saleOrderId}-UPDATE-${Date.now()}`);
    const storeName = res?.data?.companyDebtorName || record.companyDebtorName || '—';

    const handleUpdate = () => {
        if (!date) return toast.error('Select a requested delivery date');
        if (!items.length) return toast.error('Add at least one item');
        updateMutation.mutate(
            {
                saleOrderId,
                companyDebtorId: liveOrder.companyDebtorId,
                lifecycleVersion: version,
                clientEventId,
                requestedDeliveryDate: date,
                salesMemo: memo || undefined,
                items: items.map((i) => ({
                    id: i.id,
                    companyStockDetailId: i.companyStockDetailId,
                    quantity: i.quantity,
                    unitPrice: i.unitPrice,
                })),
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Company debtor order updated');
                        onClose();
                    } else {
                        toast.error(data?.message || 'Update failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Edit Company Debtor Order</DialogTitle>
                    <DialogDescription>
                        Reference: <span className="font-mono">{liveOrder.clientDocumentId || '—'}</span> • v{version} → v
                        {version + 1}
                    </DialogDescription>
                </DialogHeader>
                <PageLoader isLoading={isLoading}>
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <Label className="text-sm font-medium">Debtor / Store</Label>
                                <div className="mt-1 flex h-10 items-center rounded-md border bg-muted px-3 text-sm">
                                    {storeName}
                                </div>
                            </div>
                            <div>
                                <Label className="text-sm font-medium">Requested Delivery Date</Label>
                                <Input type="date" className="mt-1" value={date} onChange={(e) => setDate(e.target.value)} />
                            </div>
                        </div>
                        <div>
                            <Label className="text-sm font-medium">Sales Memo</Label>
                            <Input className="mt-1" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="Optional" />
                        </div>
                        <OrderItemsEditor
                            items={items}
                            onChange={setItems}
                            companyDebtorId={liveOrder.companyDebtorId}
                        />
                    </div>
                </PageLoader>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={updateMutation.isPending} onClick={handleUpdate}>
                        {updateMutation.isPending ? 'Saving…' : 'Save Changes'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

// --------------------------------------- View ---------------------------------------

const OrderViewDialog = ({
    record,
    onClose,
    storeName,
}: {
    record: CompanyDebtorOrder;
    onClose: () => void;
    storeName?: (id?: string) => string;
}) => {
    const saleOrderId = record.saleOrderId || record.id;
    const { data: res, isLoading } = useGetCompanyDebtorOrderById(saleOrderId, record.companyDebtorId);
    const order = res?.data || record;
    const debtorName = order.companyDebtorName || (storeName ? storeName(order.companyDebtorId) : '—');
    const { data: warehousesRes } = useGetWarehouses({ limit: 1000, offset: 0 });
    const rawWarehouses = (warehousesRes?.data || []) as
        | WarehouseDetails[]
        | { count?: number; rows?: WarehouseDetails[] };
    const warehouses = Array.isArray(rawWarehouses) ? rawWarehouses : rawWarehouses?.rows || [];
    const warehouseName =
        order.warehouseName ||
        (order.warehouseId ? warehouses.find((w) => w.id === order.warehouseId)?.warehouse : undefined) ||
        '—';
    const events = order.fulfilmentEvents || [];

    const fmtDate = (value?: string) => (value ? new Date(value).toLocaleDateString() : '—');
    const fmtMoney = (value?: number | string) =>
        value == null || value === '' ? '—' : Number(value).toFixed(2);

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Company Debtor Order — {order.clientDocumentId || '—'}</DialogTitle>
                    <DialogDescription>
                        <Badge variant="outline" className="mt-1">
                            {order.lifecycleStatus}
                        </Badge>
                        {order.invoiceNumber ? (
                            <span className="ml-2 font-mono text-xs">{order.invoiceNumber}</span>
                        ) : null}
                    </DialogDescription>
                </DialogHeader>
                <PageLoader isLoading={isLoading}>
                    <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
                        <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
                            <div>
                                <div className="text-muted-foreground">Debtor / Store</div>
                                <div className="font-medium">{debtorName}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Account #</div>
                                <div className="font-medium">{order.companyDebtorAccountNumber || '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Source</div>
                                <div className="font-medium">{order.orderSource || '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Version</div>
                                <div className="font-medium">v{order.lifecycleVersion ?? 0}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Order Date</div>
                                <div className="font-medium">{fmtDate(order.salesOrderDate)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Sales Order #</div>
                                <div className="line-clamp-2 max-w-[110px] break-words font-medium">
                                    {order.salesOrderNumber || '—'}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Invoice #</div>
                                <div className="line-clamp-2 max-w-[110px] break-words font-medium">
                                    {order.invoiceNumber || '—'}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Order Type</div>
                                <div className="font-medium">{order.orderType || '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Requested Delivery</div>
                                <div className="font-medium">{fmtDate(order.requestedDeliveryDate)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Scheduled</div>
                                <div className="font-medium">{fmtDate(order.scheduledDeliveryDate)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Warehouse</div>
                                <div className="font-medium">{warehouseName}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Source Document</div>
                                <div className="font-medium">{order.sourceDocument || '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Delivery Method</div>
                                <div className="font-medium">{order.deliveryMethod || '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Delivery Note #</div>
                                <div className="font-medium">{order.deliveryNoteNumber || '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Deliver To</div>
                                <div className="font-medium">
                                    {order.deliverToName || order.deliverToAddress || '—'}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Goods Total</div>
                                <div className="font-medium">{fmtMoney(order.goodsTotal)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Discount %</div>
                                <div className="font-medium">{fmtMoney(order.salesOrderDiscountPercentage)}%</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Discount Amount</div>
                                <div className="font-medium">{fmtMoney(order.discountAmount)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Tax Amount</div>
                                <div className="font-medium">{fmtMoney(order.taxAmount)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Doc GP %</div>
                                <div className="font-medium">{fmtMoney(order.documentGpPercentage)}%</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Cash Deposit</div>
                                <div className="font-medium">{fmtMoney(order.cashDeposit)}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Total Qty</div>
                                <div className="font-medium">{order.totalQuantity ?? '—'}</div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Inclusive</div>
                                <div className="font-medium">
                                    {order.salesOrderInclusive == null ? '—' : order.salesOrderInclusive ? 'Yes' : 'No'}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Memo</div>
                                <div className="font-medium">{order.salesMemo || '—'}</div>
                            </div>
                        </div>

                        <div>
                            <div className="mb-1 text-sm font-medium">Items</div>
                            <OrderItemsEditor items={order.items || []} onChange={() => {}} readonly />
                        </div>

                        {events.length > 0 && (
                            <div>
                                <div className="mb-1 text-sm font-medium">Fulfilment History</div>
                                <div className="max-h-64 overflow-y-auto rounded-md border">
                                    <table className="w-full text-sm">
                                        <thead className="border-b text-xs text-muted-foreground">
                                            <tr className="text-left">
                                                <th className="p-2">Event</th>
                                                <th className="p-2">From → To</th>
                                                <th className="p-2">Date</th>
                                                <th className="p-2">Scheduled</th>
                                                <th className="p-2 text-right">Lines</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {events.map((event) => (
                                                <tr key={event.id} className="border-b">
                                                    <td className="p-2 font-medium">{event.eventType || '—'}</td>
                                                    <td className="p-2">
                                                        {event.fromStatus || '—'} → {event.toStatus || '—'}
                                                    </td>
                                                    <td className="p-2">{event.eventAt ? new Date(event.eventAt).toLocaleString() : '—'}</td>
                                                    <td className="p-2">{fmtDate(event.scheduledDeliveryDate)}</td>
                                                    <td className="p-2 text-right">
                                                        {event.itemQuantities?.length ?? 0}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </div>
                </PageLoader>
            </DialogContent>
        </Dialog>
    );
};

// --------------------------------------- Lifecycle actions ---------------------------------------

interface LifecycleActionDialogProps {
    record: CompanyDebtorOrder;
    kind: string;
    onClose: () => void;
}

interface ActionLine {
    id?: string;
    companyStockDetailId: string;
    description?: string;
    itemCode?: string;
    quantity: number;
    rejectedQuantity?: number;
}

interface AllocationInventoryRow {
    companyStockDetailId: string;
    companyStockInventoryId: string;
    description?: string;
    itemCode?: string;
    batchNumber?: string;
    expiryDate?: string;
    warehouseName?: string;
    availableQuantity: number;
    quantity: number;
}

const LifecycleActionDialog = ({ record, kind, onClose }: LifecycleActionDialogProps) => {
    const scheduleMut = useScheduleDelivery();
    const allocateMut = useAllocateInventory();
    const pickMut = useConfirmPicked();
    const dispatchMut = useDispatchOrder();
    const deliveryMut = useConfirmDelivery();
    const cancelMut = useCancelCompanyDebtorOrder();
    const checkingTemplate = useGetCheckingTemplate();
    const allocationPreview = useGetAllocationPreview();

    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();

    const { data: usersRes } = useGetUsers({ status: 'ACTIVE', limit: 1000, offset: 0 });
    const users = usersRes?.data || [];

    const saleOrderId = record.saleOrderId || record.id;
    const companyDebtorId = record.companyDebtorId;

    // Refresh the latest order so workflow actions always submit the current
    // lifecycleVersion (every action requires the latest version).
    const { data: freshRes, isFetching: isRefreshing } = useGetCompanyDebtorOrderById(saleOrderId, companyDebtorId);
    const fresh = freshRes?.data || record;
    const version = fresh?.lifecycleVersion ?? record.lifecycleVersion ?? 0;
    const nextVersion = version + 1;
    // The clientEventId is generated once per dialog so that retrying the same
    // action (e.g. after a network error) reuses the same event id. The backend
    // de-duplicates workflow events by clientEventId while the lifecycleVersion is
    // unchanged, which keeps retries idempotent.
    const [clientEventId] = useState(() => `${record.clientDocumentId || record.id}-${kind.toUpperCase()}-${Date.now()}`);
    const okMessage = ACTION_OK_MESSAGES[kind] || 'Action successful';
    const actionLabel = ACTION_TITLES[kind] || 'Order action';

    const [scheduleDate, setScheduleDate] = useState('');
    const [responsibleUserId, setResponsibleUserId] = useState('');
    const allocLines = (fresh.items || record.items || []).map((i) => ({
        id: i.id,
        companyStockDetailId: i.companyStockDetailId,
        description: i.description,
        itemCode: i.itemCode,
        quantity: i.quantity,
    }));
    const [pickLines, setPickLines] = useState<ActionLine[]>(
        (fresh.items || record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
        })),
    );
    const [dispatchLines, setDispatchLines] = useState<ActionLine[]>(
        (fresh.items || record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
        })),
    );
    const [deliveryLines, setDeliveryLines] = useState<ActionLine[]>(
        (fresh.items || record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
            rejectedQuantity: 0,
        })),
    );
    const [allocRows, setAllocRows] = useState<AllocationInventoryRow[]>([]);
    const [isPreviewingAllocation, setIsPreviewingAllocation] = useState(false);
    const [checkingSessionId, setCheckingSessionId] = useState('');
    const [notes, setNotes] = useState('');
    const [cancelNotes, setCancelNotes] = useState('');
    const [isPending, setIsPending] = useState(false);

    // Load the FEFO/FIFO allocation preview (the inventory records the backend
    // would reserve) whenever the allocate dialog opens.
    useEffect(() => {
        if (kind !== 'allocate') return;

        setIsPreviewingAllocation(true);
        allocationPreview
            .mutateAsync({ saleOrderId, ...(companyDebtorId ? { companyDebtorId } : {}) })
            .then((resData) => {
                const data = resData?.data;
                const rows: AllocationPreviewItem[] = Array.isArray(data)
                    ? data
                    : (data?.rows as AllocationPreviewItem[]) || (data?.items as AllocationPreviewItem[]) || [];

                const byProduct: Record<string, AllocationPreviewItem[]> = {};
                rows.forEach((r) => {
                    if (!r.companyStockDetailId) return;
                    (byProduct[r.companyStockDetailId] ||= []).push(r);
                });

                const next: AllocationInventoryRow[] = [];
                allocLines.forEach((line) => {
                    const inventory = byProduct[line.companyStockDetailId] || [];
                    let remaining = line.quantity;
                    inventory.forEach((r) => {
                        const available = r.availableQuantity ?? 0;
                        const take = Math.max(0, Math.min(remaining, available));
                        next.push({
                            companyStockDetailId: line.companyStockDetailId,
                            companyStockInventoryId: r.companyStockInventoryId || '',
                            description: line.description,
                            itemCode: line.itemCode,
                            batchNumber: r.batchNumber,
                            expiryDate: r.expiryDate,
                            warehouseName: r.warehouseName || r.warehouseId,
                            availableQuantity: available,
                            quantity: take,
                        });
                        remaining -= take;
                    });
                });
                setAllocRows(next);
            })
            .catch((error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Could not load allocation preview');
            })
            .finally(() => setIsPreviewingAllocation(false));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [kind, saleOrderId]);

    const execute = (approvalToken?: string) => {
        const base = { saleOrderId, companyDebtorId, lifecycleVersion: version, clientEventId };
        if (kind === 'schedule') {
            return scheduleMut.mutateAsync({
                ...base,
                scheduledDeliveryDate: scheduleDate,
                responsibleUserId: responsibleUserId || undefined,
            });
        }
        if (kind === 'allocate') {
            const items = allocRows
                .filter((r) => r.quantity > 0 && r.companyStockInventoryId)
                .map((r) => ({ quantity: r.quantity, companyStockInventoryId: r.companyStockInventoryId }));
            return allocateMut.mutateAsync({ ...base, items });
        }
        if (kind === 'pick') {
            const items = pickLines
                .filter((l) => l.quantity > 0)
                .map((l) => ({ id: l.id, companyStockDetailId: l.companyStockDetailId, quantity: l.quantity }));
            return pickMut.mutateAsync({ ...base, items });
        }
        if (kind === 'dispatch') {
            return dispatchMut.mutateAsync({
                ...base,
                invoiceCheckingSessionId: checkingSessionId,
                items: dispatchLines.map((l) => ({
                    id: l.id,
                    companyStockDetailId: l.companyStockDetailId,
                    quantity: l.quantity,
                })),
                approvalToken,
            });
        }
        if (kind === 'delivery') {
            return deliveryMut.mutateAsync({
                ...base,
                invoiceCheckingSessionId: checkingSessionId,
                notes: notes || undefined,
                items: deliveryLines.map((l) => ({
                    id: l.id,
                    companyStockDetailId: l.companyStockDetailId,
                    quantity: l.quantity,
                    rejectedQuantity: l.rejectedQuantity ?? 0,
                })),
                approvalToken,
            });
        }
        if (kind === 'cancel') {
            return cancelMut.mutateAsync({ ...base, notes: cancelNotes || undefined, approvalToken });
        }
        throw new Error('Unknown action');
    };

interface LifecycleActionResponse {
    success: boolean;
    message: string;
    data?: CompanyDebtorOrder;
}

const handleSuccess = (data?: LifecycleActionResponse) => {
        if (data?.success) {
            toast.success(okMessage);
            onClose();
        } else {
            toast.error(data?.message || 'Action failed');
        }
    };

    const run = () => {
        setIsPending(true);
        execute()
            .then((data) => {
                setIsPending(false);
                handleSuccess(data);
            })
            .catch((error) => {
                setIsPending(false);
                const info = isApprovalRequiredError(error);
                if (info) {
                    setApproval({ ...info, actionLabel });
                } else {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                }
            });
    };

    const handleApproved = (token: string) => {
        setIsPending(true);
        execute(token)
            .then((data) => {
                setIsPending(false);
                handleSuccess(data);
            })
            .catch((error) => {
                setIsPending(false);
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            });
    };

    const handleActions = () => {
        if (kind === 'schedule' && !scheduleDate) return toast.error('Select a scheduled delivery date');
        if (kind === 'allocate' && !allocRows.some((r) => r.quantity > 0 && r.companyStockInventoryId))
            return toast.error('Allocate at least one inventory record with a quantity');
        if (kind === 'dispatch' && !checkingSessionId) return toast.error('Enter the posted outgoing check session id');
        if (kind === 'delivery' && !checkingSessionId) return toast.error('Enter the posted incoming check session id');
        if (kind === 'delivery' && deliveryLines.some((l) => (l.rejectedQuantity ?? 0) > 0) && !notes.trim())
            return toast.error('Notes are required when any quantity is rejected');
        run();
    };

    const handleCheckingTemplate = (direction: 'OUTGOING' | 'INCOMING') => {
        const clientDocumentId = `${record.clientDocumentId || record.id}-${direction}-${Date.now()}`;
        checkingTemplate
            .mutateAsync({ saleOrderId, direction, clientDocumentId, ...(companyDebtorId ? { companyDebtorId } : {}) })
            .then((resData) => {
                if (resData?.success) {
                    toast.info('Checking template generated — use it with the invoice-checking open flow');
                } else {
                    toast.error(resData?.message || 'Could not generate template');
                }
            })
            .catch((error) => {
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            });
    };

    const setLineQty = (list: ActionLine[], setter: (l: ActionLine[]) => void, index: number, qty: number) => {
        setter(list.map((l, i) => (i === index ? { ...l, quantity: qty } : l)));
    };

    const setLineRejected = (index: number, qty: number) => {
        setDeliveryLines((list) => list.map((l, i) => (i === index ? { ...l, rejectedQuantity: qty } : l)));
    };

    const setAllocRowQty = (index: number, qty: number) => {
        setAllocRows((list) => list.map((r, i) => (i === index ? { ...r, quantity: qty } : r)));
    };

    const fmtDate = (value?: string) => (value ? new Date(value).toLocaleDateString() : '—');

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{ACTION_TITLES[kind]}</DialogTitle>
                    <DialogDescription>
                        {record.clientDocumentId || '—'} • {isRefreshing ? 'syncing…' : ''} v{version} → v{nextVersion}. Quantities are cumulative totals.
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
                    {kind === 'schedule' && (
                        <div className="space-y-4">
                            <div>
                                <Label className="text-sm font-medium">Scheduled Delivery Date</Label>
                                <Input type="date" className="mt-1" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
                                <p className="mt-1 text-xs text-muted-foreground">
                                    The backend adjusts the date to the store&apos;s configured weekly delivery day.
                                </p>
                            </div>
                            <div>
                                <div className="mb-1 text-sm font-medium text-muted-foreground">Responsible User</div>
                                <SelectPopover
                                    title="User"
                                    onlyTitle="Select user"
                                    selectedValue={responsibleUserId || ''}
                                    options={users.map((u) => ({ label: `${u.firstName} ${u.surname}`.trim(), value: u.id }))}
                                    onSelect={(value) => setResponsibleUserId(String(value || ''))}
                                />
                            </div>
                        </div>
                    )}

                    {kind === 'allocate' && (
                        <div className="space-y-3">
                            <p className="text-xs text-muted-foreground">
                                These are the warehouse batches / inventory records the backend reserves for this order
                                (FEFO/FIFO according to the store&apos;s configuration). Adjust the quantity to allocate per
                                record. Quantities are cumulative totals.
                            </p>
                            {isPreviewingAllocation ? (
                                <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                                    <Loader2 className="h-4 w-4 animate-spin" /> Loading allocation preview…
                                </div>
                            ) : allocRows.length ? (
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-xs text-muted-foreground">
                                            <th className="py-1">Product</th>
                                            <th className="py-1">Batch</th>
                                            <th className="py-1">Expiry</th>
                                            <th className="py-1">Warehouse</th>
                                            <th className="py-1 text-right">Available</th>
                                            <th className="py-1 text-right">Allocate Qty</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {allocRows.map((r, i) => (
                                            <tr key={`${r.companyStockInventoryId || r.companyStockDetailId}-${i}`} className="border-b align-top">
                                                <td className="py-1">{r.description || r.itemCode || '—'}</td>
                                                <td className="py-1 font-mono text-xs">{r.batchNumber || '—'}</td>
                                                <td className="py-1">{fmtDate(r.expiryDate)}</td>
                                                <td className="py-1">{r.warehouseName || '—'}</td>
                                                <td className="py-1 text-right tabular-nums">{r.availableQuantity}</td>
                                                <td className="py-1 text-right">
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        className="h-7 w-20 ml-auto"
                                                        value={r.quantity}
                                                        onChange={(e) => setAllocRowQty(i, Number(e.target.value) || 0)}
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="py-4 text-sm text-muted-foreground">
                                    No inventory is available to allocate for this order. Confirm stock levels and try again.
                                </p>
                            )}
                        </div>
                    )}

                    {kind === 'pick' && (
                        <div className="space-y-3">
                            <p className="text-xs text-muted-foreground">Confirm the picked (cumulative) quantity per item.</p>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-xs text-muted-foreground">
                                        <th className="py-1">Product</th>
                                        <th className="py-1 text-right">Picked Qty</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pickLines.map((l, i) => (
                                        <tr key={i} className="border-b">
                                            <td className="py-1">{l.description || l.itemCode || '—'}</td>
                                            <td className="py-1 text-right">
                                                <Input type="number" min={0} className="h-7 w-20 ml-auto" value={l.quantity} onChange={(e) => setLineQty(pickLines, setPickLines, i, Number(e.target.value) || 0)} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {kind === 'dispatch' && (
                        <div className="space-y-4">
                            <p className="text-xs text-muted-foreground">
                                The outgoing check must be POSTED first. Generate the checking template then complete the invoice-checking flow.
                            </p>
                            <div className="flex items-end justify-between gap-3">
                                <div className="min-w-[200px] flex-1">
                                    <Label className="text-sm font-medium">Posted Outgoing Check Session ID</Label>
                                    <Input className="mt-1" value={checkingSessionId} onChange={(e) => setCheckingSessionId(e.target.value)} placeholder="invoiceCheckingSessionId" />
                                </div>
                                <Button variant="outline" onClick={() => handleCheckingTemplate('OUTGOING')}>
                                    Generate Outgoing Template
                                </Button>
                            </div>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-xs text-muted-foreground">
                                        <th className="py-1">Product</th>
                                        <th className="py-1 text-right">Dispatch Qty</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {dispatchLines.map((l, i) => (
                                        <tr key={i} className="border-b">
                                            <td className="py-1">{l.description || l.itemCode || '—'}</td>
                                            <td className="py-1 text-right">
                                                <Input type="number" min={0} className="h-7 w-20 ml-auto" value={l.quantity} onChange={(e) => setLineQty(dispatchLines, setDispatchLines, i, Number(e.target.value) || 0)} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {kind === 'delivery' && (
                        <div className="space-y-4">
                            <p className="text-xs text-muted-foreground">
                                The incoming check must be POSTED first. Enter accepted quantity and optional rejected quantity per item.
                            </p>
                            <div className="flex items-end justify-between gap-3">
                                <div className="min-w-[200px] flex-1">
                                    <Label className="text-sm font-medium">Posted Incoming Check Session ID</Label>
                                    <Input className="mt-1" value={checkingSessionId} onChange={(e) => setCheckingSessionId(e.target.value)} placeholder="invoiceCheckingSessionId" />
                                </div>
                                <Button variant="outline" onClick={() => handleCheckingTemplate('INCOMING')}>
                                    Generate Incoming Template
                                </Button>
                            </div>
                            <div>
                                <Label className="text-sm font-medium">Notes</Label>
                                <Input className="mt-1" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Received by store" />
                            </div>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-xs text-muted-foreground">
                                        <th className="py-1">Product</th>
                                        <th className="py-1 text-right">Accepted Qty</th>
                                        <th className="py-1 text-right">Rejected Qty</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {deliveryLines.map((l, i) => (
                                        <tr key={i} className="border-b">
                                            <td className="py-1">{l.description || l.itemCode || '—'}</td>
                                            <td className="py-1 text-right">
                                                <Input type="number" min={0} className="h-7 w-20 ml-auto" value={l.quantity} onChange={(e) => setLineQty(deliveryLines, setDeliveryLines, i, Number(e.target.value) || 0)} />
                                            </td>
                                            <td className="py-1 text-right">
                                                <Input type="number" min={0} className="h-7 w-20 ml-auto" value={l.rejectedQuantity ?? 0} onChange={(e) => setLineRejected(i, Number(e.target.value) || 0)} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {kind === 'cancel' && (
                        <div>
                            <Label className="text-sm font-medium">Notes</Label>
                            <Input className="mt-1" value={cancelNotes} onChange={(e) => setCancelNotes(e.target.value)} placeholder="Order cancelled by store" />
                            <p className="mt-1 text-xs text-muted-foreground">Cancellation releases reserved inventory and keeps the audit history.</p>
                        </div>
                    )}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleActions} disabled={isPending}>
                        {isPending ? 'Submitting…' : kind === 'cancel' ? 'Cancel Order' : `Confirm ${ACTION_TITLES[kind]}`}
                    </Button>
                </DialogFooter>
            </DialogContent>

            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId || undefined}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={handleApproved}
            />
        </Dialog>
    );
};

export default Orders;