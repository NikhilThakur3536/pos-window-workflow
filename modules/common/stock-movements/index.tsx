'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import SelectPopover from '@/components/select-popover';
import { ArrowRightLeft, Loader2, Plus, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import moment from 'moment';
import { useGetWarehouses, type WarehouseDetails } from '@/api-queries/warehouse';
import {
    useGetCompanyDebtorOrderById,
    useGetCompanyDebtorOrderList,
    type CompanyDebtorOrder,
} from '@/api-queries/company-debtor-orders';
import { useGetOverSupplyApproval } from '@/api-queries/over-supply-approval';
import {
    STOCK_MOVEMENT_TYPES,
    useCreateStockMovement,
    useGetStockMovements,
    type CreateStockMovementInput,
    type StockMovementRecord,
    type StockMovementType,
} from '@/api-queries/stock-movements';
import { getOverSupplyApprovalId, isOverSupplyError } from '@/hooks/use-approval-required';

interface MovementLine {
    id?: string;
    companyStockDetailId: string;
    description?: string;
    itemCode?: string;
    quantity: number;
}

const qty = (value?: number | string | null) => {
    const n = Number(value ?? 0);
    return Number.isFinite(n) ? n : 0;
};

const StockMovementDialog = ({
    open,
    onClose,
    onCreated,
}: {
    open: boolean;
    onClose: () => void;
    onCreated: () => void;
}) => {
    const createMutation = useCreateStockMovement();
    const [warehouseId, setWarehouseId] = useState('');
    const [saleOrderId, setSaleOrderId] = useState('');
    const [overrideReason, setOverrideReason] = useState('');
    const [lines, setLines] = useState<MovementLine[]>([]);
    const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null);
    const pendingPayloadRef = useRef<CreateStockMovementInput | null>(null);

    const { data: warehousesRes } = useGetWarehouses({ limit: 1000, offset: 0 });
    const rawWarehouses = (warehousesRes?.data || []) as
        | WarehouseDetails[]
        | { count?: number; rows?: WarehouseDetails[] };
    const warehouses = Array.isArray(rawWarehouses) ? rawWarehouses : rawWarehouses?.rows || [];

    const { data: ordersRes } = useGetCompanyDebtorOrderList({ limit: 200, offset: 0 });
    const orders: CompanyDebtorOrder[] = ordersRes?.data?.rows || [];

    const { data: detailRes, isFetching: isLoadingOrder } = useGetCompanyDebtorOrderById(
        saleOrderId || null,
    );
    const order = detailRes?.data;

    const overSupplyQuery = useGetOverSupplyApproval(pendingApprovalId);

    useEffect(() => {
        if (!open) return;
        setWarehouseId('');
        setSaleOrderId('');
        setOverrideReason('');
        setLines([]);
        setPendingApprovalId(null);
        pendingPayloadRef.current = null;
    }, [open]);

    useEffect(() => {
        if (!order) return;
        setWarehouseId((current) => current || order.warehouseId || '');
        const items = order.items || order.salesOrderItems || [];
        setLines(
            items.map((item) => {
                const outstanding = Math.max(
                    0,
                    qty(item.pickedQuantity) - qty(item.dispatchedQuantity),
                );
                return {
                    id: item.id,
                    companyStockDetailId: item.companyStockDetailId,
                    description: item.description,
                    itemCode: item.itemCode,
                    quantity: outstanding || qty(item.quantity),
                };
            }),
        );
    }, [order?.id]);

    useEffect(() => {
        if (!pendingApprovalId) return;
        const status = overSupplyQuery.data?.data?.status;
        if (status === 'REJECTED') {
            toast.error('Stock transfer was rejected by the supervisor.');
            setPendingApprovalId(null);
            pendingPayloadRef.current = null;
            return;
        }
        if (status !== 'APPROVED') return;

        const payload = pendingPayloadRef.current;
        setPendingApprovalId(null);
        pendingPayloadRef.current = null;
        if (!payload) return;
        toast.success('Stock transfer approved. Posting the movement…');
        submit(payload, true);
    }, [overSupplyQuery.data, pendingApprovalId]);

    const orderOptions = useMemo(
        () =>
            orders.map((item) => ({
                label: `${item.clientDocumentId || item.salesOrderNumber || item.id} · ${
                    item.companyDebtorName || 'Store'
                }`,
                value: item.saleOrderId || item.id,
            })),
        [orders],
    );

    const updateLine = (index: number, quantity: number) => {
        setLines((current) =>
            current.map((line, lineIndex) =>
                lineIndex === index ? { ...line, quantity } : line,
            ),
        );
    };

    function submit(payload: CreateStockMovementInput, isRetry = false) {
        createMutation.mutate(payload, {
            onSuccess: (response) => {
                if (!response.success) {
                    toast.error(response.message || 'Stock movement could not be created');
                    return;
                }
                toast.success('Stock transfer posted');
                onCreated();
                onClose();
            },
            onError: (error) => {
                if (isOverSupplyError(error)) {
                    const approvalId = getOverSupplyApprovalId(error);
                    if (isRetry) {
                        pendingPayloadRef.current = null;
                        toast.error(
                            'The approval was recorded but the transfer is still blocked. Ask the supervisor to review it again.',
                        );
                    } else if (approvalId) {
                        pendingPayloadRef.current = payload;
                        setPendingApprovalId(approvalId);
                        toast.info('Over-supply approval requested. Waiting for a supervisor.');
                    } else {
                        toast.error('Over-supply approval is required for this transfer.');
                    }
                    return;
                }
                // @ts-ignore
                toast.error(error?.response?.data?.message || 'Internal Server Error!');
            },
        });
    }

    const handleSubmit = () => {
        if (!warehouseId) return toast.error('Select the source warehouse');
        if (!saleOrderId) return toast.error('Select a sales order');
        const items = lines.filter((line) => line.quantity > 0);
        if (!items.length) return toast.error('Enter a transfer quantity for at least one item');
        const payload: CreateStockMovementInput = {
            movementType: 'TRANSFER_OUT',
            warehouseId,
            salesOrderId: saleOrderId,
            ...(overrideReason.trim() ? { overrideReason: overrideReason.trim() } : {}),
            items: items.map((line) => ({
                companyStockDetailId: line.companyStockDetailId,
                ...(line.id ? { salesOrderItemId: line.id } : {}),
                quantity: line.quantity,
            })),
        };
        submit(payload);
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && !createMutation.isPending && !pendingApprovalId) onClose();
            }}
        >
            <DialogContent className="sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>Create Stock Transfer Out</DialogTitle>
                    <DialogDescription>
                        Move stock out of a warehouse against a sales order. Over-supply requires supervisor
                        approval.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div>
                            <Label className="text-sm">Source Warehouse</Label>
                            <div className="mt-1">
                                <SelectPopover
                                    title="Warehouse"
                                    onlyTitle="Select warehouse"
                                    selectedValue={warehouseId}
                                    options={warehouses.map((warehouse) => ({
                                        label: warehouse.warehouse || warehouse.name || warehouse.id,
                                        value: warehouse.id,
                                    }))}
                                    onSelect={(value) => setWarehouseId(String(value || ''))}
                                />
                            </div>
                        </div>
                        <div>
                            <Label className="text-sm">Sales Order</Label>
                            <div className="mt-1">
                                <SelectPopover
                                    title="Sales Order"
                                    onlyTitle="Select sales order"
                                    selectedValue={saleOrderId}
                                    options={orderOptions}
                                    onSelect={(value) => setSaleOrderId(String(value || ''))}
                                />
                            </div>
                        </div>
                    </div>

                    <div>
                        <Label className="text-sm">Override Reason</Label>
                        <Input
                            className="mt-1"
                            value={overrideReason}
                            onChange={(event) => setOverrideReason(event.target.value)}
                            placeholder="Required when transferring more than available stock"
                        />
                    </div>

                    <div className="rounded-md border">
                        <div className="grid grid-cols-[1fr_120px] border-b px-3 py-2 text-xs font-medium">
                            <span>Item</span>
                            <span className="text-right">Transfer Qty</span>
                        </div>
                        {isLoadingOrder ? (
                            <div className="flex items-center justify-center p-6">
                                <Loader2 className="h-5 w-5 animate-spin" />
                            </div>
                        ) : lines.length ? (
                            lines.map((line, index) => (
                                <div
                                    key={`${line.id || line.companyStockDetailId}-${index}`}
                                    className="grid grid-cols-[1fr_120px] items-center gap-2 border-b px-3 py-2 last:border-b-0"
                                >
                                    <div className="min-w-0">
                                        <div className="truncate text-sm">{line.description || '—'}</div>
                                        <div className="text-muted-foreground text-xs">{line.itemCode || ''}</div>
                                    </div>
                                    <Input
                                        type="number"
                                        min={0}
                                        step="0.01"
                                        className="h-8 text-right"
                                        value={line.quantity || ''}
                                        onChange={(event) =>
                                            updateLine(index, Number(event.target.value) || 0)
                                        }
                                    />
                                </div>
                            ))
                        ) : (
                            <p className="text-muted-foreground p-4 text-center text-sm">
                                Select a sales order with items.
                            </p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={createMutation.isPending || !!pendingApprovalId}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        onClick={handleSubmit}
                        disabled={createMutation.isPending || !!pendingApprovalId}
                    >
                        {createMutation.isPending
                            ? 'Posting…'
                            : pendingApprovalId
                              ? 'Awaiting Approval'
                              : 'Post Transfer Out'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

const StockMovements = () => {
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
    const [movementType, setMovementType] = useState<StockMovementType | ''>('TRANSFER_OUT');
    const [createOpen, setCreateOpen] = useState(false);

    const query = useGetStockMovements({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(movementType ? { movementType } : {}),
    });
    const rows = query.data?.data?.rows || [];
    const totalRowCount = query.data?.data?.count || 0;

    const columns: ColumnDef<StockMovementRecord>[] = [
        {
            id: 'movement',
            header: 'Movement',
            cell: ({ row }) => (
                <div>
                    <div className="font-medium">
                        {row.original.movementNumber || row.original.id}
                    </div>
                    <div className="text-muted-foreground text-xs">
                        {row.original.createdAt
                            ? moment(row.original.createdAt).format('DD MMM YY HH:mm')
                            : '—'}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'movementType',
            header: 'Type',
            cell: ({ row }) => (
                <Badge variant="outline">{(row.original.movementType || '—').replace(/_/g, ' ')}</Badge>
            ),
        },
        {
            id: 'warehouse',
            header: 'Warehouse',
            cell: ({ row }) => row.original.warehouseName || row.original.warehouseId || '—',
        },
        {
            id: 'order',
            header: 'Sales Order',
            cell: ({ row }) => (
                <div>
                    <div>{row.original.salesOrderNumber || row.original.salesOrderId || '—'}</div>
                    <div className="text-muted-foreground text-xs">
                        {row.original.companyDebtorName || ''}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: 'totalQuantity',
            header: 'Qty',
            cell: ({ row }) => row.original.totalQuantity ?? '—',
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => <Badge variant="outline">{row.original.status || '—'}</Badge>,
        },
    ];

    return (
        <PageLoader isLoading={query.isLoading}>
            <div className="space-y-4 p-3">
                <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                        <h1 className="flex items-center gap-2 text-base font-semibold">
                            <ArrowRightLeft className="h-4 w-4" /> Stock Movements
                        </h1>
                        <p className="text-muted-foreground text-xs">
                            Transfer stock out of a warehouse against a sales order. Over-supply is routed to a
                            supervisor.
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="min-w-[180px]">
                            <SelectPopover
                                title="Movement Type"
                                onlyTitle="All Types"
                                selectedValue={movementType}
                                options={[
                                    { label: 'All Types', value: '' },
                                    ...STOCK_MOVEMENT_TYPES.map((type) => ({
                                        label: type.replace(/_/g, ' '),
                                        value: type,
                                    })),
                                ]}
                                onSelect={(value) =>
                                    setMovementType(String(value || '') as StockMovementType | '')
                                }
                            />
                        </div>
                        <Button
                            variant="outline"
                            className="gap-2"
                            disabled={query.isFetching}
                            onClick={() => query.refetch()}
                        >
                            <RefreshCw className={`h-4 w-4 ${query.isFetching ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>
                        <Button className="gap-2" onClick={() => setCreateOpen(true)}>
                            <Plus className="h-4 w-4" /> Transfer Out
                        </Button>
                    </div>
                </div>

                <DataTable
                    query={query}
                    data={rows}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />

                <StockMovementDialog
                    open={createOpen}
                    onClose={() => setCreateOpen(false)}
                    onCreated={() => query.refetch()}
                />
            </div>
        </PageLoader>
    );
};

export default StockMovements;
