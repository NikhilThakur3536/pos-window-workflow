import React, { useState, useEffect, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Company, useGetCompanies } from '@/api-queries/company-details';
import { FilterProps } from '@/api-queries/company-details';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { PageLoader } from '../PageLoader';
import { useNetworkStore } from '@/stores/network.store';
import { getCompanyContextFn } from '@/api-queries/child-company-context';

interface CompanySelectionProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectCompany: (company: Company) => void;
    token?: string;
    isAdmin?: boolean;
    homeCompanyId?: string;
}

export function CompanySelection({
    isOpen,
    onClose,
    onSelectCompany,
    token,
    isAdmin = false,
    homeCompanyId,
}: CompanySelectionProps) {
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

    const isOnline = useNetworkStore((state) => state.online);

    const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
    const [accessibleCompanyIds, setAccessibleCompanyIds] = useState<Set<string> | null>(null);
    const [isCheckingAccess, setIsCheckingAccess] = useState(false);

    const { data: companies, isLoading } = useGetCompanies(
        {
            limit: pagination?.pageSize ?? 10,
            offset: (pagination?.pageIndex ?? 0) * (pagination?.pageSize ?? 10),
            ...(appliedFilters?.search ? { search: appliedFilters.search } : {}),
        },
        token,
        isOnline,
    );

    const companyIds = useMemo(() => (companies?.data ?? []).map((company) => company.id), [companies?.data]);
    const companyIdsKey = companyIds.join('|');

    useEffect(() => {
        if (!isOpen) return;

        // Admins see every company returned by the backend. Everyone else only sees
        // their own company and companies whose context accepts the explicit Company-Id.
        if (isAdmin) {
            setAccessibleCompanyIds(null);
            setIsCheckingAccess(false);
            return;
        }

        let cancelled = false;
        setAccessibleCompanyIds(null);
        setIsCheckingAccess(true);
        void Promise.all(
            companyIds.map(async (companyId) => {
                if (companyId === homeCompanyId) return companyId;
                try {
                    const response = await getCompanyContextFn({ companyId, token });
                    const hasRole =
                        (response?.data?.companyUserGroups ?? []).some((group) => !!group?.groupId) ||
                        !!response?.data?.permissionGroup?.id ||
                        !!response?.data?.childPermissionGroupId;
                    return response?.success !== false && hasRole ? companyId : null;
                } catch {
                    return null;
                }
            }),
        ).then((results) => {
            if (cancelled) return;
            setAccessibleCompanyIds(new Set(results.filter((id): id is string => !!id)));
            setIsCheckingAccess(false);
        });

        return () => {
            cancelled = true;
        };
    }, [isOpen, isAdmin, homeCompanyId, token, companyIdsKey]);

    const visibleCompanies = useMemo(() => {
        const rows = companies?.data ?? [];
        if (isAdmin || !accessibleCompanyIds) return rows;
        return rows.filter((company) => accessibleCompanyIds.has(company.id));
    }, [companies?.data, isAdmin, accessibleCompanyIds]);

    const companyColumns = [
        {
            key: 'companyIdentificationNumber',
            label: 'CIN',
            className: 'flex-1',
            render: (row: Company) => row.companyIdentificationNumber || '--',
        },
        {
            key: 'companyName',
            label: 'Name',
            render: (row: Company) => row.companyName || '--',
        },
        {
            key: 'bankAccountNumber',
            label: 'Bank Account No.',
            render: (row: Company) => row.bankAccountNumber || '--',
        },
        {
            key: 'companyRegistrationNumber',
            label: 'CRN',
            className: 'w-[120px] hidden md:table-cell',
            render: (row: Company) => row.companyRegistrationNumber || '--',
        },
        {
            key: 'emailAddress',
            label: 'Email',
            className: 'w-[120px] hidden md:table-cell',
            render: (row: Company) => row.emailAddress || '--',
        },
        {
            key: 'telephone',
            label: 'Telephone',
            className: 'w-[120px] hidden md:table-cell',
            render: (row: Company) => row.telephone || '--',
        },
    ];

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    const handleSelectAndClose = () => {
        if (selectedCompany) {
            onSelectCompany(selectedCompany);
            onClose();
        }
    };

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedCompany(null);
        }
    }, [isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <PageLoader isLoading={isLoading || isCheckingAccess} height="h-[95vh]" width="w-[80vw]">
                    <DialogHeader className="mb-4 p-4 pb-0">
                        <DialogTitle>Select Company</DialogTitle>
                        <div className="mt-2 flex items-center gap-2">
                            <Input
                                placeholder="Search by name, email or telephone"
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="max-w-sm"
                            />

                            <FilterActionButtons
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                    </DialogHeader>

                    <div className="flex-1 overflow-hidden px-4">
                        <div className="h-full overflow-y-auto">
                            <ListOnlyTable
                                columns={companyColumns}
                                data={visibleCompanies}
                                onRowClick={setSelectedCompany}
                                selectedRowKey={selectedCompany?.id}
                                rowKeyExtractor={(row) => row.id}
                                pagination={pagination}
                                setPagination={setPagination}
                                totalCount={isAdmin ? companies?.count : visibleCompanies.length}
                            />
                        </div>
                    </div>

                    <DialogFooter className="flex justify-between p-4 pt-0">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button onClick={handleSelectAndClose} disabled={!selectedCompany}>
                            Select Company
                        </Button>
                    </DialogFooter>
                </PageLoader>
            </DialogContent>
        </Dialog>
    );
}
