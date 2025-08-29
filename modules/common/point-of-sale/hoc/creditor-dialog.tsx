import { useCreditorList } from '@/api-queries/creditor';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Column, ListOnlyTable } from '@/components/table/list-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { CompanyCreditor } from '@/types';
import { useQueryState } from 'nuqs';
import React, { useEffect, useMemo, useState } from 'react';

interface CreditorDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectCreditor: (creditor: CompanyCreditor) => void;
}

export function CreditorDialog({ isOpen, onClose, onSelectCreditor }: CreditorDialogProps) {
    const [selectedCreditorInModal, setSelectedCreditorInModal] = useState<CompanyCreditor | null>(null);
    const [search, setSearch] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);

    const creditors = useCreditorList({
        limit: 1000,
        offset: 0,
        filters: { search },
    });
    const creditorsList = creditors.data?.rows || [];

    const creditorColumns: Column<CompanyCreditor>[] = useMemo(
        () => [
            { key: 'accountNumber', label: 'Account', className: 'w-[100px]' },
            { key: 'name', label: 'Name', className: 'flex-1' },
            { key: 'telephoneNumberOne', label: 'Telephone', className: 'w-[120px] hidden md:table-cell' },
            { key: 'cellphoneNumber', label: 'Cellphone', className: 'w-[120px] hidden md:table-cell' },
        ],
        [],
    );

    const filteredCreditors = useMemo(() => {
        const query = searchQuery.toLowerCase().trim();
        if (!query) return creditorsList;
        return creditorsList.filter(
            (item) =>
                item.accountNumber.toLowerCase().includes(query) ||
                item.name.toLowerCase().includes(query) ||
                item.cellphoneNumber.toLowerCase().includes(query) ||
                item.telephoneNumberOne?.toLowerCase().includes(query),
        );
    }, [searchQuery, creditors.status]);

    function handleSearch() {
        setSearch(searchQuery);
    }

    function handleKeyDown(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        handleSearch();
    }

    function handleClearSearch() {
        setSearchQuery('');
        setSearch('');
    }

    function handleSelectAndClose() {
        if (selectedCreditorInModal) {
            onSelectCreditor(selectedCreditorInModal);
            onClose();
        }
    }

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedCreditorInModal(null);
        }
    }, [isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="mb-4 p-4 pb-0">
                    <DialogTitle>Select Supplier (Creditor)</DialogTitle>
                    <form onSubmit={handleKeyDown} className="mt-2 flex items-center gap-2">
                        <Input
                            placeholder="Search by account, name, cellphone or telephone"
                            value={searchQuery || ''}
                            onChange={(e) => setSearchQuery(String(e.target.value))}
                            className="max-w-sm p-1"
                        />
                        <FilterActionButtons
                            onApplyFilters={handleSearch}
                            onClearClick={handleClearSearch}
                            showClearButton={!!searchQuery}
                        />
                    </form>
                </DialogHeader>
                <div className="flex-1 overflow-hidden px-4">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable
                            columns={creditorColumns}
                            data={filteredCreditors}
                            onRowClick={setSelectedCreditorInModal}
                            selectedRowKey={selectedCreditorInModal?.id}
                            rowKeyExtractor={(row) => row.id}
                        />
                    </div>
                </div>
                <DialogFooter className="flex justify-between p-4 pt-0">
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSelectAndClose} disabled={!selectedCreditorInModal}>
                        Select Creditor
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
