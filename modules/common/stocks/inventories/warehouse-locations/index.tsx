'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { toast } from 'sonner';
import { ChevronDown, ChevronRight, FolderOpen, PackagePlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useAuthUser } from '@/stores/auth-user.store';
import { useGetWarehouses, WarehouseDetails } from '@/api-queries/warehouse';
import { useDebtorList } from '@/api-queries/debtor';
import {
    LocationType,
    WarehouseLocation,
    useSaveWarehouseLocation,
    useGetWarehouseLocationTree,
    useDeleteWarehouseLocation,
    useAssignInventoryToLocation,
} from '@/api-queries/company/warehouse-location';
import { StockInventoryDetails, useGetStockInventories } from '@/api-queries/company/stock-inventories';
import ConfirmDialog from '@/components/confirm-dialog';
import SelectPopover from '@/components/select-popover';
import { generateUniqueUUID } from '@/utils/helpers';

const CHILD_TYPES: Record<LocationType | 'root', LocationType[]> = {
    root: ['ZONE', 'AISLE'],
    ZONE: ['AISLE'],
    AISLE: ['RACK'],
    RACK: ['LEVEL'],
    LEVEL: ['BIN'],
    BIN: [],
};

const LOCATION_TYPE_LABEL: Record<LocationType, string> = {
    ZONE: 'Zone',
    AISLE: 'Aisle',
    RACK: 'Rack',
    LEVEL: 'Level',
    BIN: 'Bin',
};

const TYPE_COLORS: Record<LocationType, string> = {
    ZONE: 'bg-purple-100 text-purple-700',
    AISLE: 'bg-blue-100 text-blue-700',
    RACK: 'bg-amber-100 text-amber-700',
    LEVEL: 'bg-emerald-100 text-emerald-700',
    BIN: 'bg-rose-100 text-rose-700',
};

type NodeAction =
    | { kind: 'create'; parent: WarehouseLocation | null }
    | { kind: 'edit'; node: WarehouseLocation }
    | { kind: 'assign'; node: WarehouseLocation }
    | null;

const WarehouseLocations = () => {
    const currentUser = useAuthUser((state) => state.user);
    const isStoreUser = currentUser?.userType === 'COMPANY-DEBTOR-USER';
    const myDebtorId = currentUser?.companyDebtorId || '';

    const [scopeMode, setScopeMode] = useState<'WAREHOUSE' | 'STORE'>('WAREHOUSE');
    const [warehouseId, setWarehouseId] = useState('');
    const [storeId, setStoreId] = useState(myDebtorId);

    const [action, setAction] = useState<NodeAction>(null);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [confirmDelete, setConfirmDelete] = useState<WarehouseLocation | null>(null);

    const deleteMut = useDeleteWarehouseLocation();

    const warehousesRes = useGetWarehouses({});
    const rawWarehouses = (warehousesRes?.data?.data || []) as WarehouseDetails[] | { rows?: WarehouseDetails[] };
    const warehouses: WarehouseDetails[] = Array.isArray(rawWarehouses) ? rawWarehouses : rawWarehouses?.rows || [];

    const { data: debtorsRes } = useDebtorList({ limit: 1000, offset: 0 });
    const stores = (debtorsRes?.data?.rows as any[]) || [];

    const activeDebtorId = isStoreUser ? myDebtorId : storeId || '';
    const activeWarehouseId = isStoreUser ? '' : warehouseId;

    const scope = useMemo(
        () => ({
            warehouseId: isStoreUser || scopeMode === 'STORE' ? null : activeWarehouseId || null,
            companyDebtorId: isStoreUser || scopeMode === 'STORE' ? activeDebtorId || null : null,
        }),
        [scopeMode, activeWarehouseId, activeDebtorId, isStoreUser],
    );

    const scopeReady = isStoreUser
        ? !!myDebtorId
        : scopeMode === 'WAREHOUSE'
          ? !!activeWarehouseId
          : !!activeDebtorId;

    const treeQuery = useGetWarehouseLocationTree(scope, scopeReady);

    const flatTree = useMemo(() => {
        const map: Record<string, WarehouseLocation> = {};
        const walk = (nodes: WarehouseLocation[] | undefined) => {
            (nodes || []).forEach((n) => {
                map[n.id] = n;
                walk(n.children);
            });
        };
        walk(treeQuery.data?.data);
        return map;
    }, [treeQuery.data]);

    const locationOptions = useMemo(
        () =>
            Object.values(flatTree).map((n) => ({
                value: n.id,
                label: n.displayPath || n.name || n.code,
            })),
        [flatTree],
    );

    const renderNode = (node: WarehouseLocation, depth: number) => {
        const open = !!expanded[node.id];
        const hasChildren = !!node.children?.length;

        return (
            <div key={node.id}>
                <div
                    className="group flex items-center gap-1 rounded-md border px-2 py-1.5 hover:bg-muted/50"
                    style={{ marginLeft: depth * 20 }}
                >
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            setExpanded((prev) => ({ ...prev, [node.id]: !open }));
                        }}
                        className="rounded p-0.5 hover:bg-muted disabled:cursor-default"
                        disabled={!hasChildren}
                    >
                        {hasChildren ? open ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" /> : <span className="inline-block w-4" />}
                    </button>
                    <FolderOpen className="h-4 w-4 shrink-0 text-amber-500" />
                    <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate font-semibold">{node.name || node.code}</span>
                            <span className="truncate font-mono text-xs text-muted-foreground">{node.code}</span>
                            <Badge variant="outline" className={`px-1.5 py-0 text-[10px] ${TYPE_COLORS[node.locationType]}`}>
                                {LOCATION_TYPE_LABEL[node.locationType]}
                            </Badge>
                            {node.pickSequence != null ? (
                                <Badge variant="outline" className="px-1.5 py-0 text-[10px]">
                                    seq {node.pickSequence}
                                </Badge>
                            ) : null}
                        </div>
                        {node.displayPath ? (
                            <div className="truncate text-[10px] text-muted-foreground">{node.displayPath}</div>
                        ) : null}
                    </div>
                    <div className="hidden shrink-0 items-center gap-0.5 group-hover:flex">
                        {CHILD_TYPES[node.locationType]?.length ? (
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-6 w-6 p-0"
                                title={`Add ${CHILD_TYPES[node.locationType].join('/')}`}
                                onClick={() => setAction({ kind: 'create', parent: node })}
                            >
                                <Plus className="h-3.5 w-3.5 text-blue-600" />
                            </Button>
                        ) : null}
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" title="Assign inventory" onClick={() => setAction({ kind: 'assign', node })}>
                            <PackagePlus className="h-3.5 w-3.5 text-violet-600" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" title="Edit" onClick={() => setAction({ kind: 'edit', node })}>
                            <Pencil className="h-3.5 w-3.5 text-gray-600" />
                        </Button>
                        <Button variant="ghost" size="sm" className="h-6 w-6 p-0" title="Delete" onClick={() => setConfirmDelete(node)}>
                            <Trash2 className="h-3.5 w-3.5 text-red-600" />
                        </Button>
                    </div>
                </div>
                {open && hasChildren ? (node.children || []).map((child) => renderNode(child, depth + 1)) : null}
                {!open && hasChildren ? (
                    <div style={{ marginLeft: (depth + 1) * 20 }} className="py-0.5 pl-2 text-xs text-muted-foreground">
                        {node.children!.length} child location{node.children!.length === 1 ? '' : 's'}
                    </div>
                ) : null}
            </div>
        );
    };

    return (
        <PageLoader isLoading={treeQuery.isLoading}>
            <div className="space-y-4 px-2">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="flex flex-wrap items-end gap-3">
                        {!isStoreUser ? (
                            <>
                                <div className="min-w-[140px]">
                                    <Label className="text-xs">Scope</Label>
                                    <div className="mt-1">
                                        <Select value={scopeMode} onValueChange={(v) => setScopeMode(v as 'WAREHOUSE' | 'STORE')}>
                                            <SelectTrigger className="!h-9 text-xs">
                                                <SelectValue placeholder="Scope" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="WAREHOUSE">Warehouse</SelectItem>
                                                <SelectItem value="STORE">Store</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                                {scopeMode === 'WAREHOUSE' ? (
                                    <div className="min-w-[220px]">
                                        <Label className="text-xs">Warehouse</Label>
                                        <div className="mt-1">
                                            <SelectPopover
                                                title="Warehouse"
                                                onlyTitle="Select warehouse"
                                                selectedValue={warehouseId}
                                                options={warehouses.map((w) => ({ value: w.id, label: `${w.warehouse} (${w.groupCode})` }))}
                                                onSelect={(v) => setWarehouseId(String(v || ''))}
                                                selectClass="h-9 text-xs"
                                            />
                                        </div>
                                    </div>
                                ) : (
                                    <div className="min-w-[220px]">
                                        <Label className="text-xs">Debtor / Store</Label>
                                        <div className="mt-1">
                                            <SelectPopover
                                                title="Debtor / Store"
                                                onlyTitle="Select store"
                                                selectedValue={storeId}
                                                options={stores.map((s) => ({ value: s.id, label: s.name || s.tradingAs || s.id }))}
                                                onSelect={(v) => setStoreId(String(v || ''))}
                                                selectClass="h-9 text-xs"
                                            />
                                        </div>
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className="flex h-9 items-center rounded-md border bg-muted px-3 text-xs text-muted-foreground">
                                Scoped to my store
                            </div>
                        )}
                        <Button variant="outline" size="sm" onClick={() => setAction({ kind: 'create', parent: null })} disabled={!scopeReady}>
                            <Plus className="mr-1 h-4 w-4" /> Add Root Location
                        </Button>
                    </div>
                    <div className="text-xs text-muted-foreground">ZONE → AISLE → RACK → LEVEL → BIN</div>
                </div>

                <Separator />

                {!scopeReady ? (
                    <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                        Select a warehouse or store to view its location hierarchy.
                    </div>
                ) : (treeQuery.data?.data || []).length === 0 ? (
                    <div className="rounded-md border border-dashed p-8 text-center text-sm text-muted-foreground">
                        No locations yet. Create a root Aisle (or Zone) to start building the hierarchy.
                    </div>
                ) : (
                    <div className="space-y-1">
                        {(treeQuery.data?.data || []).map((node) => renderNode(node, 0))}
                    </div>
                )}

                {action?.kind === 'create' || action?.kind === 'edit' ? (
                    <LocationDialog scope={scope} parent={action.kind === 'create' ? action.parent : null} node={action.kind === 'edit' ? action.node : null} onClose={() => setAction(null)} />
                ) : null}

                {action?.kind === 'assign' ? (
                    <InventoryAssignmentDialog
                        scope={scope}
                        location={action.node}
                        locationOptions={locationOptions}
                        onClose={() => setAction(null)}
                    />
                ) : null}

                <ConfirmDialog
                    open={!!confirmDelete}
                    setOpen={(open) => (open ? undefined : setConfirmDelete(null))}
                    title="Delete location"
                    description="A location cannot be deleted while it has child locations or assigned inventory. Proceed?"
                    variant="destructive"
                    confirmBtnTitle="Delete"
                    onConfirm={() => {
                        if (!confirmDelete) return;
                        deleteMut.mutate(confirmDelete.id, {
                            onSuccess: (data) => {
                                if (data.success) {
                                    toast.success('Location deleted successfully');
                                    setConfirmDelete(null);
                                } else {
                                    toast.error(data.message || 'Failed to delete location');
                                }
                            },
                            onError: (error: any) => {
                                toast.error(error?.response?.data?.message || 'Internal Server Error!');
                            },
                        });
                    }}
                />
            </div>
        </PageLoader>
    );
};

interface LocationDialogProps {
    scope: { warehouseId: string | null; companyDebtorId: string | null };
    parent: WarehouseLocation | null;
    node: WarehouseLocation | null;
    onClose: () => void;
}

const LocationDialog = ({ scope, parent, node, onClose }: LocationDialogProps) => {
    const saveMut = useSaveWarehouseLocation();
    const [locationType, setLocationType] = useState<LocationType>(
        node?.locationType || CHILD_TYPES[parent ? parent.locationType : 'root'][0],
    );
    const [code, setCode] = useState(node?.code || '');
    const [name, setName] = useState(node?.name || '');
    const [barcode, setBarcode] = useState(node?.barcode || '');
    const [pickSequence, setPickSequence] = useState<number | undefined>(node?.pickSequence ?? undefined);
    const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>(node?.status || 'ACTIVE');
    const [parentId, setParentId] = useState<string | null>(parent?.id || node?.parentId || null);

    const allowedTypes = node ? [node.locationType] : CHILD_TYPES[parent ? parent.locationType : 'root'] || [];

    useEffect(() => {
        if (node) {
            setLocationType(node.locationType);
            setCode(node.code);
            setName(node.name || '');
            setBarcode(node.barcode || '');
            setPickSequence(node.pickSequence ?? undefined);
            setParentId(node.parentId || null);
            setStatus(node.status || 'ACTIVE');
        } else if (parent) {
            setLocationType(CHILD_TYPES[parent.locationType][0]);
            setParentId(parent.id);
        }
    }, [node, parent]);

    const submit = () => {
        if (!code.trim()) return toast.error('Location code is required');
        saveMut.mutate(
            {
                ...(node?.id ? { id: node.id } : {}),
                warehouseId: scope.warehouseId || null,
                companyDebtorId: scope.companyDebtorId || null,
                parentId,
                locationType,
                code: code.trim(),
                ...(name ? { name: name.trim() } : {}),
                ...(barcode ? { barcode: barcode.trim() } : {}),
                ...(pickSequence != null ? { pickSequence } : {}),
                ...(node?.id ? { status } : {}),
            },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success(node ? 'Location updated successfully' : 'Location created successfully');
                        onClose();
                    } else {
                        toast.error(data.message || 'Failed to save location');
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    return (
        <Dialog open onOpenChange={(o) => (o ? undefined : onClose())}>
            <DialogContent className="sm:max-w-[520px]" onWheel={(e) => e.stopPropagation()}>
                <DialogHeader>
                    <DialogTitle className="font-semibold">
                        {node ? `Edit ${LOCATION_TYPE_LABEL[node.locationType]}` : `Add ${LOCATION_TYPE_LABEL[locationType]}`}
                    </DialogTitle>
                </DialogHeader>
                <div className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Location Type</Label>
                            <Select value={locationType} onValueChange={(v) => setLocationType(v as LocationType)} disabled={!!node}>
                                <SelectTrigger className="!h-8 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {allowedTypes.map((t) => (
                                        <SelectItem key={t} value={t}>
                                            {LOCATION_TYPE_LABEL[t]}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Pick Sequence</Label>
                            <Input type="number" min={0} className="h-8 text-xs" value={pickSequence ?? ''} onChange={(e) => setPickSequence(e.target.value ? Number(e.target.value) : undefined)} />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Code</Label>
                            <Input className="h-8 text-xs" value={code} onChange={(e) => setCode(e.target.value)} placeholder="e.g. A01" />
                        </div>
                        <div className="space-y-1">
                            <Label className="text-xs">Name</Label>
                            <Input className="h-8 text-xs" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rack A01" />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                            <Label className="text-xs">Barcode</Label>
                            <Input className="h-8 text-xs" value={barcode} onChange={(e) => setBarcode(e.target.value)} placeholder="LOC-A-A01" />
                        </div>
                        {node ? (
                            <div className="space-y-1">
                                <Label className="text-xs">Status</Label>
                                <Select value={status} onValueChange={(v) => setStatus(v as 'ACTIVE' | 'INACTIVE')}>
                                    <SelectTrigger className="!h-8 text-xs">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="ACTIVE">Active</SelectItem>
                                        <SelectItem value="INACTIVE">Inactive</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                <Label className="text-xs">Parent</Label>
                                <div className="flex h-8 items-center rounded-md border bg-muted px-3 text-xs">
                                    {parent ? parent.displayPath || parent.name || parent.code : '— root —'}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" className="px-3 py-1 text-xs" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button type="button" className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700" onClick={submit} disabled={saveMut.isPending}>
                            {saveMut.isPending ? 'Saving…' : node ? 'Update Location' : 'Save Location'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

interface InventoryAssignmentDialogProps {
    scope: { warehouseId: string | null; companyDebtorId: string | null };
    location: WarehouseLocation;
    locationOptions: { value: string; label: string }[];
    onClose: () => void;
}

const InventoryAssignmentDialog = ({ scope, location, locationOptions, onClose }: InventoryAssignmentDialogProps) => {
    const assignMut = useAssignInventoryToLocation();
    const [draft, setDraft] = useState<Record<string, string | null>>({});

    const invQuery = useGetStockInventories({
        limit: 1000,
        offset: 0,
        ...(scope.companyDebtorId ? { companyDebtorId: scope.companyDebtorId } : {}),
    });

    const rows: StockInventoryDetails[] = (invQuery.data?.data?.rows || []).filter(
        (r) => !scope.warehouseId || r.warehouseId === scope.warehouseId,
    );

    useEffect(() => {
        setDraft((prev) => {
            const next = { ...prev };
            rows.forEach((r) => {
                if (!(r.id in next)) next[r.id] = r.warehouseLocationId || null;
            });
            return next;
        });
    }, [rows]);

    const changed = rows.filter((r) => (draft[r.id] ?? null) !== (r.warehouseLocationId || null));

    const submit = () => {
        if (!changed.length) return onClose();
        assignMut.mutate(
            {
                clientEventId: generateUniqueUUID(),
                assignments: changed.map((r) => ({
                    companyStockInventoryId: r.id,
                    warehouseLocationId: draft[r.id] || null,
                })),
            },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Inventory locations updated successfully');
                        onClose();
                    } else {
                        toast.error(data.message || 'Failed to assign inventory');
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    return (
        <Dialog open onOpenChange={(o) => (o ? undefined : onClose())}>
            <DialogContent className="sm:max-w-[760px]" onWheel={(e) => e.stopPropagation()}>
                <DialogHeader>
                    <DialogTitle className="font-semibold">
                        Assign Inventory — {location.displayPath || location.name || location.code}
                    </DialogTitle>
                </DialogHeader>
                <div className="max-h-[60vh] space-y-3 overflow-auto text-xs">
                    <p className="text-xs text-muted-foreground">
                        Set each inventory batch to a Level/Bin location. Choose “Unassigned” to remove an assignment. Inventory and
                        location must belong to the same warehouse or store.
                    </p>
                    {!rows.length ? (
                        <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
                            No inventory found for this scope.
                        </div>
                    ) : (
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-xs text-muted-foreground">
                                    <th className="py-1">Product / Batch</th>
                                    <th className="py-1 text-right">On Hand</th>
                                    <th className="py-1 text-right">Available</th>
                                    <th className="py-1">Location</th>
                                </tr>
                            </thead>
                            <tbody>
                                {rows.map((r) => (
                                    <tr key={r.id} className="border-b">
                                        <td className="py-1">
                                            <div className="font-medium">{r.CompanyStockDetail?.description || r.companyStockDetailId}</div>
                                            <div className="font-mono text-xs text-muted-foreground">{r.batchNumber}</div>
                                        </td>
                                        <td className="py-1 text-right tabular-nums">{r.stockOnHand ?? '—'}</td>
                                        <td className="py-1 text-right tabular-nums">{r.availableStock ?? '—'}</td>
                                        <td className="py-1">
                                            <SelectPopover
                                                title="Location"
                                                onlyTitle="Unassigned"
                                                selectedValue={draft[r.id] || ''}
                                                options={[{ value: '__unassign__', label: 'Unassigned' }, ...locationOptions]}
                                                onSelect={(v) =>
                                                    setDraft((prev) => ({ ...prev, [r.id]: !v || v === '__unassign__' ? null : String(v) }))
                                                }
                                                selectClass="h-8 w-[220px] text-xs"
                                            />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" className="px-3 py-1 text-xs" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="bg-blue-600 px-3 py-1 text-xs hover:bg-blue-700"
                            onClick={submit}
                            disabled={assignMut.isPending || !changed.length}
                        >
                            {assignMut.isPending ? 'Saving…' : 'Save Assignments'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default WarehouseLocations;