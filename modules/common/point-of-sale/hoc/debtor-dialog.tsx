import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { useDebtorList, FilterProps, useGetDebtorsOffline } from '@/api-queries/debtor';
import { CompanyCreditor } from '@/types';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { PageLoader } from '@/components/custom-components/PageLoader';

interface DebtorDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectDebtor: (debtor: CompanyCreditor) => void;
    isOnline: boolean;
}

export function DebtorDialog({ isOpen, onClose, onSelectDebtor, isOnline }: DebtorDialogProps) {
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

    const [selectedDebtorInModal, setSelectedDebtorInModal] = useState<CompanyCreditor | null>(null);

    const { data: debtors, isLoading } = isOnline
        ? useDebtorList({
              limit: pagination.pageSize,
              offset: pagination.pageIndex * pagination.pageSize,
              ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
          })
        : useGetDebtorsOffline(false);

    const debtorColumns = [
        {
            key: 'idNumber',
            label: 'ID',
            className: 'hidden md:table-cell',
            render: (row: CompanyCreditor) => row.idNumber || '--',
        },
        {
            key: 'accountNumber',
            label: 'Account',
            render: (row: CompanyCreditor) => row.accountNumber || '--',
        },
        {
            key: 'name',
            label: 'Name',
            className: 'flex-1',
            render: (row: CompanyCreditor) => row.name || '--',
        },
        {
            key: 'telephoneNumberOne',
            label: 'Telephone',
            className: 'w-[120px] hidden md:table-cell',
            render: (row: CompanyCreditor) => row.telephoneNumberOne || '--',
        },
        {
            key: 'cellphoneNumber',
            label: 'Cellphone',
            className: 'w-[120px] hidden md:table-cell',
            render: (row: CompanyCreditor) => row.cellphoneNumber || '--',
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

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedDebtorInModal(null);
        }
    }, [isOpen]);

    const handleSelectAndClose = () => {
        if (selectedDebtorInModal) {
            onSelectDebtor(selectedDebtorInModal);
            onClose();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <PageLoader isLoading={isLoading} width="w-[80vw]" height="h-[95vh]">
                    <DialogHeader className="mb-4 p-4 pb-0">
                        <DialogTitle>Select Customer (Debtor)</DialogTitle>
                        <div className="mt-2 flex items-center gap-2">
                            <Input
                                placeholder="Search by account, name, cellphone or telephone"
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="max-w-sm p-1"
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
                                columns={debtorColumns}
                                data={debtors?.rows || []}
                                onRowClick={setSelectedDebtorInModal}
                                selectedRowKey={selectedDebtorInModal?.id}
                                rowKeyExtractor={(row) => row.id}
                                pagination={pagination}
                                setPagination={setPagination}
                                totalCount={debtors?.count}
                            />
                        </div>
                    </div>
                    <DialogFooter className="flex justify-between p-4 pt-0">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button onClick={handleSelectAndClose} disabled={!selectedDebtorInModal}>
                            Select Customer
                        </Button>
                    </DialogFooter>
                </PageLoader>
            </DialogContent>
        </Dialog>
    );
}
