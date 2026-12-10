import { createContext, useContext, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Box, QrCode, Save, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import {
    StockInventoryDetails,
    useGetStockInventories,
    FilterProps,
    usePhysicalCountStock,
} from '@/api-queries/company/stock-inventories';
import { type PackageScan, resolvePackageScanLine, resolveStockBarcode } from '@/api-queries/company-stock-barcodes';
import BarcodeScanner from '@/modules/common/hoc/bar-code-scanner';
import { generateUniqueUUID } from '@/utils/helpers';

type CountEntry = {
    countedQuantity: string;
    remarks: string;
    lastPhysicalCountDate: string;
    // Backlog 3013: set only when the count was produced by package scans.
    packageScan?: PackageScan;
    scanDescription?: string;
    // Idempotency key for the count event. Reused when a failed save is retried and
    // cleared only after the backend accepts the count, so a lost response cannot
    // create a second stock-take event.
    clientEventId?: string;
};

type PhysicalCountContextValue = {
    counts: Record<string, CountEntry>;
    savedIds: Record<string, boolean>;
    isSavingId: string | null;
    scanTargetId: string | null;
    setCountValue: (id: string, key: 'countedQuantity' | 'remarks' | 'lastPhysicalCountDate', value: string) => void;
    handleSave: (row: StockInventoryDetails) => void;
    handleScan: (row: StockInventoryDetails) => void;
};

/**
 * WHY A CONTEXT?
 * Previously the `columns` array was created inside the component and depended on the `counts` state.
 * Every keystroke changed `counts`, which created brand-new cell functions, and React treats a new
 * function as a new component type. That unmounted and remounted the <Input>, so it lost focus after
 * each character.
 *
 * Now the columns are defined ONCE (outside the component) and the cells read the changing state
 * from this context. State updates only re-render the cells; they never remount them, so the input
 * keeps focus and you can type "123" in one go.
 */
const PhysicalCountContext = createContext<PhysicalCountContextValue | null>(null);

const usePhysicalCountContext = () => {
    const ctx = useContext(PhysicalCountContext);
    if (!ctx) throw new Error('usePhysicalCountContext must be used inside PhysicalCountContext.Provider');
    return ctx;
};

const CountedQuantityCell = ({ row }: { row: StockInventoryDetails }) => {
    const { counts, setCountValue, handleScan, scanTargetId } = usePhysicalCountContext();
    const id = row.id;
    return (
        <div className="space-y-1">
            <div className="flex items-center gap-1">
                <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={counts[id]?.countedQuantity ?? ''}
                    onChange={(e) => setCountValue(id, 'countedQuantity', e.target.value)}
                    className="!w-28"
                />
                <Button
                    type="button"
                    variant={scanTargetId === id ? 'default' : 'outline'}
                    size="icon"
                    className="h-8 w-8 shrink-0"
                    title="Scan a package barcode for this count"
                    onClick={() => handleScan(row)}
                >
                    <QrCode className="h-4 w-4" />
                </Button>
            </div>
            {counts[id]?.scanDescription && (
                <p className="text-muted-foreground max-w-[220px] text-[10px] leading-tight">
                    {counts[id]?.scanDescription}
                </p>
            )}
        </div>
    );
};

const RemarksCell = ({ id }: { id: string }) => {
    const { counts, setCountValue } = usePhysicalCountContext();
    return (
        <Input
            placeholder="Remarks (optional)"
            value={counts[id]?.remarks ?? ''}
            onChange={(e) => setCountValue(id, 'remarks', e.target.value)}
            className="!min-w-[160px]"
        />
    );
};

const PhysicalCountDateCell = ({ id }: { id: string }) => {
    const { counts, setCountValue } = usePhysicalCountContext();
    return (
        <Input
            type="date"
            value={counts[id]?.lastPhysicalCountDate ?? ''}
            onChange={(e) => setCountValue(id, 'lastPhysicalCountDate', e.target.value)}
            className="!w-40"
        />
    );
};

const ActionCell = ({ row }: { row: StockInventoryDetails }) => {
    const { savedIds, isSavingId, handleSave } = usePhysicalCountContext();
    return (
        <div className="flex items-center justify-center gap-2">
            {savedIds[row.id] ? (
                <span className="flex items-center gap-1 text-sm font-medium text-green-600">
                    <CheckCircle2 className="h-4 w-4" /> Saved
                </span>
            ) : (
                <Button
                    size="sm"
                    disabled={isSavingId === row.id}
                    onClick={() => handleSave(row)}
                    className="flex items-center gap-1.5"
                >
                    <Save className="h-4 w-4" />
                    {isSavingId === row.id ? 'Saving...' : 'Save Count'}
                </Button>
            )}
        </div>
    );
};

// Stable column definitions: created once, never re-created on state change.
// const columns: ColumnDef<StockInventoryDetails>[] = [
//     {
//         accessorKey: 'CompanyStockDetail.description',
//         header: 'Stock Details',
//         cell: ({ row }) => {
//             const name = row?.original?.CompanyStockDetail?.description || 'N/A';
//             const itemCode = row?.original?.CompanyStockDetail?.itemCode || 'N/A';
//             return (
//                 <div className="space-y-1">
//                     <div className="flex items-center gap-2">
//                         <Box className="!h-4 !w-4" />
//                         {name || 'N/A'}
//                     </div>
//                     <div className="flex items-center gap-2">
//                         <QrCode className="!h-4 !w-4" /> {itemCode || 'N/A'}
//                     </div>
//                 </div>
//             );
//         },
//     },
//     {
//         accessorKey: 'warehouse.warehouse',
//         header: 'Warehouse',
//         cell: ({ row }) => {
//             const wh = row?.original?.warehouse;
//             return <div>{wh?.warehouse || wh?.name || wh?.description || 'N/A'}</div>;
//         },
//     },
//     {
//         accessorKey: 'stockOnHand',
//         header: 'Stock On Hand',
//         cell: ({ row }) => <div className="font-medium">{row.original.stockOnHand}</div>,
//     },
//     {
//         accessorKey: 'availableStock',
//         header: 'Available',
//         cell: ({ row }) => <div>{row.original.availableStock}</div>,
//     },
//     {
//         id: 'countedQuantity',
//         header: () => <div className="min-w-[120px]">Counted Quantity</div>,
//         cell: ({ row }) => <CountedQuantityCell id={row.original.id} />,
//     },
//     {
//         id: 'remarks',
//         header: () => <div className="min-w-[160px]">Remarks</div>,
//         cell: ({ row }) => <RemarksCell id={row.original.id} />,
//     },
//     {
//         id: 'action',
//         header: () => <div className="text-center">Action</div>,
//         cell: ({ row }) => <ActionCell row={row.original} />,
//     },
// ];
const columns: ColumnDef<StockInventoryDetails>[] = [
    {
        accessorKey: 'CompanyStockDetail.description',
        header: 'Stock Details',
        cell: ({ row }) => {
            const name = row?.original?.CompanyStockDetail?.description || 'N/A';
            const itemCode = row?.original?.CompanyStockDetail?.itemCode || 'N/A';

            return (
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Box className="!h-4 !w-4" />
                        {name || 'N/A'}
                    </div>
                    <div className="flex items-center gap-2">
                        <QrCode className="!h-4 !w-4" />
                        {itemCode || 'N/A'}
                    </div>
                </div>
            );
        },
    },
    {
        accessorKey: 'warehouse.warehouse',
        header: 'Warehouse',
        cell: ({ row }) => {
            const wh = row?.original?.warehouse;

            return <div>{wh?.warehouse || wh?.name || wh?.description || 'N/A'}</div>;
        },
    },
    {
        accessorKey: 'stockOnHand',
        header: 'Stock On Hand',
        cell: ({ row }) => <div className="font-medium">{row.original.stockOnHand}</div>,
    },
    {
        accessorKey: 'availableStock',
        header: 'Available',
        cell: ({ row }) => <div>{row.original.availableStock}</div>,
    },

    // Expiry Date
    {
        accessorKey: 'expiryDate',
        header: 'Expiry Date',
        cell: ({ row }) => {
            const date = row.original.expiryDate;

            return <div>{date ? new Date(date).toLocaleDateString() : 'N/A'}</div>;
        },
    },

    // Last Restock Date
    {
        accessorKey: 'lastRestockDate',
        header: 'Last Restock',
        cell: ({ row }) => {
            const date = row.original.lastRestockDate;

            return <div>{date ? new Date(date).toLocaleDateString() : 'N/A'}</div>;
        },
    },

    // Last Sale Date
    {
        accessorKey: 'lastSaleDate',
        header: 'Last Sale',
        cell: ({ row }) => {
            const date = row.original.lastSaleDate;

            return <div>{date ? new Date(date).toLocaleDateString() : 'N/A'}</div>;
        },
    },

    // Last Physical Count Date
    {
        accessorKey: 'lastPhysicalCountDate',
        header: 'Last Physical Count',
        cell: ({ row }) => {
            const date = row.original.lastPhysicalCountDate;

            return <div>{date ? new Date(date).toLocaleDateString() : 'N/A'}</div>;
        },
    },

    // Created Date
    {
        accessorKey: 'createdAt',
        header: 'Created Date',
        cell: ({ row }) => {
            const date = row.original.createdAt;

            return <div>{date ? new Date(date).toLocaleDateString() : 'N/A'}</div>;
        },
    },

    // Updated Date
    {
        accessorKey: 'updatedAt',
        header: 'Updated Date',
        cell: ({ row }) => {
            const date = row.original.updatedAt;

            return <div>{date ? new Date(date).toLocaleDateString() : 'N/A'}</div>;
        },
    },

    {
        id: 'physicalCountDate',
        header: () => <div className="min-w-[160px]">Physical Count Date</div>,
        cell: ({ row }) => <PhysicalCountDateCell id={row.original.id} />,
    },
    {
        id: 'countedQuantity',
        header: () => <div className="min-w-[120px]">Counted Quantity</div>,
        cell: ({ row }) => <CountedQuantityCell row={row.original} />,
    },
    {
        id: 'remarks',
        header: () => <div className="min-w-[160px]">Remarks</div>,
        cell: ({ row }) => <RemarksCell id={row.original.id} />,
    },
    {
        id: 'action',
        header: () => <div className="text-center">Action</div>,
        cell: ({ row }) => <ActionCell row={row.original} />,
    },
];

const PhysicalStockCount = () => {
    const [counts, setCounts] = useState<Record<string, CountEntry>>({});
    const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
    const [isSavingId, setIsSavingId] = useState<string | null>(null);
    const [scanTarget, setScanTarget] = useState<StockInventoryDetails | null>(null);
    const [isResolvingScan, setIsResolvingScan] = useState(false);

    const initialFilters = {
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
    } = useTableFilters<FilterProps>(initialFilters);

    const query = useGetStockInventories({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: stockInventories, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const physicalCount = usePhysicalCountStock();

    const setCountValue = (id: string, key: 'countedQuantity' | 'remarks' | 'lastPhysicalCountDate', value: string) => {
        setCounts((prev) => ({
            ...prev,
            [id]: {
                ...(prev[id] || { countedQuantity: '', remarks: '', lastPhysicalCountDate: '' }),
                [key]: value,
                // A manual edit replaces the scan-derived total, so the old scan
                // breakdown must not be posted with the new count.
                ...(key === 'countedQuantity' ? { packageScan: undefined, scanDescription: undefined } : {}),
            },
        }));
        setSavedIds((prev) => {
            if (!prev[id]) return prev;
            const next = { ...prev };
            delete next[id];
            return next;
        });
    };

    const handleScan = (row: StockInventoryDetails) => {
        setScanTarget((current) => (current?.id === row.id ? null : row));
    };

    // Resolve a package barcode against this row's warehouse and convert it to the
    // base inventory record. Repeated scans of the same barcode accumulate packages.
    const handleResolveScan = async (barcode: string) => {
        const row = scanTarget;
        if (!row || isResolvingScan) return;
        const code = String(barcode || '').trim();
        if (!code) return;

        setIsResolvingScan(true);
        try {
            const resolved = await resolveStockBarcode({
                barcode: code,
                scannedPackageQuantity: 1,
                ...(row.warehouseId ? { warehouseId: row.warehouseId } : {}),
            });
            const data = resolved?.data;
            if (!resolved?.success || !data?.companyStockDetailId) {
                toast.error(resolved?.message || 'The scanned barcode could not be resolved.');
                return;
            }

            const selectedId = data.selectedCompanyStockDetailId || data.companyStockDetailId;
            const baseId = data.baseCompanyStockDetailId;
            if (selectedId !== row.companyStockDetailId && baseId !== row.companyStockDetailId) {
                toast.error('The scanned barcode belongs to a different stock item. Scan the barcode for this row.');
                return;
            }

            const line = resolvePackageScanLine(data, code, row.CompanyStockDetail, 1);
            if (!line) {
                // Do not silently count one unit when the conversion is missing.
                toast.error(
                    resolved.message ||
                        'The barcode conversion is incomplete. Correct the packaging barcode factor or product mapping.',
                );
                return;
            }

            // A count row is normally the base inventory record, so the converted total
            // (base units) is what is counted. If the row itself is the selected pack
            // SKU, count in that SKU's units instead of inflating it by the pack size.
            const rowIsSelectedSku =
                selectedId === row.companyStockDetailId && !!baseId && baseId !== row.companyStockDetailId;
            const perScanBase = line.baseStockQuantity / line.packageScan.scannedPackageQuantity;
            const perScanCounted = rowIsSelectedSku
                ? line.documentQuantity / line.packageScan.scannedPackageQuantity
                : perScanBase;
            const existing = counts[row.id] || {
                countedQuantity: '',
                remarks: '',
                lastPhysicalCountDate: '',
            };
            const sameBarcode = existing.packageScan?.barcode === line.packageScan.barcode;
            const scannedPackageQuantity = sameBarcode
                ? (existing.packageScan?.scannedPackageQuantity || 0) + line.packageScan.scannedPackageQuantity
                : line.packageScan.scannedPackageQuantity;
            const countedQuantity = perScanCounted * scannedPackageQuantity;
            const packageScan = { ...line.packageScan, scannedPackageQuantity };
            const description = rowIsSelectedSku
                ? `${scannedPackageQuantity} ${line.packageType} = ${countedQuantity} pack units.`
                : `${scannedPackageQuantity} ${line.packageType} × ${perScanCounted} units = ${countedQuantity} base units.`;

            setCounts((prev) => ({
                ...prev,
                [row.id]: {
                    ...(prev[row.id] || existing),
                    countedQuantity: String(countedQuantity),
                    packageScan,
                    scanDescription: description,
                },
            }));

            setSavedIds((prev) => {
                if (!prev[row.id]) return prev;
                const next = { ...prev };
                delete next[row.id];
                return next;
            });
            // Keep the row in scan mode so several packages can be scanned in a row;
            // the operator toggles it off with the scan button.
            toast.success(description);
        } catch (error: unknown) {
            const message =
                (error as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                'The scanned barcode could not be resolved.';
            toast.error(message);
        } finally {
            setIsResolvingScan(false);
        }
    };

    const handleSave = (row: StockInventoryDetails) => {
        const entry = counts[row.id] || { countedQuantity: '', remarks: '', lastPhysicalCountDate: '' };
        const countedQuantity = Number(entry.countedQuantity);

        if (entry.countedQuantity === '' || Number.isNaN(countedQuantity) || countedQuantity < 0) {
            toast.error('Please enter a valid counted quantity');
            return;
        }

        if (!entry.lastPhysicalCountDate) {
            toast.error('Please select a physical count date');
            return;
        }
        // if (!row.warehouseId) {
        //     toast.error('Warehouse is not available for this stock item');
        //     return;
        // }

        setIsSavingId(row.id);
        // Reuse the event id across retries; only a successful post starts a new event.
        const clientEventId = entry.clientEventId || generateUniqueUUID();
        if (!entry.clientEventId) {
            setCounts((prev) => (prev[row.id] ? { ...prev, [row.id]: { ...prev[row.id], clientEventId } } : prev));
        }
        physicalCount.mutate(
            {
                companyStockInventoryId: row.id,
                lastPhysicalCount: countedQuantity,
                clientEventId,
                lastPhysicalCountDate: entry.lastPhysicalCountDate,
                ...(row.warehouseId ? { warehouseId: row.warehouseId } : {}),
                remarks: entry.remarks,
                ...(entry.packageScan ? { packageScan: entry.packageScan } : {}),
            },
            {
                onSuccess: (data) => {
                    setIsSavingId(null);
                    if (data.success) {
                        setSavedIds((prev) => ({ ...prev, [row.id]: true }));
                        setCounts((prev) =>
                            prev[row.id]
                                ? {
                                      ...prev,
                                      [row.id]: { ...prev[row.id], remarks: '', clientEventId: undefined },
                                  }
                                : prev,
                        );
                        setScanTarget((current) => (current?.id === row.id ? null : current));
                        toast.success('Stock count submitted successfully');
                    } else {
                        toast.error(data.message || 'Stock count submission failed');
                    }
                },
                onError: (error: any) => {
                    setIsSavingId(null);
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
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

    const handleRowClick = () => {};

    return (
        <PhysicalCountContext.Provider
            value={{
                counts,
                savedIds,
                isSavingId,
                scanTargetId: scanTarget?.id || null,
                setCountValue,
                handleSave,
                handleScan,
            }}
        >
            <BarcodeScanner active={!!scanTarget && !isResolvingScan} onScan={handleResolveScan} />
            <PageLoader isLoading={isLoading}>
                <div className="space-y-4">
                    <div className="px-4 pt-4">
                        <h1 className="text-2xl font-semibold">Physical Stock Count</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Enter the counted quantity for each stock item and submit the physical count.
                        </p>
                        {scanTarget && (
                            <p className="mt-2 text-sm font-medium text-amber-700">
                                Scan a package barcode for{' '}
                                {scanTarget.CompanyStockDetail?.description || 'the selected row'} now. The converted
                                base quantity and scan metadata will be attached to that count.
                            </p>
                        )}
                    </div>

                    <div className="px-4 pb-4">
                        <DataTable
                            query={query}
                            data={stockInventories?.data?.rows || []}
                            columns={columns}
                            pagination={pagination}
                            setPagination={setPagination}
                            totalRowCount={totalRowCount}
                            onRowClick={handleRowClick}
                            getRowId={(row) => row.id}
                        >
                            <div className="mb-3 flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
                                <div className="flex w-full items-center gap-2">
                                    <Input
                                        placeholder="Search by stock description or item code..."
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

                                <div className="text-muted-foreground flex items-center gap-4 text-sm">
                                    <div className="flex items-center gap-1">
                                        <Label className="text-xs">Total Items:</Label>
                                        <span className="font-medium">{totalRowCount}</span>
                                    </div>
                                </div>
                            </div>
                        </DataTable>
                    </div>
                </div>
            </PageLoader>
        </PhysicalCountContext.Provider>
    );
};

export default PhysicalStockCount;
