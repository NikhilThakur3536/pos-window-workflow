'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SelectPopover from '@/components/select-popover';
import { toast } from 'sonner';
import { Plus, Trash2, Loader2, SearchCheck } from 'lucide-react';
import {
    useOpenInvoiceCheck,
    useValidateInvoiceSource,
    useGetInvoiceSourceOptions,
    type InvoiceCheckDirection,
    type InvoiceCheckingSession,
    type InvoiceSourceOption,
    type OpenInvoiceCheckInput,
} from '@/api-queries/invoice-checking';
import { useDebtorList } from '@/api-queries/debtor';
import { useCreditorList } from '@/api-queries/creditor';
import { useGetWarehouses } from '@/api-queries/warehouse';
import { useGetCheckingTemplate } from '@/api-queries/company-debtor-orders';
import { ProductSelection } from '@/modules/common/hoc/product-selection';
import BarcodeScanner from '@/modules/common/hoc/bar-code-scanner';
import type { StockDetails } from '@/api-queries/company/stock-details';
import { useNetworkStore } from '@/stores/network.store';
import { useAuthUser } from '@/stores/auth-user.store';
import SourceDocumentSelect, { hasSourceDocumentList } from './source-document-select';

interface OpenItem {
    companyStockDetailId: string;
    itemCode?: string;
    description?: string;
    expectedQuantity: number;
    expectedUnitPrice?: number;
    batchNumber?: string;
    expiryDate?: string;
}

// Structural shape shared by checking-template and validate-source responses.
interface TemplateSourceData {
    sourceDocumentType?: string | null;
    sourceDocumentId?: string | null;
    sourceDocumentNumber?: string | null;
    direction?: string | null;
    clientDocumentId?: string | null;
    warehouseId?: string | null;
    companyDebtorId?: string | null;
    items?: Array<{
        companyStockDetailId?: string;
        description?: string;
        expectedQuantity?: number;
        expectedUnitPrice?: number;
        batchNumber?: string | null;
        expiryDate?: string | null;
    }> | null;
}

interface OpenInvoiceCheckDialogProps {
    open: boolean;
    onClose: () => void;
    // Raised when the backend reports an already-open check for the document. The
    // parent opens that session read/write instead of creating a duplicate.
    onExistingSession?: (session: InvoiceCheckingSession) => void;
}

const OpenInvoiceCheckDialog = ({ open, onClose, onExistingSession }: OpenInvoiceCheckDialogProps) => {
    const isOnline = useNetworkStore((state) => state?.online);
    const user = useAuthUser((state) => state.user);

    // The backend catalogue is the single source of truth for which document types
    // this login may check, the directions each one supports and whether the store,
    // supplier or warehouse selector applies.
    const sourceOptionsQuery = useGetInvoiceSourceOptions(open);
    const sourceOptions = sourceOptionsQuery.data?.data;
    const sourceOptionRows = sourceOptions?.rows || [];
    const showStoreSelector = !!sourceOptions?.showStoreSelector;
    const showSupplierSelector = !!sourceOptions?.showSupplierSelector;
    const showWarehouseSelector = !!sourceOptions?.showWarehouseSelector;

    // Only fetch the selector lists the catalogue actually asks for.
    const { data: debtorRes } = useDebtorList({ limit: 1000, offset: 0 }, { enabled: open && showStoreSelector });
    const { data: creditorRes } = useCreditorList(
        { limit: 1000, offset: 0 },
        { enabled: open && showSupplierSelector },
    );
    const { data: warehouseRes } = useGetWarehouses({ limit: 100 }, { enabled: open && showWarehouseSelector });

    const debtors = debtorRes?.data?.rows || [];
    const creditors = creditorRes?.data?.rows || [];
    //@ts-ignore
    const warehouses = warehouseRes?.data?.rows || [];

    const openMutation = useOpenInvoiceCheck();
    const validateMutation = useValidateInvoiceSource();
    const checkingTemplateMutation = useGetCheckingTemplate();

    const [sourceDocumentType, setSourceDocumentType] = useState<string>('');
    const [sourceDocumentId, setSourceDocumentId] = useState('');
    const [sourceDocumentNumber, setSourceDocumentNumber] = useState('');
    const [direction, setDirection] = useState<InvoiceCheckDirection>('INCOMING');
    const [companyDebtorId, setCompanyDebtorId] = useState('');
    const [companyCreditorId, setCompanyCreditorId] = useState('');
    const [warehouseId, setWarehouseId] = useState('');
    const [notes, setNotes] = useState('');
    // Supplied by the checking template; must be reused so a retry targets the same
    // client document rather than creating another one.
    const [clientDocumentId, setClientDocumentId] = useState('');
    const [items, setItems] = useState<OpenItem[]>([]);
    const [isProductSelectionOpen, setIsProductSelectionOpen] = useState(false);
    const [scannedBarcode, setScannedBarcode] = useState('');
    const [isPending, setIsPending] = useState(false);

    const selectedSourceOption: InvoiceSourceOption | undefined = sourceOptionRows.find(
        (option) => option.code === sourceDocumentType,
    );
    // Directions come from the selected option; never offer one the backend did not list.
    const directionOptions: InvoiceCheckDirection[] = selectedSourceOption?.directions?.length
        ? selectedSourceOption.directions
        : ['INCOMING'];

    // A retail/store login is scoped by the backend, and the store it returned (or the
    // logged-in store) is used as-is because no store selector is shown. Other scopes
    // only send a store when the user picked one or the source document supplied it.
    const scopeCompanyDebtorId =
        sourceOptions?.companyDebtorId || (sourceOptions?.scope === 'STORE' ? user?.companyDebtorId : '') || '';
    // A hidden selector never contributes its (possibly stale) value: the backend
    // scope value is used instead. A shown selector uses whatever the user picked.
    const effectiveCompanyDebtorId = (showStoreSelector ? companyDebtorId : '') || scopeCompanyDebtorId;
    const effectiveWarehouseId = (showWarehouseSelector ? warehouseId : '') || sourceOptions?.warehouseId || '';

    // Seed the picker from the catalogue once it arrives (and after a reset), so the
    // dialog always starts on a type this login is actually allowed to check.
    useEffect(() => {
        if (!open || !sourceOptions) return;
        const rows = sourceOptions.rows || [];
        if (!rows.length) return;
        if (!rows.some((option) => option.code === sourceDocumentType)) {
            const first = rows[0];
            setSourceDocumentType(first.code);
            setDirection(first.directions?.[0] || 'INCOMING');
            // The previous selection belonged to a type that is no longer offered.
            setSourceDocumentId('');
            setSourceDocumentNumber('');
            setClientDocumentId('');
            setItems([]);
        }
    }, [open, sourceOptions, sourceDocumentType]);

    // Keep the direction valid when the selected type changes.
    useEffect(() => {
        if (!directionOptions.includes(direction)) {
            setDirection(directionOptions[0]);
        }
    }, [sourceDocumentType, sourceOptions]);

    const totalQuantity = useMemo(() => items.reduce((sum, it) => sum + (it.expectedQuantity || 0), 0), [items]);

    const handleSelectProduct = (product: StockDetails, scannedBaseQuantity = 1) => {
        setIsProductSelectionOpen(false);
        const quantity = Math.max(1, Number(scannedBaseQuantity) || 1);
        const existingIndex = items.findIndex((it) => it.companyStockDetailId === product.id);
        if (existingIndex !== -1) {
            if (!scannedBarcode) {
                toast.error('This item is already on the check.');
                return;
            }
            setItems((current) =>
                current.map((item, index) =>
                    index === existingIndex
                        ? { ...item, expectedQuantity: (item.expectedQuantity || 0) + quantity }
                        : item,
                ),
            );
            setScannedBarcode('');
            return;
        }
        setItems((prev) => [
            ...prev,
            {
                companyStockDetailId: product.id,
                itemCode: product.itemCode,
                description: product.description,
                expectedQuantity: quantity,
                expectedUnitPrice: 0,
            },
        ]);
        setScannedBarcode('');
    };

    const updateItem = (index: number, patch: Partial<OpenItem>) => {
        setItems((prev) => prev.map((it, idx) => (idx === index ? { ...it, ...patch } : it)));
    };

    const removeItem = (index: number) => {
        setItems((prev) => prev.filter((_, idx) => idx !== index));
    };

    const resetState = () => {
        // '' lets the catalogue seed the first allowed type again.
        setSourceDocumentType('');
        setSourceDocumentId('');
        setSourceDocumentNumber('');
        setDirection('INCOMING');
        setCompanyDebtorId('');
        setCompanyCreditorId('');
        setWarehouseId('');
        setNotes('');
        setClientDocumentId('');
        setItems([]);
    };

    // Switching type invalidates every previously loaded document detail: the source
    // document, its expected lines, the template's client document id and the notes.
    const handleSourceTypeChange = (code: string) => {
        const option = sourceOptionRows.find((row) => row.code === code);
        setSourceDocumentType(code);
        setDirection(option?.directions?.[0] || 'INCOMING');
        setSourceDocumentId('');
        setSourceDocumentNumber('');
        setClientDocumentId('');
        setNotes('');
        setItems([]);
    };

    const applyTemplateItems = (data?: TemplateSourceData | null) => {
        if (!data) return;
        // Reuse every detail the backend returned for the document instead of
        // re-deriving it locally.
        if (data.sourceDocumentType) setSourceDocumentType(data.sourceDocumentType);
        if (data.sourceDocumentId) setSourceDocumentId(data.sourceDocumentId);
        if (data.sourceDocumentNumber) setSourceDocumentNumber(data.sourceDocumentNumber);
        if (data.direction) setDirection(data.direction as InvoiceCheckDirection);
        if (data.clientDocumentId) setClientDocumentId(data.clientDocumentId);
        if (data.warehouseId) setWarehouseId(data.warehouseId);
        if (data.companyDebtorId) setCompanyDebtorId(data.companyDebtorId);
        if (!Array.isArray(data.items) || !data.items.length) {
            toast.success('Source document validated');
            return;
        }
        setItems(
            data.items
                .filter((it) => !!it.companyStockDetailId)
                .map((it) => ({
                    companyStockDetailId: it.companyStockDetailId as string,
                    description: it.description || '',
                    // Never invent an expected quantity: use exactly what the template returned.
                    expectedQuantity: Number(it.expectedQuantity) || 0,
                    expectedUnitPrice: Number(it.expectedUnitPrice) || 0,
                    ...(it.batchNumber ? { batchNumber: it.batchNumber } : {}),
                    ...(it.expiryDate ? { expiryDate: it.expiryDate } : {}),
                })),
        );
        toast.success('Source document items loaded');
    };

    // Store orders read their expected lines from companyDebtorOrder/checking-template;
    // every other type uses invoiceChecking/validate-source.
    const handleLoadSourceLines = (documentId: string, directionOverride?: InvoiceCheckDirection) => {
        // A direction change is applied to state asynchronously, so the caller passes the
        // newly chosen value to avoid reloading the template with the previous direction.
        const loadDirection = directionOverride || direction;
        if (sourceDocumentType === 'SALE_ORDER') {
            checkingTemplateMutation.mutate(
                {
                    saleOrderId: documentId,
                    ...(effectiveCompanyDebtorId ? { companyDebtorId: effectiveCompanyDebtorId } : {}),
                    direction: loadDirection === 'INCOMING' ? 'INCOMING' : 'OUTGOING',
                },
                {
                    onSuccess: (res) => {
                        if (!res?.success || !res.data) {
                            toast.error(res?.message || 'Could not load the sales order');
                            return;
                        }
                        // Never open a second session: the backend says one already exists.
                        const existingId = res.data.existingInvoiceCheck?.id;
                        if (existingId) {
                            resetState();
                            onClose();
                            onExistingSession?.({
                                id: existingId,
                                status: res.data.existingInvoiceCheck?.status as InvoiceCheckingSession['status'],
                            } as InvoiceCheckingSession);
                            return;
                        }
                        applyTemplateItems(res.data);
                    },
                    onError: (error: any) => {
                        toast.error(error?.response?.data?.message || 'Could not load the sales order');
                    },
                },
            );
            return;
        }
        validateMutation.mutate(
            { sourceDocumentType, sourceDocumentId: documentId },
            {
                onSuccess: (res) => {
                    if (res?.success) {
                        const data = res.data;
                        if (data?.notes) setNotes(data.notes);
                        applyTemplateItems(data);
                    } else {
                        toast.error(res?.message || 'Validation failed');
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Validation failed');
                },
            },
        );
    };

    const handleSuccess = (data: { success: boolean; message?: string }) => {
        if (data?.success) {
            toast.success(`Invoice check opened (${selectedSourceOption?.name || sourceDocumentType})`);
            resetState();
            onClose();
        } else {
            toast.error(data?.message || 'Failed to open invoice check');
        }
    };

    const handleSubmit = () => {
        if (!sourceDocumentType) return toast.error('Select a source document type');
        if (hasSourceDocumentList(sourceDocumentType) && !sourceDocumentId)
            return toast.error(
                sourceDocumentType === 'SALE_ORDER' ? 'Select the store order to check' : 'Select the source document',
            );
        if (!directionOptions.includes(direction))
            return toast.error('Select a direction supported by the source document type');
        if (!items.length) return toast.error('Add at least one product');
        if (items.some((it) => !it.expectedQuantity || it.expectedQuantity < 1))
            return toast.error('Expected quantity must be at least 1');

        const payload: OpenInvoiceCheckInput = {
            // Reuse the template's client document id when there is one so a retry
            // continues the same document instead of creating a duplicate.
            clientDocumentId:
                clientDocumentId ||
                (typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `IC-${Date.now()}`),
            // Submit the catalogue code verbatim (SALE_ORDER, not SALES_ORDER).
            sourceDocumentType,
            ...(sourceDocumentId ? { sourceDocumentId } : {}),
            ...(sourceDocumentNumber ? { sourceDocumentNumber } : {}),
            direction,
            ...(effectiveCompanyDebtorId ? { companyDebtorId: effectiveCompanyDebtorId } : {}),
            ...(showSupplierSelector && companyCreditorId ? { companyCreditorId } : {}),
            ...(effectiveWarehouseId ? { warehouseId: effectiveWarehouseId } : {}),
            ...(notes ? { notes } : {}),
            items: items.map((it) => ({
                companyStockDetailId: it.companyStockDetailId,
                expectedQuantity: it.expectedQuantity,
                ...(it.expectedUnitPrice ? { expectedUnitPrice: it.expectedUnitPrice } : {}),
                ...(it.batchNumber ? { batchNumber: it.batchNumber } : {}),
                ...(it.expiryDate ? { expiryDate: it.expiryDate } : {}),
            })),
        };

        setIsPending(true);
        openMutation
            .mutateAsync(payload)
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

    const handleOpenChange = (next: boolean) => {
        if (!next && !isPending) {
            resetState();
            onClose();
        }
    };

    return (
        <>
            <Dialog open={open} onOpenChange={handleOpenChange}>
                <DialogContent className="sm:max-w-5xl">
                    <DialogHeader>
                        <DialogTitle>Open Invoice Check</DialogTitle>
                        <DialogDescription>
                            Start a new invoice-checking session from a source document. The received goods are counted
                            (checked), discrepancies are resolved and the session is approved by a manager before the
                            goods are accepted.
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <div>
                                <Label className="text-sm font-medium">Source Document Type</Label>
                                <Select
                                    value={sourceDocumentType}
                                    onValueChange={handleSourceTypeChange}
                                    disabled={isPending || !sourceOptionRows.length}
                                >
                                    <SelectTrigger className="mt-1">
                                        <SelectValue
                                            placeholder={
                                                sourceOptionsQuery.isLoading ? 'Loading types…' : 'Select type'
                                            }
                                        />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {sourceOptionRows.map((option) => (
                                            <SelectItem key={option.code} value={option.code}>
                                                {option.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {sourceOptionsQuery.isError && (
                                    <div className="text-destructive mt-1 flex items-center gap-2 text-xs">
                                        Could not load document types.
                                        <Button
                                            type="button"
                                            variant="link"
                                            size="sm"
                                            className="h-auto p-0"
                                            onClick={() => sourceOptionsQuery.refetch()}
                                        >
                                            Retry
                                        </Button>
                                    </div>
                                )}
                                {!sourceOptionsQuery.isLoading &&
                                    !sourceOptionsQuery.isError &&
                                    sourceOptionsQuery.data?.success === false && (
                                        <div className="text-destructive mt-1 text-xs">
                                            {sourceOptionsQuery.data?.message || 'Could not load document types.'}
                                        </div>
                                    )}
                                {!sourceOptionsQuery.isLoading &&
                                    !sourceOptionsQuery.isError &&
                                    !sourceOptionRows.length &&
                                    sourceOptionsQuery.data?.success !== false && (
                                        <div className="text-muted-foreground mt-1 text-xs">
                                            No document types are available for this login.
                                        </div>
                                    )}
                            </div>
                            <div>
                                <SourceDocumentSelect
                                    sourceDocumentType={sourceDocumentType}
                                    companyDebtorId={effectiveCompanyDebtorId || undefined}
                                    companyCreditorId={companyCreditorId || undefined}
                                    disabled={isPending}
                                    value={sourceDocumentId}
                                    onSelect={(option) => {
                                        setSourceDocumentId(option?.id || '');
                                        setSourceDocumentNumber(option?.number || '');
                                        setClientDocumentId('');
                                        setItems([]);
                                        setNotes('');
                                        // the picked document is known good, so pull its lines right away
                                        if (option?.id) handleLoadSourceLines(option.id);
                                    }}
                                />
                                {!hasSourceDocumentList(sourceDocumentType) && (
                                    <div className="mt-1">
                                        <Input
                                            placeholder="e.g. DN-000123"
                                            value={sourceDocumentId}
                                            onChange={(e) => {
                                                setSourceDocumentId(e.target.value);
                                                setItems([]);
                                            }}
                                        />
                                    </div>
                                )}
                            </div>
                            <div>
                                <Label className="text-sm font-medium">Direction</Label>
                                <Select
                                    value={direction}
                                    onValueChange={(value) => {
                                        setDirection(value as InvoiceCheckDirection);
                                        // Direction is part of the template context, so the
                                        // previous document detail and its lines no longer apply.
                                        setClientDocumentId('');
                                        setItems([]);
                                        if (sourceDocumentId)
                                            handleLoadSourceLines(sourceDocumentId, value as InvoiceCheckDirection);
                                    }}
                                    disabled={isPending || directionOptions.length <= 1}
                                >
                                    <SelectTrigger className="mt-1">
                                        <SelectValue placeholder="Select direction" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {directionOptions.map((option) => (
                                            <SelectItem key={option} value={option}>
                                                {option === 'INCOMING' ? 'Incoming' : 'Outgoing'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="flex items-center justify-between">
                            <div className="flex flex-wrap items-end gap-3">
                                {showStoreSelector && (
                                    <div>
                                        <Label className="text-sm font-medium">Store (Debtor)</Label>
                                        <div className="mt-1 w-56">
                                            <SelectPopover
                                                title="Store"
                                                onlyTitle="Select store"
                                                selectedValue={companyDebtorId || ''}
                                                options={debtors.map((d) => ({
                                                    label: String(
                                                        `${d.name || d.tradingAs || d.id || ''}${d.accountNumber ? ` (${d.accountNumber})` : ''}`,
                                                    ),
                                                    value: d.id,
                                                }))}
                                                onSelect={(value) => setCompanyDebtorId(String(value || ''))}
                                            />
                                        </div>
                                    </div>
                                )}
                                {showSupplierSelector && (
                                    <div>
                                        <Label className="text-sm font-medium">Supplier (Creditor)</Label>
                                        <div className="mt-1 w-56">
                                            <SelectPopover
                                                title="Supplier"
                                                onlyTitle="Select supplier"
                                                selectedValue={companyCreditorId || ''}
                                                options={creditors.map((c) => ({
                                                    label: String(c.name || c.tradingAs || c.id || ''),
                                                    value: c.id,
                                                }))}
                                                onSelect={(value) => setCompanyCreditorId(String(value || ''))}
                                            />
                                        </div>
                                    </div>
                                )}
                                {showWarehouseSelector && (
                                    <div>
                                        <Label className="text-sm font-medium">Warehouse</Label>
                                        <div className="mt-1 w-52">
                                            <SelectPopover
                                                title="Warehouse"
                                                onlyTitle="Select warehouse"
                                                selectedValue={warehouseId || ''}
                                                options={warehouses.map((w: any) => ({
                                                    label: String(
                                                        (
                                                            w.warehouse ||
                                                            w.description ||
                                                            w.name ||
                                                            w.code ||
                                                            w.id ||
                                                            ''
                                                        ).trim(),
                                                    ),
                                                    value: w.id,
                                                }))}
                                                onSelect={(value) => setWarehouseId(String(value || ''))}
                                            />
                                        </div>
                                    </div>
                                )}
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleLoadSourceLines(sourceDocumentId)}
                                    disabled={
                                        !sourceDocumentId ||
                                        validateMutation.isPending ||
                                        checkingTemplateMutation.isPending
                                    }
                                >
                                    {validateMutation.isPending || checkingTemplateMutation.isPending ? (
                                        <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                                    ) : (
                                        <SearchCheck className="mr-1 h-4 w-4" />
                                    )}
                                    Validate Source
                                </Button>
                            </div>
                        </div>

                        <div>
                            <Label className="text-sm font-medium">Notes</Label>
                            <Input
                                className="mt-1"
                                placeholder="Optional notes"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                            />
                        </div>

                        <div className="flex items-center justify-between">
                            <Button variant="outline" size="sm" onClick={() => setIsProductSelectionOpen(true)}>
                                <Plus className="mr-1 h-4 w-4" /> Add Product
                            </Button>
                            <span className="text-muted-foreground text-sm">
                                {items.length} line(s) · {totalQuantity} expected unit(s)
                            </span>
                        </div>

                        {items.length ? (
                            <div className="max-h-[38vh] overflow-y-auto rounded-md border">
                                <table className="w-full text-sm">
                                    <thead className="text-muted-foreground border-b text-xs">
                                        <tr className="text-left">
                                            <th className="p-2">Code</th>
                                            <th className="p-2">Description</th>
                                            <th className="p-2 text-right">Exp. Qty</th>
                                            <th className="p-2 text-right">Exp. Price</th>
                                            <th className="p-2">Batch No.</th>
                                            <th className="p-2">Expiry</th>
                                            <th className="p-2 text-center">Remove</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {items.map((it, index) => (
                                            <tr key={it.companyStockDetailId} className="border-b align-top">
                                                <td className="p-2 font-mono text-xs">{it.itemCode}</td>
                                                <td className="max-w-[200px] truncate p-2">{it.description}</td>
                                                <td className="p-2">
                                                    <Input
                                                        type="number"
                                                        min={1}
                                                        className="h-8 w-20 text-right"
                                                        value={it.expectedQuantity || ''}
                                                        onChange={(e) =>
                                                            updateItem(index, {
                                                                expectedQuantity: Number(e.target.value) || 0,
                                                            })
                                                        }
                                                    />
                                                </td>
                                                <td className="p-2">
                                                    <Input
                                                        type="number"
                                                        min={0}
                                                        step="0.01"
                                                        className="h-8 w-24 text-right"
                                                        value={it.expectedUnitPrice ?? ''}
                                                        onChange={(e) =>
                                                            updateItem(index, {
                                                                expectedUnitPrice: Number(e.target.value) || 0,
                                                            })
                                                        }
                                                    />
                                                </td>
                                                <td className="p-2">
                                                    <Input
                                                        className="h-8 w-28"
                                                        value={it.batchNumber || ''}
                                                        onChange={(e) =>
                                                            updateItem(index, { batchNumber: e.target.value })
                                                        }
                                                    />
                                                </td>
                                                <td className="p-2">
                                                    <Input
                                                        type="date"
                                                        className="h-8 w-36"
                                                        value={it.expiryDate || ''}
                                                        onChange={(e) =>
                                                            updateItem(index, { expiryDate: e.target.value })
                                                        }
                                                    />
                                                </td>
                                                <td className="p-2 text-center">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50"
                                                        onClick={() => removeItem(index)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : null}
                    </div>

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                resetState();
                                onClose();
                            }}
                            disabled={isPending}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={handleSubmit}
                            disabled={isPending || openMutation.isPending}
                        >
                            {isPending || openMutation.isPending ? (
                                <>
                                    <Loader2 className="mr-1 h-4 w-4 animate-spin" /> Opening…
                                </>
                            ) : (
                                'Open Check'
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {isProductSelectionOpen && (
                <ProductSelection
                    isOpen={isProductSelectionOpen}
                    onClose={() => {
                        setIsProductSelectionOpen(false);
                        setScannedBarcode('');
                    }}
                    onSelectProduct={(product, _price, scannedBaseQuantity) =>
                        handleSelectProduct(product, scannedBaseQuantity)
                    }
                    warehouseId={effectiveWarehouseId || undefined}
                    isOnline={isOnline}
                    scannedBarcode={scannedBarcode}
                    setScannedBarcode={setScannedBarcode}
                    isGRV
                />
            )}
            <BarcodeScanner
                onScan={(barcode) => {
                    setScannedBarcode(String(barcode).trim());
                    setIsProductSelectionOpen(true);
                }}
                active={open}
            />
        </>
    );
};

export default OpenInvoiceCheckDialog;
