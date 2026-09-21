import React, { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { DataTable } from '@/components/dynamic-table/data-table';
import { toast } from 'sonner';
import type { ColumnDef, PaginationState } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { Sparkles, Save, CheckCircle2, PackageOpen, Trash2 } from 'lucide-react';
import {
    useGetReplenishmentRecommendations,
    useSaveReplenishmentRecommendations,
    useApproveReplenishmentRecommendations,
    useGetReplenishmentConversionPayload,
    type ReplenishmentRecommendItem,
    type ReplenishmentRecommendSchema,
} from '@/api-queries/suppliers';
import { StockDetails, useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import { useRouter } from 'next/router';

const makeDocumentId = () => `RR-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const ReplenishmentScreen: React.FC = () => {
    const router = useRouter();

    const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
    const [productSearch, setProductSearch] = useState('');
    const [recommendArgs, setRecommendArgs] = useState<ReplenishmentRecommendSchema | null>(null);
    const [clientDocumentId, setClientDocumentId] = useState<string>('');
    const [isSaved, setIsSaved] = useState(false);
    const [approvedState, setApprovedState] = useState<Record<string, boolean>>({});
    const [adjustedQty, setAdjustedQty] = useState<Record<string, number>>({});
    const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

    const stockQuery = useCompanyStockDetailsList({
        limit: 50,
        ...(productSearch.trim() ? { search: productSearch.trim() } : {}),
    });
    const stockRows: StockDetails[] = stockQuery?.data?.data?.rows || [];

    const query = useGetReplenishmentRecommendations(recommendArgs);
    const rows: ReplenishmentRecommendItem[] = query?.data?.data?.rows || [];
    const totalRowCount = query?.data?.data?.count || 0;
    const preparedAt = query?.data?.data?.preparedAt;

    const saveMutation = useSaveReplenishmentRecommendations();
    const approveMutation = useApproveReplenishmentRecommendations();
    const conversionMutation = useGetReplenishmentConversionPayload();

    const adjustedRows: ReplenishmentRecommendItem[] = useMemo(() => {
        if (!rows.length) return [];
        return rows.map((row) => ({
            ...row,
            recommendedQuantity: adjustedQty[row.companyStockDetailId] ?? row.recommendedQuantity,
        }));
    }, [rows, adjustedQty]);

    const toggleProduct = (id: string) => {
        setSelectedProductIds((prev) => (prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]));
    };

    const handleGenerate = () => {
        if (!selectedProductIds.length) {
            toast.error('Select at least one product to generate recommendations');
            return;
        }
        setIsSaved(false);
        setApprovedState({});
        setAdjustedQty({});
        setRecommendArgs({
            companyStockDetailIds: selectedProductIds,
            asOfDate: new Date().toISOString(),
            limit: 500,
        });
    };

    const handleSave = () => {
        if (!recommendArgs || !rows.length) return;
        const docId = clientDocumentId || makeDocumentId();
        setClientDocumentId(docId);
        setIsSaved(true);
        saveMutation.mutate(
            { clientDocumentId: docId, item: adjustedRows },
            {
                onSuccess: (data) => {
                    if (data.success) toast.success('Recommendations saved');
                    else toast.error(data.message || 'Failed to save recommendations');
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            },
        );
    };

    const handleApprove = () => {
        if (!clientDocumentId || !rows.length) {
            toast.error('Save the recommendations before approving');
            return;
        }
        const itemsToApprove = adjustedRows.map((row) => ({
            companyStockDetailId: row.companyStockDetailId,
            ...(row.companyCreditorId ? { companyCreditorId: row.companyCreditorId } : {}),
            isApproved: approvedState[row.companyStockDetailId] !== false,
            approvedQuantity: row.recommendedQuantity ?? 0,
        }));
        approveMutation.mutate(
            { clientDocumentId, itemsToApprove },
            {
                onSuccess: (data) => {
                    if (data.success) toast.success('Recommendations approved');
                    else toast.error(data.message || 'Failed to approve recommendations');
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            },
        );
    };

    const handleConversion = () => {
        if (!clientDocumentId) {
            toast.error('Save the recommendations first');
            return;
        }
        conversionMutation.mutate(
            { clientDocumentId },
            {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Failed to build conversion payload');
                        return;
                    }
                    const purchaseOrders = data.data?.purchaseOrders || [];
                    const suppliers = data.data?.suppliers || [];
                    if (purchaseOrders.length) {
                        toast.success(`Conversion payload ready for ${purchaseOrders.length} supplier PO(s)`);
                        if (purchaseOrders.length === 1 && purchaseOrders[0].companyCreditorId) {
                            router.push({
                                pathname: '/processing/purchase-orders',
                                query: {
                                    companyCreditorId: purchaseOrders[0].companyCreditorId,
                                    fromReplenishment: clientDocumentId,
                                },
                            });
                        } else {
                            router.push({
                                pathname: '/processing/purchase-orders',
                                query: { fromReplenishment: clientDocumentId },
                            });
                        }
                    } else if (suppliers.length) {
                        toast.success(`Conversion payload ready for ${suppliers.length} supplier(s)`);
                    } else {
                        toast.info('No conversion payload was produced');
                    }
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            },
        );
    };

    const columns: ColumnDef<ReplenishmentRecommendItem>[] = [
        {
            id: 'approve',
            header: 'Approved',
            cell: ({ row }) => (
                <div className="flex justify-center">
                    <Checkbox
                        checked={approvedState[row.original.companyStockDetailId] !== false}
                        onCheckedChange={(checked) =>
                            setApprovedState((prev) => ({
                                ...prev,
                                [row.original.companyStockDetailId]: !!checked,
                            }))
                        }
                    />
                </div>
            ),
        },
        {
            accessorKey: 'description',
            header: 'Product',
            cell: ({ row }) => (
                <div className="space-y-0.5">
                    <div className="font-medium">{row.original.description || '—'}</div>
                    <div className="text-xs text-muted-foreground">{row.original.itemCode || ''}</div>
                </div>
            ),
        },
        {
            accessorKey: 'supplier',
            header: 'Supplier',
            cell: ({ row }) => row.original.supplier?.name || row.original.supplier?.accountNumber || '—',
        },
        {
            accessorKey: 'stockPosition',
            header: 'Stock Position',
            cell: ({ row }) => <span className="font-mono tabular-nums">{row.original.stockPosition ?? '—'}</span>,
        },
        {
            accessorKey: 'reorderLevel',
            header: 'Reorder',
            cell: ({ row }) => (
                <div className="text-xs">
                    <div>Level: {row.original.reorderLevel ?? '—'}</div>
                    <div>Safety: {row.original.safetyStockQuantity ?? '—'}</div>
                    {row.original.reorderTriggered ? (
                        <Badge variant="outline" className="mt-1 bg-amber-100 text-amber-800">
                            Triggered
                        </Badge>
                    ) : null}
                </div>
            ),
        },
        {
            accessorKey: 'recommendedQuantity',
            header: 'Recommended Qty',
            cell: ({ row }) => (
                <Input
                    type="number"
                    className="h-8 w-24"
                    value={adjustedQty[row.original.companyStockDetailId] ?? row.original.recommendedQuantity ?? ''}
                    onChange={(e) => {
                        const val = e.target.value === '' ? 0 : parseFloat(e.target.value);
                        setAdjustedQty((prev) => ({
                            ...prev,
                            [row.original.companyStockDetailId]: Number.isNaN(val) ? 0 : val,
                        }));
                    }}
                />
            ),
        },
        {
            accessorKey: 'agreedUnitCost',
            header: 'Agreed Cost',
            cell: ({ row }) => {
                const cost = row.original.agreedUnitCost;
                return cost != null ? <span className="font-mono tabular-nums">{Number(cost).toFixed(2)}</span> : '—';
            },
        },
        {
            accessorKey: 'orderMultiple',
            header: 'Qty Constraints',
            cell: ({ row }) => (
                <div className="text-xs">
                    <div>Std: {row.original.standardOrderQuantity ?? '—'}</div>
                    <div>Min: {row.original.minimumOrderQuantity ?? '—'} / Multiple: {row.original.orderMultiple ?? '—'}</div>
                    <div>Max: {row.original.maximumOrderQuantity ?? '—'}</div>
                </div>
            ),
        },
    ];

    return (
        <PageLoader isLoading={query.isLoading || stockQuery.isLoading}>
            <div className="space-y-3 p-3">
                <div className="rounded-md border bg-muted/20 p-3">
                    <div className="mb-2 flex items-center justify-between">
                        <Label className="text-sm font-semibold">1. Select Products</Label>
                        {selectedProductIds.length > 0 && (
                            <Badge variant="outline" className="bg-blue-100 text-blue-800">
                                {selectedProductIds.length} selected
                            </Badge>
                        )}
                    </div>
                    <div className="flex items-end gap-2">
                        <div className="min-w-[260px]">
                            <Label className="text-xs">Search Products</Label>
                            <Input
                                placeholder="Search by item code or description"
                                value={productSearch}
                                onChange={(e) => setProductSearch(e.target.value)}
                                className="mt-1"
                            />
                        </div>
                        <Button
                            onClick={handleGenerate}
                            disabled={!selectedProductIds.length}
                            className="flex items-center gap-2"
                        >
                            <Sparkles className="h-4 w-4" />
                            Generate Recommendations
                        </Button>
                    </div>
                    <div className="mt-3 max-h-48 space-y-1 overflow-auto rounded-md border bg-white p-2">
                        {stockRows.length === 0 && (
                            <div className="py-6 text-center text-sm text-muted-foreground">
                                No products found. Adjust the search or add stock items first.
                            </div>
                        )}
                        {stockRows.map((stock) => (
                            <div
                                key={stock.id}
                                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-muted"
                                onClick={() => toggleProduct(stock.id)}
                            >
                                <Checkbox checked={selectedProductIds.includes(stock.id)} />
                                <span className="truncate text-sm">
                                    {stock.description} {stock.itemCode ? `(${stock.itemCode})` : ''}
                                </span>
                                <span className="ml-auto shrink-0 font-mono text-xs text-muted-foreground">
                                    On hand: {stock.stockOnHand ?? '—'}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Label className="text-sm font-semibold">2. Review Recommendations</Label>
                        {preparedAt && (
                            <span className="text-xs text-muted-foreground">
                                Prepared {new Date(preparedAt).toLocaleString()}
                            </span>
                        )}
                    </div>
                    {recommendArgs && rows.length > 0 && (
                        <div className="flex items-center gap-2">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setRecommendArgs(null);
                                    setApprovedState({});
                                    setAdjustedQty({});
                                    setIsSaved(false);
                                    setClientDocumentId('');
                                }}
                                size="sm"
                                className="flex items-center gap-1"
                            >
                                <Trash2 className="h-3.5 w-3.5" /> Clear
                            </Button>
                            <Button
                                variant="outline"
                                disabled={saveMutation.isPending}
                                onClick={handleSave}
                                size="sm"
                                className="flex items-center gap-1"
                            >
                                <Save className="h-3.5 w-3.5" /> Save ({isSaved ? 'update' : 'draft'})
                            </Button>
                            <Button
                                disabled={!isSaved || approveMutation.isPending}
                                onClick={handleApprove}
                                size="sm"
                                className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700"
                            >
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </Button>
                            <Button
                                disabled={!isSaved || conversionMutation.isPending}
                                onClick={handleConversion}
                                size="sm"
                                className="flex items-center gap-1 bg-blue-600 hover:bg-blue-700"
                            >
                                <PackageOpen className="h-3.5 w-3.5" /> Conversion Payload
                            </Button>
                        </div>
                    )}
                </div>

                <DataTable
                    query={query}
                    data={rows}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />
            </div>
        </PageLoader>
    );
};

export default ReplenishmentScreen;