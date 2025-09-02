import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { useDebtorList } from '@/api-queries/debtor';
import { CompanyCreditor } from '@/types';

interface DebtorDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectDebtor: (debtor: CompanyCreditor) => void;
}

export function DebtorDialog({ isOpen, onClose, onSelectDebtor }: DebtorDialogProps) {
    const [selectedDebtorInModal, setSelectedDebtorInModal] = useState<CompanyCreditor | null>(null);
    const [search] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const debtors = useDebtorList({ search: appliedSearchQuery })?.data?.rows;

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

    const handleSearch = () => {
        setAppliedSearchQuery(searchQuery);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleSearch();
    };

    const handleClearSearch = () => {
        setSearchQuery('');
        setAppliedSearchQuery('');
    };

    const handleSelectAndClose = () => {
        if (selectedDebtorInModal) {
            onSelectDebtor(selectedDebtorInModal);
            onClose();
        }
    };

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedDebtorInModal(null);
        }
    }, [isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="mb-4 p-4 pb-0">
                    <DialogTitle>Select Customer (Debtor)</DialogTitle>
                    <div className="mt-2 flex items-center gap-2">
                        <Input
                            placeholder="Search by account, name, cellphone or telephone"
                            value={searchQuery || ''}
                            onChange={(e) => setSearchQuery(String(e.target.value))}
                            onKeyDown={handleKeyDown}
                            className="max-w-sm p-1"
                        />
                        <FilterActionButtons
                            onApplyFilters={handleSearch}
                            onClearClick={handleClearSearch}
                            showClearButton={!!searchQuery}
                        />
                    </div>
                </DialogHeader>
                <div className="flex-1 overflow-hidden px-4">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable
                            columns={debtorColumns}
                            data={debtors || []}
                            onRowClick={setSelectedDebtorInModal}
                            selectedRowKey={selectedDebtorInModal?.id}
                            rowKeyExtractor={(row) => row.id}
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
            </DialogContent>
        </Dialog>
    );
}
