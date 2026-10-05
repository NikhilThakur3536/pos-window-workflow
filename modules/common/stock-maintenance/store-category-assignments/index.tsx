'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Save } from 'lucide-react';
import { type ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';

const StoreCategoryAssignments = () => {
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

    const activeStoreId = appliedFilters.companyDebtorId || companyDebtorId;

    const assignmentsQuery = useGetStoreCategoryAssignments({
        companyDebtorId: activeStoreId,
        activeOnly: true,
    });
    const rows: StoreCategoryAssignment[] = assignmentsQuery?.data?.data?.rows || [];
    const totalRowCount = assignmentsQuery?.data?.data?.count || 0;

    const assignMutation = useAssignStoreCategory();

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
                        setStoreCategoryId('');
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

    const columns: ColumnDef<StoreCategoryAssignment>[] = [
        {
            accessorKey: 'storeCategoryName',
            header: 'Category',
            cell: ({ row }) => <div>{row.original.storeCategoryName || row.original.storeCategoryCode || '—'}</div>,
        },
        {
            accessorKey: 'companyDebtorName',
            header: 'Store',
            cell: ({ row }) => <div>{row.original.companyDebtorName || '—'}</div>,
        },
        {
            accessorKey: 'isPrimary',
            header: 'Primary',
            cell: ({ row }) => <div>{row.original.isPrimary ? 'Yes' : 'No'}</div>,
        },
        {
            accessorKey: 'effectiveFrom',
            header: 'Effective From',
            cell: ({ row }) => <div>{row.original.effectiveFrom || '—'}</div>,
        },
        {
            accessorKey: 'effectiveTo',
            header: 'Effective To',
            cell: ({ row }) => <div>{row.original.effectiveTo || '—'}</div>,
        },
    ];

    return (
        <PageLoader isLoading={categoriesQuery.isLoading || storesQuery.isLoading}>
            <div className="space-y-4">
                <Card>
                    <CardContent className="grid grid-cols-1 gap-4 p-4 md:grid-cols-3">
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
                        <div className="flex items-center gap-2">
                            <input
                                id="isPrimary"
                                type="checkbox"
                                className="h-4 w-4"
                                checked={isPrimary}
                                onChange={(event) => setIsPrimary(event.target.checked)}
                            />
                            <Label htmlFor="isPrimary" className="cursor-pointer">
                                Primary category
                            </Label>
                        </div>
                        <div className="flex items-end">
                            <Button
                                className="w-full bg-blue-600 hover:bg-blue-700"
                                disabled={assignMutation.isPending}
                                onClick={handleAssign}
                            >
                                <Save className="mr-1 h-4 w-4" /> Assign
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <DataTable
                    query={assignmentsQuery}
                    data={rows}
                    columns={columns}
                    totalRowCount={totalRowCount}
                    pagination={pagination}
                    setPagination={setPagination}
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="min-w-[240px]">
                            <SelectPopover
                                title="Store"
                                onlyTitle="All stores"
                                selectedValue={filters.companyDebtorId}
                                options={storeOptions}
                                onSelect={(value) => handleFilters({ ...filters, companyDebtorId: String(value || '') })}
                            />
                        </div>
                    </div>
                    <div className="text-lg font-bold">Store Category Assignments</div>
                </DataTable>
            </div>
        </PageLoader>
    );
};

export default StoreCategoryAssignments;