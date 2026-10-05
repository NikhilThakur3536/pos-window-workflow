'use client';


import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { PageLoader } from '@/components/custom-components/PageLoader';
import SelectPopover from '@/components/select-popover';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import {
    useAssignStoreCategory,
    useGetStoreCategoryAssignments,
    useGetStoreCategoryList,
    type StoreCategoryAssignment,
} from '@/api-queries/store-category';
import { useDebtorList } from '@/api-queries/debtor';
import { Plus, Save } from 'lucide-react';
import { type ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';


const StoreCategoryAssignments = () => {
    const [assignOpen, setAssignOpen] = useState(false);
    const [companyDebtorId, setCompanyDebtorId] = useState('');
    const [storeCategoryId, setStoreCategoryId] = useState('');
    const [effectiveFrom, setEffectiveFrom] = useState(new Date().toISOString().slice(0, 10));
    const [effectiveTo, setEffectiveTo] = useState('');
    const [isPrimary, setIsPrimary] = useState(true);


    const categoriesQuery = useGetStoreCategoryList({ status: 'ACTIVE', limit: 200 });
    const categoryOptions = (categoriesQuery?.data?.data?.rows || []).map((category) => ({
        label: `${category.code} — ${category.name}`,
        value: category.id,
    }));


    const storesQuery = useDebtorList({ limit: 200, offset: 0, companyDebtorType: 'COMPANY_OWNED' });
    const storeOptions = (storesQuery?.data?.data?.rows || []).map((store) => ({
        label: `${store.name} (${store.accountNumber})`,
        value: store.id,
    }));


    const initialFilters = { companyDebtorId: '' };
    const { filters, handleFilters, appliedFilters, pagination, setPagination } =
        useTableFilters<typeof initialFilters>(initialFilters);


    // No store selected means "all stores", so companyDebtorId is omitted rather
    // than sent as an empty string.
    const assignmentsQuery = useGetStoreCategoryAssignments({
        ...(appliedFilters.companyDebtorId ? { companyDebtorId: appliedFilters.companyDebtorId } : {}),
        activeOnly: true,
    });
    const rows: StoreCategoryAssignment[] = assignmentsQuery?.data?.data?.rows || [];
    const totalRowCount = assignmentsQuery?.data?.data?.count || 0;


    const assignMutation = useAssignStoreCategory();


    const resetAssignForm = () => {
        setStoreCategoryId('');
        setEffectiveFrom(new Date().toISOString().slice(0, 10));
        setEffectiveTo('');
        setIsPrimary(true);
    };


    const openAssign = () => {
        resetAssignForm();
        setAssignOpen(true);
    };


    const handleAssign = () => {
        if (!companyDebtorId) {
            toast.error('Select a store');
            return;
        }
        if (!storeCategoryId) {
            toast.error('Select a category');
            return;
        }
        assignMutation.mutate(
            {
                storeCategoryId,
                companyDebtorId,
                effectiveFrom: effectiveFrom ? new Date(`${effectiveFrom}T00:00:00.000Z`).toISOString() : undefined,
                effectiveTo: effectiveTo ? new Date(`${effectiveTo}T00:00:00.000Z`).toISOString() : null,
                isPrimary,
            },
            {
                onSuccess: (response) => {
                    if (response.success) {
                        toast.success('Category assigned to store');
                        resetAssignForm();
                        setAssignOpen(false);
                    } else {
                        toast.error(response.message || 'Assignment failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };


    const formatDate = (value?: string | null) => {
        if (!value) return '—';
        const parsed = new Date(value);
        if (Number.isNaN(parsed.getTime())) return value;
        return parsed.toLocaleDateString();
    };


    const columns: ColumnDef<StoreCategoryAssignment>[] = [
        {
            id: 'storeCategory',
            header: 'Category',
            cell: ({ row }) => {
                const category = row.original.storeCategory;
                if (!category) return <div>—</div>;
                return (
                    <div>
                        <div className="font-medium">{category.name || '—'}</div>
                        {category.code ? <div className="text-xs text-muted-foreground">{category.code}</div> : null}
                    </div>
                );
            },
        },
        {
            id: 'companyDebtor',
            header: 'Store',
            cell: ({ row }) => {
                const debtor = row.original.companyDebtor;
                if (!debtor) return <div>—</div>;
                return (
                    <div>
                        <div>{debtor.name || '—'}</div>
                        {debtor.accountNumber ? (
                            <div className="text-xs text-muted-foreground">{debtor.accountNumber}</div>
                        ) : null}
                    </div>
                );
            },
        },
        {
            id: 'isPrimary',
            header: 'Primary',
            cell: ({ row }) => <div>{row.original.isPrimary ? 'Yes' : 'No'}</div>,
        },
        {
            id: 'effectiveFrom',
            header: 'Effective From',
            cell: ({ row }) => <div>{formatDate(row.original.effectiveFrom)}</div>,
        },
        {
            id: 'effectiveTo',
            header: 'Effective To',
            cell: ({ row }) => <div>{formatDate(row.original.effectiveTo)}</div>,
        },
        {
            id: 'assignedBy',
            header: 'Assigned By',
            cell: ({ row }) => {
                const user = row.original.assignedByUser;
                if (!user) return <div>—</div>;
                const name = [user.firstName, user.surname].filter(Boolean).join(' ').trim();
                return (
                    <div>
                        <div>{name || '—'}</div>
                        {user.staffNumber ? (
                            <div className="text-xs text-muted-foreground">{user.staffNumber}</div>
                        ) : null}
                    </div>
                );
            },
        },
    ];


    return (
        <PageLoader isLoading={categoriesQuery.isLoading || storesQuery.isLoading}>
            <div className="space-y-4">
                {/* Heading, filter and action all share one row; the button sits at the far right. */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-lg font-bold">Store Category Assignments</div>
                    <div className="flex flex-wrap items-center gap-2">
                        <SelectPopover
                            title="Store"
                            onlyTitle="All stores"
                            selectedValue={appliedFilters.companyDebtorId}
                            options={storeOptions}
                            onSelect={(value) => handleFilters({ ...filters, companyDebtorId: String(value || '') })}
                            wrapperClass="min-w-[240px]"
                        />
                        <Button onClick={openAssign}>
                            <Plus className="mr-1 h-4 w-4" /> Assign Category
                        </Button>
                    </div>
                </div>


                <DataTable
                    query={assignmentsQuery}
                    data={rows}
                    columns={columns}
                    totalRowCount={totalRowCount}
                    pagination={pagination}
                    setPagination={setPagination}
                >
                    <div className="text-sm text-muted-foreground">
                        {appliedFilters.companyDebtorId
                            ? `Showing assignments for ${storeOptions.find((s) => s.value === appliedFilters.companyDebtorId)?.label || 'the selected store'}.`
                            : 'Showing assignments for all stores.'}
                    </div>
                </DataTable>
            </div>


            <Dialog
                open={assignOpen}
                onOpenChange={(open) => {
                    if (!open) resetAssignForm();
                }}
            >
                <DialogContent className="sm:max-w-[520px]">
                    <DialogHeader>
                        <DialogTitle>Assign Category to Store</DialogTitle>
                    </DialogHeader>


                    <div className="grid grid-cols-1 gap-4">
                        <div>
                            <Label>Store</Label>
                            <SelectPopover
                                title="Store"
                                onlyTitle="Select store"
                                selectedValue={companyDebtorId}
                                options={storeOptions}
                                onSelect={(value) => setCompanyDebtorId(String(value || ''))}
                            />
                        </div>
                        <div>
                            <Label>Category</Label>
                            <SelectPopover
                                title="Category"
                                onlyTitle="Select category"
                                selectedValue={storeCategoryId}
                                options={categoryOptions}
                                onSelect={(value) => setStoreCategoryId(String(value || ''))}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label>Effective From</Label>
                                <Input
                                    type="date"
                                    value={effectiveFrom}
                                    onChange={(event) => setEffectiveFrom(event.target.value)}
                                />
                            </div>
                            <div>
                                <Label>Effective To</Label>
                                <Input
                                    type="date"
                                    value={effectiveTo}
                                    onChange={(event) => setEffectiveTo(event.target.value)}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Checkbox
                                id="isPrimary"
                                checked={isPrimary}
                                onCheckedChange={(checked) => setIsPrimary(checked === true)}
                            />
                            <Label htmlFor="isPrimary" className="cursor-pointer">
                                Primary category
                            </Label>
                        </div>
                    </div>


                    <div className="flex justify-end gap-3">
                        <Button type="button" variant="outline" onClick={() => { resetAssignForm(); setAssignOpen(false); }}>
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={assignMutation.isPending}
                            onClick={handleAssign}
                        >
                            <Save className="mr-1 h-4 w-4" />
                            {assignMutation.isPending ? 'Assigning...' : 'Assign'}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </PageLoader>
    );
};


export default StoreCategoryAssignments;