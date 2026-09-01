'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageLoader } from '@/components/custom-components/PageLoader';
import {
    useGetStoreOrderList,
    useGetStoreOrderById,
    useCreateStoreOrder,
    useUpdateStoreOrder,
    useScheduleDelivery,
    useAllocateInventory,
    useConfirmPicked,
    useDispatchOrder,
    useConfirmDelivery,
    useCancelStoreOrder,
    useGetCheckingTemplate,
    ORDER_LIFECYCLE_STATUSES,
    STORE_ORDER_SOURCES,
    type StoreOrder,
    type StoreOrderItem,
} from '@/api-queries/store-orders';
import { useDebtorList } from '@/api-queries/debtor';
import { useGetUsers } from '@/api-queries/user';
import { useGetWarehouses } from '@/api-queries/warehouse';
import type { ColumnDef } from '@tanstack/react-table';
import { DataTable } from '@/components/dynamic-table/data-table';
import SelectPopover from '@/components/select-popover';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { toast } from 'sonner';
import { Plus, CalendarClock, PackageCheck, Truck, ClipboardList, HandCoins, XCircle, Eye } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import ConfirmDialog from '@/components/confirm-dialog';
import OrderItemsEditor from './components/order-items-editor';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useAuthUser } from '@/stores/auth-user.store';
import { generateUniqueInvoiceId } from '@/utils/helpers';

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
    REQUESTED: { label: 'Requested', className: 'bg-sky-100 text-sky-800' },
    SCHEDULED: { label: 'Scheduled', className: 'bg-indigo-100 text-indigo-800' },
    ALLOCATED: { label: 'Allocated', className: 'bg-violet-100 text-violet-800' },
    PICKED: { label: 'Picked', className: 'bg-amber-100 text-amber-800' },
    DISPATCHED: { label: 'Dispatched', className: 'bg-blue-100 text-blue-800' },
    DELIVERED: { label: 'Delivered', className: 'bg-emerald-100 text-emerald-800' },
    CANCELLED: { label: 'Cancelled', className: 'bg-red-100 text-red-800' },
};

const Orders = () => {
    const currentUser = useAuthUser((state) => state.user);
    const myDebtorId = currentUser?.companyDebtorId || '';

    const [createOpen, setCreateOpen] = useState(false);
    const [viewTarget, setViewTarget] = useState<StoreOrder | null>(null);
    const [actionTarget, setActionTarget] = useState<StoreOrder | null>(null);
    const [actionKind, setActionKind] = useState<string>('');

    const initialFilters: {
        lifecycleStatus: string;
        store: string;
    } = { lifecycleStatus: '', store: myDebtorId };

    const { filters, setFilters, handleFilters, clearFilters, appliedFilters, showClearButton, pagination, setPagination } =
        useTableFilters(initialFilters);

    const query = useGetStoreOrderList({
        ...(appliedFilters.lifecycleStatus ? { lifecycleStatus: appliedFilters.lifecycleStatus as any } : {}),
        ...(appliedFilters.store ? { companyDebtorId: appliedFilters.store } : {}),
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
    });

    const rows: StoreOrder[] = query?.data?.data?.rows || [];
    const totalRowCount = query?.data?.data?.count || 0;

    const { data: debtorsRes } = useDebtorList({ limit: 1000, offset: 0 });
    const stores = (debtorsRes?.data?.rows as any[]) || [];

    const openLifecycle = (record: StoreOrder, kind: string) => {
        setActionTarget(record);
        setActionKind(kind);
    };

    const columns: ColumnDef<StoreOrder>[] = [
        {
            accessorKey: 'clientDocumentId',
            header: 'Reference',
            cell: ({ row }) => (
                <div>
                    <div className="font-semibold">{row.original.clientDocumentId || row.original.id}</div>
                    <div className="font-mono text-xs text-muted-foreground">v{row.original.lifecycleVersion ?? 0}</div>
                </div>
            ),
        },
        {
            accessorKey: 'companyDebtorName',
            header: 'Store',
            cell: ({ row }) => row.original.companyDebtorName || row.original.companyDebtorId || '—',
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
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Schedule delivery" onClick={() => openLifecycle(r, 'schedule')}>
                                <CalendarClock className="h-4 w-4 text-indigo-600" />
                            </Button>
                        )}
                        {status === 'SCHEDULED' && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Allocate inventory" onClick={() => openLifecycle(r, 'allocate')}>
                                <PackageCheck className="h-4 w-4 text-violet-600" />
                            </Button>
                        )}
                        {status === 'ALLOCATED' && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Confirm picked" onClick={() => openLifecycle(r, 'pick')}>
                                <ClipboardList className="h-4 w-4 text-amber-600" />
                            </Button>
                        )}
                        {status === 'PICKED' && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Dispatch" onClick={() => openLifecycle(r, 'dispatch')}>
                                <Truck className="h-4 w-4 text-blue-600" />
                            </Button>
                        )}
                        {status === 'DISPATCHED' && (
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0" title="Confirm delivery" onClick={() => openLifecycle(r, 'delivery')}>
                                <HandCoins className="h-4 w-4 text-emerald-600" />
                            </Button>
                        )}
                        {!['DELIVERED', 'CANCELLED'].includes(status) && (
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
                                            onSelect={(value) => setFilters({ ...filters, lifecycleStatus: String(value || '') })}
                                        />
                                    </div>
                                </div>
                                <div className="min-w-[200px]">
                                    <Label className="text-xs">Store</Label>
                                    <div className="mt-1">
                                        <SelectPopover
                                            title="Store"
                                            onlyTitle={myDebtorId ? 'My store' : 'All stores'}
                                            selectedValue={filters.store || ''}
                                            options={[{ label: 'All stores', value: '' }, ...stores.map((s) => ({ label: s.name || s.tradingAs || s.id, value: s.id }))]}
                                            onSelect={(value) => setFilters({ ...filters, store: String(value || '') })}
                                        />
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
                />

                {viewTarget && <OrderViewDialog record={viewTarget} onClose={() => setViewTarget(null)} />}

                {actionTarget && <LifecycleActionDialog record={actionTarget} kind={actionKind} onClose={() => setActionTarget(null)} stores={stores} />}
            </div>
        </PageLoader>
    );
};

// --------------------------------------- Create ---------------------------------------

interface CreateOrderDialogProps {
    open: boolean;
    onClose: () => void;
    stores: any[];
    defaultStoreId?: string;
}

const CreateOrderDialog = ({ open, onClose, stores, defaultStoreId }: CreateOrderDialogProps) => {
    const createMutation = useCreateStoreOrder();
    const [storeId, setStoreId] = useState(defaultStoreId || '');
    const [source, setSource] = useState<string>('OFFLINE');
    const [date, setDate] = useState('');
    const [memo, setMemo] = useState('');
    const [items, setItems] = useState<StoreOrderItem[]>([]);

    const clientDocumentId = useMemo(() => `SO-${generateUniqueInvoiceId()}`, [open]);

    const handleCreate = () => {
        if (!storeId) return toast.error('Select a store');
        if (!items.length) return toast.error('Add at least one item');
        createMutation.mutate(
            {
                clientDocumentId,
                companyDebtorId: storeId,
                orderSource: source as any,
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
                        toast.success('Store order created');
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
                    <DialogTitle>Create Store Order</DialogTitle>
                    <DialogDescription>
                        Reference: <span className="font-mono">{clientDocumentId}</span>. Creating does not reserve inventory.
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                        <div>
                            <div className="mb-1 text-sm font-medium text-muted-foreground">Store</div>
                            <SelectPopover
                                title="Store"
                                onlyTitle="Select store"
                                selectedValue={storeId || ''}
                                options={stores.map((s) => ({ label: s.name || s.tradingAs || s.id, value: s.id }))}
                                onSelect={(value) => setStoreId(String(value || ''))}
                            />
                        </div>
                        <div>
                            <div className="mb-1 text-sm font-medium text-muted-foreground">Order Source</div>
                            <SelectPopover
                                title="Source"
                                onlyTitle="Select source"
                                selectedValue={source || ''}
                                options={STORE_ORDER_SOURCES.map((s) => ({ label: s, value: s }))}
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

// --------------------------------------- View ---------------------------------------

const OrderViewDialog = ({ record, onClose }: { record: StoreOrder; onClose: () => void }) => {
    const { data: res, isLoading } = useGetStoreOrderById(record.id);
    const order = res?.data || record;

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        Store Order — {order.clientDocumentId || order.id}
                    </DialogTitle>
                    <DialogDescription>
                        <Badge variant="outline" className="mt-1">
                            {order.lifecycleStatus}
                        </Badge>
                    </DialogDescription>
                </DialogHeader>
                <PageLoader isLoading={isLoading}>
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-3">
                            <div>
                                <div className="text-muted-foreground">Store</div>
                                <div className="font-medium">{order.companyDebtorName || order.companyDebtorId || '—'}</div>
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
                                <div className="text-muted-foreground">Requested Delivery</div>
                                <div className="font-medium">
                                    {order.requestedDeliveryDate ? new Date(order.requestedDeliveryDate).toLocaleDateString() : '—'}
                                </div>
                            </div>
                            <div>
                                <div className="text-muted-foreground">Scheduled</div>
                                <div className="font-medium">
                                    {order.scheduledDeliveryDate ? new Date(order.scheduledDeliveryDate).toLocaleDateString() : '—'}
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
                    </div>
                </PageLoader>
            </DialogContent>
        </Dialog>
    );
};

// --------------------------------------- Lifecycle actions ---------------------------------------

interface LifecycleActionDialogProps {
    record: StoreOrder;
    kind: string;
    onClose: () => void;
    stores: any[];
}

interface ActionLine {
    id?: string;
    companyStockDetailId: string;
    description?: string;
    itemCode?: string;
    quantity: number;
    rejectedQuantity?: number;
}

const LifecycleActionDialog = ({ record, kind, onClose, stores }: LifecycleActionDialogProps) => {
    const scheduleMut = useScheduleDelivery();
    const allocateMut = useAllocateInventory();
    const pickMut = useConfirmPicked();
    const dispatchMut = useDispatchOrder();
    const deliveryMut = useConfirmDelivery();
    const cancelMut = useCancelStoreOrder();
    const checkingTemplate = useGetCheckingTemplate();

    const { data: usersRes } = useGetUsers({ status: 'ACTIVE', limit: 1000, offset: 0 });
    const { data: warehousesRes } = useGetWarehouses({ limit: 1000, offset: 0 });
    const users = usersRes?.data || [];
    const warehouses = warehousesRes?.data || [];

    const [scheduleDate, setScheduleDate] = useState('');
    const [responsibleUserId, setResponsibleUserId] = useState('');
    const [allocLines, setAllocLines] = useState<ActionLine[]>(
        (record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
        })),
    );
    const [pickLines, setPickLines] = useState<ActionLine[]>(
        (record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
        })),
    );
    const [dispatchLines, setDispatchLines] = useState<ActionLine[]>(
        (record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
        })),
    );
    const [deliveryLines, setDeliveryLines] = useState<ActionLine[]>(
        (record.items || []).map((i) => ({
            id: i.id,
            companyStockDetailId: i.companyStockDetailId,
            description: i.description,
            itemCode: i.itemCode,
            quantity: i.quantity,
            rejectedQuantity: 0,
        })),
    );
    const [warehouseMap, setWarehouseMap] = useState<Record<string, string>>({});
    const [checkingSessionId, setCheckingSessionId] = useState('');
    const [notes, setNotes] = useState('');
    const [cancelNotes, setCancelNotes] = useState('');
    const [isPending, setIsPending] = useState(false);

    const version = record.lifecycleVersion ?? 0;
    const nextVersion = version + 1;
    const clientEventId = `${record.clientDocumentId || record.id}-${kind.toUpperCase()}-${Date.now()}`;

    const run = (fn: () => Promise<any>, onOk: string) => {
        setIsPending(true);
        fn().then((data) => {
            setIsPending(false);
            if (data?.success) {
                toast.success(onOk);
                onClose();
            } else {
                toast.error(data?.message || 'Action failed');
            }
        }).catch((error) => {
            setIsPending(false);
            // @ts-ignore
            toast.error(error?.response?.data?.message || 'Internal Server Error!');
        });
    };

    const handleActions = () => {
        if (kind === 'schedule') {
            if (!scheduleDate) return toast.error('Select a scheduled delivery date');
            run(
                () => scheduleMut.mutateAsync({ id: record.id, lifecycleVersion: version, clientEventId, scheduledDeliveryDate: scheduleDate, responsibleUserId: responsibleUserId || undefined }),
                'Delivery scheduled',
            );
        } else if (kind === 'allocate') {
            const items = allocLines
                .filter((l) => l.quantity > 0 && warehouseMap[l.companyStockDetailId])
                .map((l) => ({ id: l.id, quantity: l.quantity, companyStockInventoryId: warehouseMap[l.companyStockDetailId] }));
            if (!items.length) return toast.error('Allocate at least one item to a warehouse');
            run(
                () => allocateMut.mutateAsync({ id: record.id, lifecycleVersion: version, clientEventId, items }),
                'Inventory allocated',
            );
        } else if (kind === 'pick') {
            const items = pickLines.filter((l) => l.quantity > 0).map((l) => ({ id: l.id, quantity: l.quantity }));
            run(() => pickMut.mutateAsync({ id: record.id, lifecycleVersion: version, clientEventId, items }), 'Picked quantities confirmed');
        } else if (kind === 'dispatch') {
            run(
                () => dispatchMut.mutateAsync({ id: record.id, lifecycleVersion: version, clientEventId, invoiceCheckingSessionId: checkingSessionId, items: dispatchLines.map((l) => ({ id: l.id, quantity: l.quantity })) }),
                'Order dispatched',
            );
        } else if (kind === 'delivery') {
            run(
                () =>
                    deliveryMut.mutateAsync({
                        id: record.id,
                        lifecycleVersion: version,
                        clientEventId,
                        invoiceCheckingSessionId: checkingSessionId,
                        notes: notes || undefined,
                        items: deliveryLines.map((l) => ({ id: l.id, quantity: l.quantity, rejectedQuantity: l.rejectedQuantity ?? 0 })),
                    }),
                'Delivery confirmed',
            );
        } else if (kind === 'cancel') {
            run(
                () => cancelMut.mutateAsync({ id: record.id, lifecycleVersion: version, clientEventId, notes: cancelNotes || undefined }),
                'Store order cancelled',
            );
        }
    };

    const handleCheckingTemplate = (direction: 'OUTGOING' | 'INCOMING') => {
        run(
            async () => {
                const clientDocumentId = `${record.clientDocumentId || record.id}-${direction}-${Date.now()}`;
                const resData = await checkingTemplate.mutateAsync({ id: record.id, direction, clientDocumentId });
                if (resData?.success) {
                    const template = resData.data;
                    toast.info('Checking template generated — send it to the invoice-checking flow');
                    return { success: true, message: 'Template generated' };
                }
                return { success: false, message: resData?.message };
            },
            'Checking template generated',
        );
    };

    const setLineQty = (list: ActionLine[], setter: (l: ActionLine[]) => void, index: number, qty: number) => {
        setter(list.map((l, i) => (i === index ? { ...l, quantity: qty } : l)));
    };

    const setLineRejected = (index: number, qty: number) => {
        setDeliveryLines((list) => list.map((l, i) => (i === index ? { ...l, rejectedQuantity: qty } : l)));
    };

    const titleMap: Record<string, string> = {
        schedule: 'Schedule Delivery',
        allocate: 'Allocate Inventory',
        pick: 'Confirm Picked Quantities',
        dispatch: 'Dispatch Order',
        delivery: 'Confirm Delivery',
        cancel: 'Cancel Order',
    };

    return (
        <Dialog open onOpenChange={onClose}>
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>{titleMap[kind]}</DialogTitle>
                    <DialogDescription>
                        {record.clientDocumentId || record.id} • v{version} → v{nextVersion}. Quantities are cumulative totals.
                    </DialogDescription>
                </DialogHeader>

                <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
                    {kind === 'schedule' && (
                        <div className="space-y-4">
                            <div>
                                <Label className="text-sm font-medium">Scheduled Delivery Date</Label>
                                <Input type="date" className="mt-1" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} />
                                <p className="mt-1 text-xs text-muted-foreground">
                                    The backend adjusts the date to the store's configured weekly delivery day.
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
                                Assign each item to a warehouse/inventory. Inventory is reserved during allocation.
                            </p>
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-xs text-muted-foreground">
                                        <th className="py-1">Product</th>
                                        <th className="py-1 text-right">Qty</th>
                                        <th className="py-1">Warehouse</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {allocLines.map((l, i) => (
                                        <tr key={i} className="border-b">
                                            <td className="py-1">{l.description || l.itemCode || l.companyStockDetailId}</td>
                                            <td className="py-1 text-right">
                                                <Input type="number" min={0} className="h-7 w-20 ml-auto" value={l.quantity} onChange={(e) => setLineQty(allocLines, setAllocLines, i, Number(e.target.value) || 0)} />
                                            </td>
                                            <td className="py-1">
                                                <SelectPopover
                                                    title="Warehouse"
                                                    onlyTitle="Select warehouse"
                                                    selectedValue={warehouseMap[l.companyStockDetailId] || ''}
                                                    options={warehouses.map((w) => ({ label: w.warehouse || w.name, value: w.id }))}
                                                    onSelect={(value) => setWarehouseMap((m) => ({ ...m, [l.companyStockDetailId]: String(value || '') }))}
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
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
                                            <td className="py-1">{l.description || l.itemCode || l.companyStockDetailId}</td>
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
                                            <td className="py-1">{l.description || l.itemCode || l.companyStockDetailId}</td>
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
                                            <td className="py-1">{l.description || l.itemCode || l.companyStockDetailId}</td>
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
                        {isPending ? 'Submitting…' : kind === 'cancel' ? 'Cancel Order' : `Confirm ${titleMap[kind]}`}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default Orders;
