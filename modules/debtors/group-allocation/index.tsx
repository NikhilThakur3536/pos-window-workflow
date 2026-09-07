'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { DataTable } from '@/components/dynamic-table/data-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { useAuthUser } from '@/stores/auth-user.store';
import SelectPopover from '@/components/select-popover';
import ApprovalDialog from '@/components/approval/ApprovalDialog';
import { useApprovalRequired, isApprovalRequiredError } from '@/hooks/use-approval-required';
import {
    useGetGroupAllocationEligible,
    useAllocateGroup,
    useGetGroupAllocationList,
    useGetGroupAllocation,
    useReverseGroupAllocation,
    GroupAllocationEligibleReceipt,
    GroupAllocationRecord,
} from '@/api-queries/group-allocation';
import type { ColumnDef } from '@tanstack/react-table';
import { TableHeaderToggle } from '@/components/table';
import { ArrowRightLeft, CheckSquare, RotateCcw, Square } from 'lucide-react';
import moment from 'moment';
import { toast } from 'sonner';
import { Checkbox } from '@/components/ui/checkbox';

interface GroupAllocationModuleProps {
    moduleCode: string;
}

const GroupAllocationModule = ({ moduleCode }: GroupAllocationModuleProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const [selectedReceipts, setSelectedReceipts] = useState<Set<string>>(new Set());
    const [selectedDebtorId, setSelectedDebtorId] = useState<string | null>(null);
    const [allocateOpen, setAllocateOpen] = useState(false);
    const [allocateReason, setAllocateReason] = useState('');
    const [allocateToAll, setAllocateToAll] = useState(false);
    const [search, setSearch] = useState('');
    const [detailId, setDetailId] = useState<string | null>(null);
    const [reverseTarget, setReverseTarget] = useState<GroupAllocationRecord | null>(null);
    const [reverseReason, setReverseReason] = useState('');

    const { approval, openApproval, closeApproval, setApproval } = useApprovalRequired();
    const allocateMut = useAllocateGroup();
    const reverseMut = useReverseGroupAllocation();

    const eligibleQuery = useGetGroupAllocationEligible({ search });
    const eligible = eligibleQuery.data?.data ?? { receipts: [], debtors: [] };
    const allocationListQuery = useGetGroupAllocationList({});
    const allocationList = allocationListQuery.data;
    const isListLoading = allocationListQuery.isLoading;
    const detailQuery = useGetGroupAllocation(detailId);
    const allocationDetail = detailQuery.data?.data;

    const totalSelected = useMemo(
        () => (eligible.receipts || []).filter((r) => selectedReceipts.has(r.id)).length,
        [eligible.receipts, selectedReceipts],
    );

    const toggleReceipt = (id: string) => {
        setSelectedReceipts((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const toggleAll = () => {
        const receiptIds = (eligible.receipts || []).map((r) => r.id);
        if (totalSelected === receiptIds.length) setSelectedReceipts(new Set());
        else setSelectedReceipts(new Set(receiptIds));
    };

    const handleAllocateConfirm = () => {
        allocateMut.mutate(
            {
                ...(selectedDebtorId ? { companyDebtorId: selectedDebtorId } : {}),
                receiptIds: Array.from(selectedReceipts),
                allocateToAll,
                reason: allocateReason.trim() || undefined,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Group allocation completed');
                        setAllocateOpen(false);
                        setAllocateReason('');
                        setSelectedReceipts(new Set());
                        eligibleQuery.refetch();
                    } else {
                        toast.error(data?.message || 'Allocation failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Group Payment Allocation');
                },
            },
        );
    };

    const runAllocate = (approvalToken: string) => {
        allocateMut.mutate(
            {
                ...(selectedDebtorId ? { companyDebtorId: selectedDebtorId } : {}),
                receiptIds: Array.from(selectedReceipts),
                allocateToAll,
                reason: allocateReason.trim() || undefined,
                approvalToken,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Group allocation completed');
                        setAllocateOpen(false);
                        setAllocateReason('');
                        setSelectedReceipts(new Set());
                        eligibleQuery.refetch();
                    } else {
                        toast.error(data?.message || 'Allocation failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Group Payment Allocation');
                },
            },
        );
    };

    const handleReverseConfirm = () => {
        if (!reverseTarget?.id) return;
        reverseMut.mutate(
            {
                allocationId: reverseTarget.id,
                reason: reverseReason.trim() || undefined,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Allocation reversed');
                        setReverseTarget(null);
                        setReverseReason('');
                    } else {
                        toast.error(data?.message || 'Reverse failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Reverse Group Allocation');
                },
            },
        );
    };

    const runReverse = (approvalToken: string) => {
        if (!reverseTarget?.id) return;
        reverseMut.mutate(
            {
                allocationId: reverseTarget.id,
                reason: reverseReason.trim() || undefined,
                approvalToken,
            },
            {
                onSuccess: (data) => {
                    if (data?.success) {
                        toast.success('Allocation reversed');
                        setReverseTarget(null);
                        setReverseReason('');
                    } else {
                        toast.error(data?.message || 'Reverse failed');
                    }
                },
                onError: (error) => {
                    handleApproval(error, 'Reverse Group Allocation');
                },
            },
        );
    };

    const handleApproval = (error: unknown, actionLabel: string) => {
        const info = isApprovalRequiredError(error);
        if (info) {
            setApproval({ ...info, actionLabel });
        } else {
            // @ts-ignore
            toast.error(error?.response?.data?.message || error?.message || 'Internal Server Error!');
        }
    };

    const eligibleColumns: ColumnDef<GroupAllocationEligibleReceipt>[] = [
        {
            id: 'select',
            header: () => (
                <button type="button" onClick={toggleAll} className="inline-flex items-center gap-1">
                    {totalSelected === (eligible.receipts || []).length && (eligible.receipts || []).length > 0 ? (
                        <CheckSquare className="h-4 w-4" />
                    ) : (
                        <Square className="h-4 w-4" />
                    )}
                </button>
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={selectedReceipts.has(row.original.id)}
                    onCheckedChange={() => toggleReceipt(row.original.id)}
                />
            ),
        },
        {
            accessorKey: 'receiptNumber',
            header: (data) => <TableHeaderToggle {...data}>Receipt No</TableHeaderToggle>,
        },
        {
            accessorKey: 'debtorName',
            header: (data) => <TableHeaderToggle {...data}>Debtor</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {row.original.debtorName || ''}{' '}
                    {row.original.accountNumber ? <span className="text-muted-foreground">({row.original.accountNumber})</span> : null}
                </div>
            ),
        },
        {
            accessorKey: 'receiptDate',
            header: (data) => <TableHeaderToggle {...data}>Receipt Date</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>{row.getValue('receiptDate') ? moment(String(row.getValue('receiptDate'))).format('DD/MM/YYYY') : 'N/A'}</div>
            ),
        },
        {
            accessorKey: 'unallocatedAmount',
            header: (data) => <TableHeaderToggle {...data}>Unallocated</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {row.getValue('unallocatedAmount') || '0.00'}
                </div>
            ),
        },
    ];

    const historyColumns: ColumnDef<GroupAllocationRecord>[] = [
        {
            accessorKey: 'allocationNumber',
            header: (data) => <TableHeaderToggle {...data}>Allocation No</TableHeaderToggle>,
        },
        {
            accessorKey: 'debtorName',
            header: (data) => <TableHeaderToggle {...data}>Debtor</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {row.original.debtorName || ''}{' '}
                    {row.original.accountNumber ? <span className="text-muted-foreground">({row.original.accountNumber})</span> : null}
                </div>
            ),
        },
        {
            accessorKey: 'receipts',
            header: (data) => <TableHeaderToggle {...data}>Receipts</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('receipts') || 0}</div>,
        },
        {
            accessorKey: 'totalAllocated',
            header: (data) => <TableHeaderToggle {...data}>Total Allocated</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {currencySymbol} {row.getValue('totalAllocated') || '0.00'}
                </div>
            ),
        },
        {
            accessorKey: 'allocatedAt',
            header: (data) => <TableHeaderToggle {...data}>Allocated At</TableHeaderToggle>,
            cell: ({ row }) => (
                <div>
                    {row.getValue('allocatedAt') ? moment(String(row.getValue('allocatedAt'))).format('DD/MM/YYYY HH:mm') : 'N/A'}
                </div>
            ),
        },
        {
            id: 'actions',
            header: () => <div>Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => setDetailId(row.original.id)}>
                        View
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        className="flex items-center gap-1"
                        onClick={() => {
                            setReverseTarget(row.original);
                            setReverseReason('');
                        }}
                    >
                        <RotateCcw className="h-3.5 w-3.5" /> Reverse
                    </Button>
                </div>
            ),
        },
    ];

    return (
        <PageLoader isLoading={eligibleQuery.isLoading && isListLoading}>
            <div className="space-y-4 p-3">
                <div className="text-lg font-bold">Group Payment Allocation</div>

                <div className="flex items-center gap-2">
                    <Input
                        placeholder="Search receipts or debtors"
                        className="h-8 w-64 text-xs"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                    <SelectPopover
                        title="allocate to debtor"
                        selectedValue={selectedDebtorId}
                        options={(eligible.debtors || []).map((d) => ({
                            value: d.id,
                            label: `${d.debtorName || ''} (${d.accountNumber || ''})`,
                        }))}
                        onSelect={(val) => setSelectedDebtorId(val || null)}
                    />
                    <div className="flex items-center gap-1 rounded-md border px-2 py-1">
                        <Checkbox checked={allocateToAll} onCheckedChange={(v) => setAllocateToAll(!!v)} />
                        <Label className="text-xs">Allocate to all eligible debtors</Label>
                    </div>
                    <Button
                        className="flex items-center gap-1"
                        disabled={totalSelected === 0 && !allocateToAll}
                        onClick={() => setAllocateOpen(true)}
                    >
                        <ArrowRightLeft className="h-4 w-4" /> Allocate ({totalSelected})
                    </Button>
                </div>

                <div className="text-sm font-semibold">Eligible Receipts</div>
                <DataTable
                    query={eligibleQuery}
                    data={eligible.receipts || []}
                    columns={eligibleColumns}
                    totalRowCount={(eligible.receipts || []).length}
                />

                {!eligible.receipts?.length && !eligibleQuery.isLoading ? (
                    <Card>
                        <CardContent className="p-6 text-center text-sm text-muted-foreground">
                            No unallocated receipts available.
                        </CardContent>
                    </Card>
                ) : null}

                <Separator className="my-2" />

                <div className="text-sm font-semibold">Allocation History</div>
                <DataTable
                    query={allocationListQuery}
                    data={allocationList?.data?.rows || []}
                    columns={historyColumns}
                    totalRowCount={allocationList?.data?.count || 0}
                />
            </div>

            {/* Allocate confirmation */}
            <Dialog open={allocateOpen} onOpenChange={setAllocateOpen}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Confirm Group Allocation</DialogTitle>
                        <DialogDescription>
                            {allocateToAll
                                ? 'This will allocate the selected receipts against all eligible debtors.'
                                : `This will allocate ${totalSelected} receipt(s) to ${(eligible.debtors || []).find((d) => d.id === selectedDebtorId)?.debtorName || 'the selected debtor'}.`}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <Label className="text-xs">Reason (optional)</Label>
                            <Textarea
                                className="h-16 text-xs"
                                value={allocateReason}
                                onChange={(e) => setAllocateReason(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAllocateOpen(false)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={allocateMut.isPending}
                            onClick={handleAllocateConfirm}
                        >
                            {allocateMut.isPending ? 'Allocating...' : 'Confirm Allocation'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reverse confirmation */}
            <Dialog open={!!reverseTarget} onOpenChange={(o) => !o && setReverseTarget(null)}>
                <DialogContent className="sm:max-w-[480px]">
                    <DialogHeader>
                        <DialogTitle>Reverse Allocation</DialogTitle>
                        <DialogDescription>
                            Reverse the group allocation {reverseTarget?.allocationNumber || ''}. This will restore the
                            receipt balances.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3">
                        <div>
                            <Label className="text-xs">Reason (optional)</Label>
                            <Textarea
                                className="h-16 text-xs"
                                value={reverseReason}
                                onChange={(e) => setReverseReason(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setReverseTarget(null)}>
                            Cancel
                        </Button>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={reverseMut.isPending}
                            onClick={handleReverseConfirm}
                        >
                            {reverseMut.isPending ? 'Reversing...' : 'Confirm Reverse'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Allocation detail */}
            <Dialog open={!!detailId} onOpenChange={(o) => !o && setDetailId(null)}>
                <DialogContent className="sm:max-w-[520px]">
                    <DialogHeader>
                        <DialogTitle>Allocation Details {allocationDetail?.allocationNumber ? `- ${allocationDetail.allocationNumber}` : ''}</DialogTitle>
                    </DialogHeader>
                    <DialogDescription>
                        <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>
                                    <Label className="text-xs text-muted-foreground">Debtor</Label>
                                    <div>{allocationDetail?.debtorName || 'N/A'}</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">Status</Label>
                                    <div>{allocationDetail?.status || 'N/A'}</div>
                                </div>
                                <div>
                                    <Label className="text-xs text-muted-foreground">Allocated At</Label>
                                    <div>
                                        {allocationDetail?.allocatedAt
                                            ? moment(allocationDetail.allocatedAt).format('DD/MM/YYYY HH:mm')
                                            : 'N/A'}
                                    </div>
                                </div>
                                {allocationDetail?.reason ? (
                                    <div className="col-span-2">
                                        <Label className="text-xs text-muted-foreground">Reason</Label>
                                        <div>{allocationDetail.reason}</div>
                                    </div>
                                ) : null}
                            </div>

                            {allocationDetail?.items?.length ? (
                                <div className="space-y-1 border-t pt-2 text-sm">
                                    <div className="font-semibold">Receipts</div>
                                    {allocationDetail.items.map((item, idx) => (
                                        <div key={idx} className="flex justify-between border-b py-1 last:border-0">
                                            <span>{item.receiptNumber || item.receiptId || `Receipt ${idx + 1}`}</span>
                                            <span>{currencySymbol} {item.allocatedAmount ?? 0}</span>
                                        </div>
                                    ))}
                                </div>
                            ) : null}
                        </div>
                    </DialogDescription>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDetailId(null)}>
                            Close
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Supervisor approval */}
            <ApprovalDialog
                open={openApproval}
                onClose={closeApproval}
                approvalRequestId={approval?.approvalRequestId || undefined}
                allowedMethods={approval?.allowedMethods}
                actionLabel={approval?.actionLabel}
                onApproved={(token) => {
                    if (approval?.actionLabel === 'Reverse Group Allocation') runReverse(token);
                    else runAllocate(token);
                }}
            />
        </PageLoader>
    );
};

export default GroupAllocationModule;