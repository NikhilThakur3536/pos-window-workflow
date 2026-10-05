'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageLoader } from '@/components/custom-components/PageLoader';
import SelectPopover from '@/components/select-popover';
import { DataTable } from '@/components/dynamic-table/data-table';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { Save } from 'lucide-react';
import { type ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import {
    useGetSecurityActions,
    useCreateApprovalRouting,
    useGetApprovalRoutingList,
    type ApprovalRouting,
} from '@/api-queries/security';
import { useGetUserGroups } from '@/api-queries/user-groups';
import { useDebtorList } from '@/api-queries/debtor';
import { useGetWarehouses } from '@/api-queries/warehouse';

type ScopeType = 'COMPANY' | 'STORE' | 'WAREHOUSE';

const SCOPE_OPTIONS: { label: string; value: ScopeType }[] = [
    { label: 'Company', value: 'COMPANY' },
    { label: 'Store', value: 'STORE' },
    { label: 'Warehouse', value: 'WAREHOUSE' },
];

const STATUS_OPTIONS = [
    { label: 'Active', value: 'ACTIVE' },
    { label: 'Inactive', value: 'INACTIVE' },
];

const ApprovalGroupMapping = () => {
    const [actionId, setActionId] = useState('');
    const [scopeType, setScopeType] = useState<ScopeType>('COMPANY');
    const [groupId, setGroupId] = useState('');
    const [companyDebtorId, setCompanyDebtorId] = useState('');
    const [warehouseId, setWarehouseId] = useState('');
    const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

    const actionsQuery = useGetSecurityActions();
    const actionOptions = (actionsQuery?.data?.data || [])
        .filter((action) => !!action?.id)
        .map((action) => ({ label: `${action.code} — ${action.name}`, value: action.id }));

    const groupsQuery = useGetUserGroups({ limit: 200, offset: 0 });
    const groupOptions = (groupsQuery?.data?.data || []).map((group) => ({
        label: `${group.groupCode ? group.groupCode + ' — ' : ''}${group.name}`,
        value: group.id,
    }));

    const storesQuery = useDebtorList({ limit: 200, offset: 0, companyDebtorType: 'COMPANY_OWNED' });
    const storeOptions = (storesQuery?.data?.data?.rows || []).map((store) => ({
        label: `${store.name} (${store.accountNumber})`,
        value: store.id,
    }));

    const warehousesQuery = useGetWarehouses({ limit: 200, offset: 0 });
    const warehouseOptions = (warehousesQuery?.data?.data?.rows || []).map((warehouse) => ({
        label: warehouse.name,
        value: warehouse.id,
    }));

    const initialFilters = { status: 'ACTIVE' };
    const { filters, handleFilters, clearFilters, appliedFilters, showClearButton, pagination, setPagination } =
        useTableFilters<typeof initialFilters>(initialFilters);

    const listQuery = useGetApprovalRoutingList({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters.status ? { status: appliedFilters.status } : {}),
    });
    const rows: ApprovalRouting[] = listQuery?.data?.data?.rows || [];
    const totalRowCount = listQuery?.data?.data?.count || 0;

    const createMutation = useCreateApprovalRouting();

    const handleSave = () => {
        if (!actionId) {
            toast.error('Select a security action');
            return;
        }
        if (!groupId) {
            toast.error('Select an approval group');
            return;
        }
        if (scopeType === 'STORE' && !companyDebtorId) {
            toast.error('Select a store');
            return;
        }
        if (scopeType === 'WAREHOUSE' && !warehouseId) {
            toast.error('Select a warehouse');
            return;
        }

        createMutation.mutate(
            {
                actionId,
                scopeType,
                ...(scopeType === 'STORE' ? { companyDebtorId } : {}),
                ...(scopeType === 'WAREHOUSE' ? { warehouseId } : {}),
                groupId,
                status,
            },
            {
                onSuccess: (response) => {
                    if (response.success) {
                        toast.success('Approval group mapping saved');
                        setActionId('');
                        setGroupId('');
                        setCompanyDebtorId('');
                        setWarehouseId('');
                        listQuery.refetch();
                    } else {
                        toast.error(response.message || 'Save failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    const columns: ColumnDef<ApprovalRouting>[] = [
        {
            accessorKey: 'actionName',
            header: 'Action',
            cell: ({ row }) => <div>{row.original.actionName || row.original.actionCode || '—'}</div>,
        },
        {
            accessorKey: 'scopeType',
            header: 'Scope',
            cell: ({ row }) => (
                <div>{SCOPE_OPTIONS.find((o) => o.value === row.original.scopeType)?.label || row.original.scopeType || '—'}</div>
            ),
        },
        {
            accessorKey: 'groupName',
            header: 'Approval Group',
            cell: ({ row }) => <div>{row.original.groupName || row.original.approverGroupName || '—'}</div>,
        },
        {
            accessorKey: 'status',
            header: 'Status',
            cell: ({ row }) => <div>{row.original.status || '—'}</div>,
        },
    ];

    return (
        <PageLoader isLoading={actionsQuery.isLoading || groupsQuery.isLoading || listQuery.isLoading}>
            <div className="space-y-4 px-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Approval Group Mapping</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Map a security action to an approval group for a company, store or warehouse. When no store or
                            warehouse mapping exists the company mapping is used as fallback.
                        </p>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            <div>
                                <div className="mb-1 text-sm font-medium">Security Action</div>
                                <SelectPopover
                                    title="Security Action"
                                    onlyTitle="Select action"
                                    selectedValue={actionId}
                                    options={actionOptions}
                                    onSelect={(value) => setActionId(String(value || ''))}
                                />
                            </div>
                            <div>
                                <div className="mb-1 text-sm font-medium">Scope</div>
                                <SelectPopover
                                    title="Scope"
                                    onlyTitle="Select scope"
                                    selectedValue={scopeType}
                                    options={SCOPE_OPTIONS}
                                    onSelect={(value) => setScopeType((value as ScopeType) || 'COMPANY')}
                                />
                            </div>
                            <div>
                                <div className="mb-1 text-sm font-medium">Approval Group</div>
                                <SelectPopover
                                    title="Approval Group"
                                    onlyTitle="Select approval group"
                                    selectedValue={groupId}
                                    options={groupOptions}
                                    onSelect={(value) => setGroupId(String(value || ''))}
                                />
                            </div>
                            {scopeType === 'STORE' && (
                                <div>
                                    <div className="mb-1 text-sm font-medium">Store</div>
                                    <SelectPopover
                                        title="Store"
                                        onlyTitle="Select store"
                                        selectedValue={companyDebtorId}
                                        options={storeOptions}
                                        onSelect={(value) => setCompanyDebtorId(String(value || ''))}
                                    />
                                </div>
                            )}
                            {scopeType === 'WAREHOUSE' && (
                                <div>
                                    <div className="mb-1 text-sm font-medium">Warehouse</div>
                                    <SelectPopover
                                        title="Warehouse"
                                        onlyTitle="Select warehouse"
                                        selectedValue={warehouseId}
                                        options={warehouseOptions}
                                        onSelect={(value) => setWarehouseId(String(value || ''))}
                                    />
                                </div>
                            )}
                            <div>
                                <div className="mb-1 text-sm font-medium">Status</div>
                                <SelectPopover
                                    title="Status"
                                    onlyTitle="Select status"
                                    selectedValue={status}
                                    options={STATUS_OPTIONS}
                                    onSelect={(value) => setStatus((value as 'ACTIVE' | 'INACTIVE') || 'ACTIVE')}
                                />
                            </div>
                        </div>
                        <div className="flex justify-end">
                            <Button
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={createMutation.isPending}
                                onClick={handleSave}
                            >
                                <Save className="mr-1 h-4 w-4" /> Save Mapping
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                <DataTable
                    query={listQuery}
                    data={rows}
                    columns={columns}
                    totalRowCount={totalRowCount}
                    pagination={pagination}
                    setPagination={setPagination}
                >
                    <div className="flex flex-wrap items-center gap-2">
                        <SelectPopover
                            title="Status"
                            onlyTitle="All statuses"
                            selectedValue={filters.status}
                            options={[{ label: 'All statuses', value: '' }, ...STATUS_OPTIONS]}
                            onSelect={(value) => handleFilters({ ...filters, status: String(value || '') })}
                        />
                        <FilterActionButtons
                            onApplyFilters={() => handleFilters(filters)}
                            onClearClick={() => clearFilters()}
                            showClearButton={showClearButton}
                        />
                    </div>
                    <div className="text-lg font-bold">Approval Group Mappings</div>
                </DataTable>
            </div>
        </PageLoader>
    );
};

export default ApprovalGroupMapping;