import { useEffect, useMemo, useRef, useState } from 'react';
import moment from 'moment-timezone';
import { Controller, useForm } from 'react-hook-form';
import type { Resolver } from 'react-hook-form';
import { toast } from 'sonner';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ConfirmDialog from '@/components/confirm-dialog';
import CopyButton from '@/components/copy-button';
import { type ColumnDef } from '@tanstack/react-table';
import { Loader2, Pencil, Plus } from 'lucide-react';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission } from '@/components/permission-guards';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { useSecurityActionPermissions } from '@/hooks/use-security-action-permissions';
import {
    SYNC_NODE_ACTION_CODES,
    SYNC_NODE_TYPE_LABELS,
    SYNC_NODE_TYPES,
    getSyncNodesRows,
    isFullSyncInProgress,
    syncNodeCreateSchema,
    syncNodeEditSchema,
    syncNodeMessage,
    useCreateSyncNode,
    useFullSyncNode,
    useGetSyncNode,
    useGetSyncNodes,
    useUpdateSyncNode,
    type SyncNode,
    type SyncNodeType,
    type SyncNodeUpdatePayload,
} from '@/api-queries/sync-nodes';

// --------------------------------------- Helpers ---------------------------------------

const fmtDate = (iso?: string | null) => (iso ? moment(iso).format('YYYY-MM-DD HH:mm') : '—');

const setupSnippet = (node: SyncNode) => `SYNC_NODE_CODE=${node.nodeCode}\nSYNC_NODE_NAME=${node.nodeName}`;

interface SyncNodeFormValues {
    nodeCode: string;
    // A form field literally named `nodeName` collides with the DOM Node.nodeName
    // property in React 19 and crashes with "nodeName.toLowerCase is not a function".
    // The API payload still uses `nodeName` (mapped in submit/resolver).
    nodeDisplayName: string;
    nodeType: SyncNodeType;
    syncEnabled: boolean;
}

interface SyncNodeFormDialogProps {
    editing: SyncNode | null;
    onClose: () => void;
    onCreated: (node: SyncNode) => void;
}

// --------------------------------------- Add / Edit ---------------------------------------

const SyncNodeFormDialog = ({ editing, onClose, onCreated }: SyncNodeFormDialogProps) => {
    const isEdit = !!editing;
    const apiResolver = useMemo(
        () => (isEdit ? zodResolver(syncNodeEditSchema) : zodResolver(syncNodeCreateSchema)),
        [isEdit],
    );
    // Translate between the safe form field name and the API schema's `nodeName` key.
    const resolver = useMemo<Resolver<SyncNodeFormValues>>(
        () => async (values, context, options) => {
            const result = await apiResolver(
                { ...values, nodeName: values.nodeDisplayName } as never,
                context as never,
                options as never,
            );
            const errors = result.errors as Record<string, unknown> | undefined;
            if (errors?.nodeName) {
                errors.nodeDisplayName = errors.nodeName;
                delete errors.nodeName;
            }
            // Zod strips `nodeDisplayName` from the parsed values, so put the
            // (trimmed) name back under the form field name before RHF submits.
            const parsed = result.values as Record<string, unknown> | undefined;
            return {
                ...result,
                values: {
                    ...values,
                    ...parsed,
                    nodeDisplayName: (parsed?.nodeName as string) ?? values.nodeDisplayName,
                },
            } as unknown as Awaited<ReturnType<Resolver<SyncNodeFormValues>>>;
        },
        [apiResolver],
    );
    const form = useForm<SyncNodeFormValues>({
        resolver,
        defaultValues: {
            nodeCode: editing?.nodeCode || '',
            nodeDisplayName: editing?.nodeName || '',
            nodeType: editing?.nodeType || 'LOCAL_POS',
            syncEnabled: editing?.syncEnabled ?? true,
        },
    });

    const createNode = useCreateSyncNode();
    const updateNode = useUpdateSyncNode();
    const isPending = createNode.isPending || updateNode.isPending;

    const submit = (values: SyncNodeFormValues) => {
        const nodeName = values.nodeDisplayName;
        if (isEdit && editing) {
            // Only fields that changed are sent; the code is never sent on update.
            const payload: SyncNodeUpdatePayload = { id: editing.id };
            if (nodeName !== editing.nodeName) payload.nodeName = nodeName;
            if (values.nodeType !== editing.nodeType) payload.nodeType = values.nodeType;
            if (values.syncEnabled !== editing.syncEnabled) payload.syncEnabled = values.syncEnabled;
            if (Object.keys(payload).length === 1) {
                onClose();
                return;
            }
            updateNode.mutate(payload, {
                onSuccess: (res) => {
                    if (res?.success === false) {
                        toast.error(res.message || 'Failed to update sync node');
                        return;
                    }
                    toast.success('Sync node updated');
                    onClose();
                },
                onError: (error) => toast.error(syncNodeMessage(error, 'Failed to update sync node')),
            });
            return;
        }

        const payload = {
            nodeCode: values.nodeCode.toUpperCase(),
            nodeName,
            nodeType: values.nodeType,
            syncEnabled: values.syncEnabled,
        };
        createNode.mutate(payload, {
            onSuccess: (res) => {
                if (res?.success === false) {
                    toast.error(res.message || 'Failed to create sync node');
                    return;
                }
                // Show the setup snippet even when the API omits the created node body.
                onCreated(
                    res.data || {
                        ...payload,
                        id: '',
                    },
                );
                onClose();
            },
            onError: (error) => toast.error(syncNodeMessage(error, 'Failed to create sync node')),
        });
    };

    return (
        <Dialog open onOpenChange={(open) => !open && onClose()}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>{isEdit ? 'Edit Sync Node' : 'Add Sync Node'}</DialogTitle>
                    <DialogDescription>
                        {isEdit
                            ? 'The node code is fixed — the PC uses it in its settings.'
                            : 'Register an offline PC so it is allowed to sync.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={form.handleSubmit(submit)} className="space-y-3">
                    <div>
                        <Label className="text-muted-foreground text-xs">Node code</Label>
                        <Input
                            {...form.register('nodeCode')}
                            onChange={(event) =>
                                form.setValue('nodeCode', event.target.value.toUpperCase(), {
                                    shouldValidate: true,
                                    shouldDirty: true,
                                })
                            }
                            readOnly={isEdit}
                            placeholder="NL-EPPING-POS-01"
                            className={`mt-1 h-8 font-mono uppercase ${isEdit ? 'bg-muted text-muted-foreground' : ''}`}
                        />
                        {form.formState.errors.nodeCode && (
                            <p className="mt-1 text-xs text-red-600">{form.formState.errors.nodeCode.message}</p>
                        )}
                    </div>

                    <div>
                        <Label className="text-muted-foreground text-xs">Name</Label>
                        <Input
                            {...form.register('nodeDisplayName')}
                            className="mt-1 h-8"
                            placeholder="Epping Till PC 1"
                        />
                        {form.formState.errors.nodeDisplayName && (
                            <p className="mt-1 text-xs text-red-600">{form.formState.errors.nodeDisplayName.message}</p>
                        )}
                    </div>

                    <div>
                        <Label className="text-muted-foreground text-xs">Type</Label>
                        <select
                            {...form.register('nodeType')}
                            className="border-input bg-background mt-1 h-8 w-full rounded-md border px-2 text-sm focus:outline-none"
                        >
                            {SYNC_NODE_TYPES.map((type) => (
                                <option key={type} value={type}>
                                    {SYNC_NODE_TYPE_LABELS[type]}
                                </option>
                            ))}
                        </select>
                        {form.formState.errors.nodeType && (
                            <p className="mt-1 text-xs text-red-600">{form.formState.errors.nodeType.message}</p>
                        )}
                    </div>

                    <Controller
                        control={form.control}
                        name="syncEnabled"
                        render={({ field }) => (
                            <label className="flex cursor-pointer items-center gap-2 text-sm">
                                <Checkbox checked={!!field.value} onCheckedChange={(v) => field.onChange(!!v)} />
                                Enabled
                            </label>
                        )}
                    />

                    <div className="flex justify-end gap-2 pt-1">
                        <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isPending}>
                            Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={isPending} className="flex items-center gap-1">
                            {isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                            {isEdit ? 'Save Changes' : 'Add Node'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
};

// --------------------------------------- Screen ---------------------------------------

interface SyncNodesModuleProps {
    moduleCode: string;
}

const SyncNodesModule = ({ moduleCode }: SyncNodesModuleProps) => {
    const userGroupPermissions = useUsersPermissions();
    const canModule = (permission: string) => hasPermission(userGroupPermissions, moduleCode, [permission]);
    const canManageModule = canModule(SYSTEM_PERMISSIONS.CREATE) || canModule(SYSTEM_PERMISSIONS.UPDATE);

    // The three backend security actions. Module CRUD rights are used only as a fallback
    // when the effective-permissions payload is unavailable (e.g. an older backend).
    const actionPermissions = useSecurityActionPermissions(
        [SYNC_NODE_ACTION_CODES.MANAGE, SYNC_NODE_ACTION_CODES.FULL_SYNC],
        (code) => {
            if (code === SYNC_NODE_ACTION_CODES.MANAGE) return canManageModule;
            if (code === SYNC_NODE_ACTION_CODES.FULL_SYNC) return canManageModule;
            return false;
        },
    );
    const canManage = actionPermissions.can(SYNC_NODE_ACTION_CODES.MANAGE);
    const canFullSync = actionPermissions.can(SYNC_NODE_ACTION_CODES.FULL_SYNC);

    const [enabledFilter, setEnabledFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<SyncNode | null>(null);
    const [createdNode, setCreatedNode] = useState<SyncNode | null>(null);
    const [fullSyncTarget, setFullSyncTarget] = useState<SyncNode | null>(null);
    const [pollingNodeId, setPollingNodeId] = useState<string | null>(null);
    const handledSyncRef = useRef<string | null>(null);

    const listQuery = useGetSyncNodes({
        ...(enabledFilter === 'all' ? {} : { syncEnabled: enabledFilter === 'enabled' }),
        ...(appliedSearch.trim() ? { search: appliedSearch.trim() } : {}),
    });
    const nodes = getSyncNodesRows(listQuery.data);

    const updateNode = useUpdateSyncNode();
    const fullSync = useFullSyncNode();

    // While a full sync is QUEUED/RUNNING the query polls /get every 5 seconds.
    const statusQuery = useGetSyncNode(pollingNodeId, { pollWhileActive: true });
    const statusNode = statusQuery.data?.data ?? null;
    const fullSyncStatus = statusNode?.fullSyncStatus ?? null;
    const statusInProgress = !fullSyncStatus || isFullSyncInProgress(fullSyncStatus);

    useEffect(() => {
        if (!pollingNodeId || !fullSyncStatus || isFullSyncInProgress(fullSyncStatus)) return;
        if (handledSyncRef.current === pollingNodeId) return;
        handledSyncRef.current = pollingNodeId;
        void listQuery.refetch();
        if (fullSyncStatus === 'COMPLETED') {
            toast.success('Full sync completed');
        } else if (fullSyncStatus === 'FAILED') {
            toast.error(statusNode?.fullSyncError || 'Full sync failed');
        }
        // listQuery.refetch is a stable React Query callback.
    }, [pollingNodeId, fullSyncStatus, statusNode?.fullSyncError, listQuery.refetch]);

    const openAdd = () => {
        setEditing(null);
        setFormOpen(true);
    };

    const openEdit = (node: SyncNode) => {
        setEditing(node);
        setFormOpen(true);
    };

    const toggleEnabled = (node: SyncNode) => {
        updateNode.mutate(
            { id: node.id, syncEnabled: !node.syncEnabled },
            {
                onSuccess: (res) => {
                    if (res?.success === false) {
                        toast.error(res.message || 'Failed to change node status');
                        return;
                    }
                    toast.success(node.syncEnabled ? 'Node disabled' : 'Node enabled');
                },
                onError: (error) => toast.error(syncNodeMessage(error, 'Failed to change node status')),
            },
        );
    };

    const confirmFullSync = () => {
        if (!fullSyncTarget) return;
        const target = fullSyncTarget;
        setFullSyncTarget(null);
        handledSyncRef.current = null;
        fullSync.mutate(target.id, {
            onSuccess: (res) => {
                if (res?.success === false) {
                    toast.error(res.message || 'Full sync could not be started');
                    return;
                }
                setPollingNodeId(target.id);
                toast.success('Full sync queued');
            },
            onError: (error) => toast.error(syncNodeMessage(error, 'Full sync could not be started')),
        });
    };

    const columns: ColumnDef<SyncNode>[] = [
        {
            id: 'nodeCode',
            header: 'Node code',
            cell: ({ row }) => (
                <div className="flex items-center gap-1">
                    <span className="font-mono text-xs">{row.original.nodeCode}</span>
                    <CopyButton
                        value={row.original.nodeCode}
                        variant="ghost"
                        size="sm"
                        className="h-6 w-6 p-0"
                        title="Copy node code"
                        aria-label="Copy node code"
                    />
                </div>
            ),
        },
        { id: 'nodeName', header: 'Name', cell: ({ row }) => row.original.nodeName || '—' },
        {
            id: 'nodeType',
            header: 'Type',
            cell: ({ row }) => SYNC_NODE_TYPE_LABELS[row.original.nodeType] || row.original.nodeType || '—',
        },
        { id: 'company', header: 'Company', cell: ({ row }) => row.original.companyName || '—' },
        {
            id: 'status',
            header: 'Status',
            cell: ({ row }) => (
                <Badge
                    variant="outline"
                    className={row.original.syncEnabled ? 'text-green-700' : 'text-muted-foreground'}
                >
                    {row.original.syncEnabled ? 'Enabled' : 'Disabled'}
                </Badge>
            ),
        },
        {
            id: 'online',
            header: 'Online',
            cell: ({ row }) =>
                row.original.online ? (
                    <Badge className="bg-green-100 text-green-700 hover:bg-green-100">Online</Badge>
                ) : (
                    <span className="text-muted-foreground">—</span>
                ),
        },
        { id: 'lastSeen', header: 'Last seen', cell: ({ row }) => fmtDate(row.original.lastHeartbeatAt) },
        {
            id: 'fullSync',
            header: 'Full sync',
            cell: ({ row }) => {
                const node = row.original;
                const status = node.fullSyncStatus;
                return (
                    <div className="flex flex-col gap-0.5 text-xs">
                        <div className="flex items-center gap-1">
                            {isFullSyncInProgress(status) && <Loader2 className="h-3 w-3 animate-spin" />}
                            <span className={status === 'FAILED' ? 'text-red-600' : ''}>{status || '—'}</span>
                        </div>
                        {typeof node.fullSyncEventCount === 'number' && (
                            <span className="text-muted-foreground">
                                {node.fullSyncEventCount.toLocaleString()} events
                            </span>
                        )}
                        {node.fullSyncCompletedAt && (
                            <span className="text-muted-foreground">{fmtDate(node.fullSyncCompletedAt)}</span>
                        )}
                        {status === 'FAILED' && node.fullSyncError && (
                            <span className="break-words text-red-600">{node.fullSyncError}</span>
                        )}
                    </div>
                );
            },
        },
        ...(canManage || canFullSync
            ? [
                  {
                      id: 'actions',
                      header: '',
                      cell: ({ row }: { row: { original: SyncNode } }) => (
                          <div className="flex items-center gap-1">
                              {canManage && (
                                  <>
                                      <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-7 w-7 p-0"
                                          title="Edit"
                                          onClick={() => openEdit(row.original)}
                                      >
                                          <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-7 px-2 text-xs"
                                          onClick={() => toggleEnabled(row.original)}
                                          disabled={updateNode.isPending}
                                      >
                                          {row.original.syncEnabled ? 'Disable' : 'Enable'}
                                      </Button>
                                  </>
                              )}
                              {canFullSync && (
                                  <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2 text-xs"
                                      title="Full sync"
                                      onClick={() => setFullSyncTarget(row.original)}
                                  >
                                      Full sync
                                  </Button>
                              )}
                          </div>
                      ),
                  } as ColumnDef<SyncNode>,
              ]
            : []),
    ];

    return (
        <PageLoader isLoading={listQuery.isLoading}>
            <div className="space-y-3">
                <div className="flex items-center justify-between">
                    <div>
                        <div className="text-sm font-semibold">Sync Nodes</div>
                        <p className="text-muted-foreground text-xs">
                            Register the offline PCs that are allowed to sync with the cloud.
                        </p>
                    </div>
                    {canManage && (
                        <Button size="sm" className="flex items-center gap-1" onClick={openAdd}>
                            <Plus className="h-4 w-4" /> Add Node
                        </Button>
                    )}
                </div>

                <DataTable query={listQuery} data={nodes} columns={columns} totalRowCount={nodes.length}>
                    <div className="flex flex-wrap items-end gap-2 p-2">
                        <div>
                            <Label className="text-muted-foreground text-xs">Enabled</Label>
                            <select
                                className="border-input bg-background mt-1 h-9 rounded-md border px-2 text-sm"
                                value={enabledFilter}
                                onChange={(e) => setEnabledFilter(e.target.value as 'all' | 'enabled' | 'disabled')}
                            >
                                <option value="all">All</option>
                                <option value="enabled">Yes</option>
                                <option value="disabled">No</option>
                            </select>
                        </div>
                        <div>
                            <Label className="text-muted-foreground text-xs">Search</Label>
                            <Input
                                className="mt-1 h-9 w-56"
                                placeholder="Code or name..."
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && setAppliedSearch(search.trim())}
                            />
                        </div>
                        <Button size="sm" className="h-9" onClick={() => setAppliedSearch(search.trim())}>
                            Apply
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="h-9"
                            onClick={() => {
                                setSearch('');
                                setAppliedSearch('');
                                setEnabledFilter('all');
                            }}
                        >
                            Clear
                        </Button>
                    </div>
                </DataTable>
            </div>

            {formOpen && (
                <SyncNodeFormDialog
                    key={editing?.id || 'new'}
                    editing={editing}
                    onClose={() => {
                        setFormOpen(false);
                        setEditing(null);
                    }}
                    onCreated={setCreatedNode}
                />
            )}

            {createdNode && (
                <Dialog open onOpenChange={(open) => !open && setCreatedNode(null)}>
                    <DialogContent className="sm:max-w-[480px]">
                        <DialogHeader>
                            <DialogTitle>PC setup</DialogTitle>
                            <DialogDescription>Add these settings to the PC installer.</DialogDescription>
                        </DialogHeader>
                        <div className="relative">
                            <pre className="bg-muted overflow-x-auto rounded-md p-3 pr-10 text-xs whitespace-pre-wrap">
                                {setupSnippet(createdNode)}
                            </pre>
                            <CopyButton
                                value={setupSnippet(createdNode)}
                                variant="outline"
                                size="sm"
                                className="absolute top-2 right-2 h-7 w-7 p-0"
                                title="Copy setup snippet"
                                aria-label="Copy setup snippet"
                            />
                        </div>
                        <p className="text-muted-foreground text-xs">
                            The other PC settings are set by the installer. The cloud refuses a PC whose code isn&apos;t
                            created here.
                        </p>
                    </DialogContent>
                </Dialog>
            )}

            {fullSyncTarget && (
                <ConfirmDialog
                    open={!!fullSyncTarget}
                    setOpen={(open) => !open && setFullSyncTarget(null)}
                    title={`Start full sync for ${fullSyncTarget.nodeCode}?`}
                    description="Sends all data to this PC. Use for a new or re-installed PC."
                    confirmBtnTitle="Start full sync"
                    onConfirm={confirmFullSync}
                />
            )}

            {pollingNodeId && (
                <Dialog open onOpenChange={(open) => !open && setPollingNodeId(null)}>
                    <DialogContent className="sm:max-w-[440px]">
                        <DialogHeader>
                            <DialogTitle>Full sync</DialogTitle>
                            <DialogDescription>
                                Sends all data to this PC. Use for a new or re-installed PC.
                            </DialogDescription>
                        </DialogHeader>
                        {statusInProgress ? (
                            <div className="flex items-center gap-2 text-sm">
                                <Loader2 className="h-4 w-4 animate-spin" />
                                <span>{fullSyncStatus === 'RUNNING' ? 'Syncing…' : 'Queueing…'}</span>
                            </div>
                        ) : fullSyncStatus === 'FAILED' ? (
                            <p className="text-sm break-words text-red-600">
                                {statusNode?.fullSyncError || 'Full sync failed'}
                            </p>
                        ) : fullSyncStatus === 'COMPLETED' ? (
                            <div className="text-sm text-green-700">
                                <div>Completed successfully.</div>
                                {typeof statusNode?.fullSyncEventCount === 'number' && (
                                    <div className="text-xs">
                                        {statusNode.fullSyncEventCount.toLocaleString()} events ·{' '}
                                        {fmtDate(statusNode.fullSyncCompletedAt)}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-muted-foreground text-sm">Checking status…</div>
                        )}
                        <div className="flex justify-end">
                            <Button variant="outline" size="sm" onClick={() => setPollingNodeId(null)}>
                                Close
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            )}
        </PageLoader>
    );
};

export default SyncNodesModule;
