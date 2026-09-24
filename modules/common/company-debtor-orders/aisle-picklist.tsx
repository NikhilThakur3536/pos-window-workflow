'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { toast } from 'sonner';
import { CalendarClock, ChevronsUpDown, FileDown, Loader2 } from 'lucide-react';
import { useAuthUser } from '@/stores/auth-user.store';
import { useDebtorList } from '@/api-queries/debtor';
import { useGetCompanyDebtorOrderList, type CompanyDebtorOrder } from '@/api-queries/company-debtor-orders';
import {
    PICKLIST_SORT_OPTIONS,
    PicklistSortBy,
    PicklistSummary,
    WarehousePicklistLine,
    useGenerateWarehousePicklist,
} from '@/api-queries/company/warehouse-location';
import SelectPopover from '@/components/select-popover';

const ORDER_PAGE_SIZE = 20;

const AislePicklist = () => {
    const currentUser = useAuthUser((state) => state.user);
    const isStoreUser = currentUser?.userType === 'COMPANY-DEBTOR-USER';
    const myDebtorId = currentUser?.companyDebtorId || '';

    const [storeId, setStoreId] = useState(myDebtorId);
    const [orderId, setOrderId] = useState('');
    const [sortBy, setSortBy] = useState<PicklistSortBy>('AISLE');
    const [ordersLoaded, setOrdersLoaded] = useState(ORDER_PAGE_SIZE);

    const generateMut = useGenerateWarehousePicklist();
    const [generatedFor, setGeneratedFor] = useState<{ reference?: string; status?: string; sortBy?: PicklistSortBy } | null>(null);

    const { data: debtorsRes } = useDebtorList({ limit: 1000, offset: 0 });
    const stores = (debtorsRes?.data?.rows as any[]) || [];

    const activeStoreId = isStoreUser ? myDebtorId : storeId;

    const ordersQuery = useGetCompanyDebtorOrderList({
        ...(activeStoreId ? { companyDebtorId: activeStoreId } : {}),
        limit: ordersLoaded,
        offset: 0,
    });

    const orders: CompanyDebtorOrder[] = ordersQuery?.data?.data?.rows || [];
    const orderCount = ordersQuery?.data?.data?.count || 0;

    const storeName = useMemo(() => {
        const map: Record<string, string> = {};
        stores.forEach((s: any) => {
            if (s?.id) map[s.id] = s.name || s.tradingAs || s.id;
        });
        return activeStoreId ? map[activeStoreId] || '—' : '—';
    }, [stores, activeStoreId]);

    const selectedOrder = orders.find((o) => o.id === orderId) || null;

    const allLines: WarehousePicklistLine[] = useMemo(() => {
        const data = generateMut.data?.data;
        return Array.isArray(data) ? data : data?.rows || [];
    }, [generateMut.data]);

    const picklistSummary: PicklistSummary | undefined = useMemo(() => {
        const data = generateMut.data?.data;
        return !Array.isArray(data) ? data?.summary : undefined;
    }, [generateMut.data]);

    const isUnassigned = (l: WarehousePicklistLine) =>
        !l.warehouseLocationId || (l.locationPath || l.displayPath || '').toUpperCase() === 'UNASSIGNED';

    const assigned = allLines.filter((l) => !isUnassigned(l));
    const unassigned = allLines.filter(isUnassigned);

    const generate = () => {
        if (!activeStoreId) return toast.error('Select a store first');
        if (!orderId) return toast.error('Select an order');
        generateMut.mutate(
            {
                sourceDocumentType: 'COMPANY_DEBTOR_ORDER',
                sourceDocumentId: orderId,
                companyDebtorId: activeStoreId || undefined,
                sortBy,
            },
            {
                onSuccess: (data) => {
                    const list = Array.isArray(data?.data) ? data.data : data?.data?.rows || [];
                    const respData = Array.isArray(data?.data) ? null : data?.data;
                    setGeneratedFor({
                        reference: respData?.sourceDocumentNumber || selectedOrder?.clientDocumentId,
                        status: respData?.lifecycleStatus || selectedOrder?.lifecycleStatus,
                        sortBy: respData?.sortBy || sortBy,
                    });
                    if (data.success) {
                        toast.success(`Picklist generated (${list.length} lines)`);
                    } else {
                        toast.error(data.message || 'Failed to generate picklist');
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    const downloadCsv = () => {
        if (!allLines.length) return;
        const escape = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const rows = [
            ['Product', 'Batch', 'Expiry', 'Quantity', 'Location Path'].join(','),
            ...allLines.map((l) =>
                [
                    escape(l.productName || l.description || l.itemCode || l.companyStockDetailId || ''),
                    escape(l.batchNumber || ''),
                    escape(l.expiryDate ? new Date(l.expiryDate).toLocaleDateString() : ''),
                    String(l.requestedQuantity ?? l.allocatedQuantity ?? ''),
                    escape(l.locationPath || l.displayPath || 'UNASSIGNED'),
                ].join(','),
            ),
        ].join('\n');
        const blob = new Blob([rows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `picklist-${generatedFor?.reference || orderId}-${sortBy}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    const renderLine = (l: WarehousePicklistLine, idx: number) => (
        <tr key={`${l.companyStockDetailId || l.saleOrderItemId || l.batchNumber || ''}-${idx}`} className="border-b">
            <td className="py-1 font-medium">{l.productName || l.description || l.itemCode || l.companyStockDetailId || '—'}</td>
            <td className="py-1 text-right tabular-nums">{l.batchNumber || '—'}</td>
            <td className="py-1 text-right tabular-nums">{l.expiryDate ? new Date(l.expiryDate).toLocaleDateString() : '—'}</td>
            <td className="py-1 text-right tabular-nums">{l.requestedQuantity ?? l.allocatedQuantity ?? '—'}</td>
            <td className="py-1 font-mono text-xs">{l.locationPath || l.displayPath || '—'}</td>
        </tr>
    );

    return (
        <PageLoader isLoading={ordersQuery.isLoading || generateMut.isPending}>
            <div className="space-y-4 px-2">
                <div className="flex flex-wrap items-end gap-3">
                    {!isStoreUser ? (
                        <div className="min-w-[220px]">
                            <Label className="text-xs">Debtor / Store</Label>
                            <div className="mt-1">
                                <SelectPopover
                                    title="Debtor / Store"
                                    onlyTitle="Select store"
                                    selectedValue={storeId}
                                    options={stores.map((s) => ({ value: s.id, label: s.name || s.tradingAs || s.id }))}
                                    onSelect={(v) => {
                                        setStoreId(String(v || ''));
                                        setOrderId('');
                                        setOrdersLoaded(ORDER_PAGE_SIZE);
                                    }}
                                    selectClass="h-9 text-xs"
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-xs text-muted-foreground">
                            Store: {storeName}
                        </div>
                    )}

                    <div className="min-w-[280px] flex-1">
                        <Label className="text-xs">Company Debtor Order</Label>
                        <div className="mt-1">
                            <SelectPopover
                                title="Order"
                                onlyTitle={orders.length ? 'Select an allocated order' : 'No orders'}
                                selectedValue={orderId}
                                options={orders.map((o) => ({
                                    value: o.id,
                                    label: `${o.clientDocumentId || o.id} — ${o.lifecycleStatus} (${o.totalQuantity ?? '?'})`,
                                }))}
                                onSelect={(v) => setOrderId(String(v || ''))}
                                selectClass="h-9 text-xs"
                                disabled={!activeStoreId}
                                isSearching={ordersQuery.isFetching}
                                hasMore={orders.length < orderCount}
                                onLoadMore={() =>
                                    setOrdersLoaded((prev) => Math.min(prev + ORDER_PAGE_SIZE, orderCount))
                                }
                            />
                        </div>
                    </div>

                    <div className="min-w-[160px]">
                        <Label className="text-xs">Sort By</Label>
                        <div className="mt-1">
                            <Select value={sortBy} onValueChange={(v) => setSortBy(v as PicklistSortBy)}>
                                <SelectTrigger className="!h-9 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {PICKLIST_SORT_OPTIONS.map((s) => (
                                        <SelectItem key={s} value={s}>
                                            {s === 'AISLE' ? 'Aisle (walking order)' : 'Alphabetical'}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <Button className="bg-blue-600 text-xs hover:bg-blue-700" onClick={generate} disabled={!activeStoreId || !orderId || generateMut.isPending}>
                        {generateMut.isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <ChevronsUpDown className="mr-1 h-4 w-4" />}
                        Generate Picklist
                    </Button>

                    {allLines.length ? (
                        <Button variant="outline" className="text-xs" onClick={downloadCsv}>
                            <FileDown className="mr-1 h-4 w-4" /> CSV
                        </Button>
                    ) : null}
                </div>

                <Separator />

                {generatedFor ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="secondary">{generatedFor.reference || 'Picklist'}</Badge>
                        <Badge variant="outline">{generatedFor.status}</Badge>
                        <Badge variant="outline">Sort: {generatedFor.sortBy}</Badge>
                        <span className="text-muted-foreground">
                            {allLines.length} line{allLines.length === 1 ? '' : 's'}
                        </span>
                        {selectedOrder ? (
                            <span className="flex items-center gap-1 text-muted-foreground">
                                <CalendarClock className="h-3.5 w-3.5" />
                                {selectedOrder.scheduledDeliveryDate
                                    ? new Date(selectedOrder.scheduledDeliveryDate).toLocaleDateString()
                                    : 'No delivery date'}
                            </span>
                        ) : null}
                    </div>
                ) : null}

                {picklistSummary ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <Badge variant="secondary">Lines: {picklistSummary.lineCount}</Badge>
                        <Badge variant="outline">Requested: {picklistSummary.requestedQuantity}</Badge>
                        <Badge variant="outline">Allocated: {picklistSummary.allocatedQuantity}</Badge>
                        <Badge variant="outline">Picked: {picklistSummary.pickedQuantity}</Badge>
                        {picklistSummary.shortageQuantity > 0 ? (
                            <Badge variant="destructive">Shortage: {picklistSummary.shortageQuantity}</Badge>
                        ) : (
                            <Badge variant="outline">Shortage: 0</Badge>
                        )}
                        {picklistSummary.unassignedLocationLines > 0 ? (
                            <Badge className="bg-orange-600 hover:bg-orange-700">
                                Unassigned lines: {picklistSummary.unassignedLocationLines}
                            </Badge>
                        ) : (
                            <Badge variant="outline">Unassigned lines: 0</Badge>
                        )}
                    </div>
                ) : null}

                {!allLines.length ? (
                    <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                        Select an allocated order and sort order, then generate the warehouse picklist.
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div>
                            <div className="mb-1 text-sm font-semibold">Assigned locations</div>
                            {assigned.length ? (
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-xs text-muted-foreground">
                                            <th className="py-1">Product</th>
                                            <th className="py-1 text-right">Batch</th>
                                            <th className="py-1 text-right">Expiry</th>
                                            <th className="py-1 text-right">Qty</th>
                                            <th className="py-1">Location Path</th>
                                        </tr>
                                    </thead>
                                    <tbody>{assigned.map(renderLine)}</tbody>
                                </table>
                            ) : (
                                <div className="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
                                    No inventory assigned to a location.
                                </div>
                            )}
                        </div>

                        {unassigned.length ? (
                            <div>
                                <div className="mb-1 text-sm font-semibold text-orange-700">UNASSIGNED inventory</div>
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b text-left text-xs text-muted-foreground">
                                            <th className="py-1">Product</th>
                                            <th className="py-1 text-right">Batch</th>
                                            <th className="py-1 text-right">Expiry</th>
                                            <th className="py-1 text-right">Qty</th>
                                            <th className="py-1">Location Path</th>
                                        </tr>
                                    </thead>
                                    <tbody>{unassigned.map(renderLine)}</tbody>
                                </table>
                            </div>
                        ) : null}
                    </div>
                )}
            </div>
        </PageLoader>
    );
};

export default AislePicklist;