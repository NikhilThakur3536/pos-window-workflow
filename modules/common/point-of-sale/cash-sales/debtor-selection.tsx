import { useState, useMemo, useEffect, useCallback, Dispatch, SetStateAction } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { type DebtorMaintenanceData } from '../../debtors/maintenance';
import { listData as debtors } from '../../debtors/maintenance';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { ChevronDownIcon, UserIcon, XIcon } from 'lucide-react';
import { Label } from '@/components/ui/label';

interface DebtorSelectionProps {
    selectedDebtor: DebtorMaintenanceData | null;
    onSelectDebtor: Dispatch<SetStateAction<DebtorMaintenanceData | null>>;
}

export function DebtorSelection({ selectedDebtor, onSelectDebtor }: DebtorSelectionProps) {
    const [isOpen, setIsOpen] = useState(false);

    const [selectedDebtorInModal, setSelectedDebtorInModal] = useState<DebtorMaintenanceData | null>(null);
    const [search] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const debtorColumns = useMemo(
        () => [
            { key: 'account', label: 'Account', className: 'w-[100px]' },
            { key: 'name', label: 'Name', className: 'flex-1' },
            { key: 'telephone', label: 'Telephone', className: 'w-[120px] hidden md:table-cell' },
            { key: 'cellphone', label: 'Cellphone', className: 'w-[120px] hidden md:table-cell' },
            {
                key: 'balance',
                label: 'Balance',
                className: 'w-[100px] text-right',
                render: (row: DebtorMaintenanceData) => `$${row.balance.toFixed(2)}`,
            },
        ],
        [],
    );

    const filteredDebtors = useMemo(() => {
        const query = appliedSearchQuery.toLowerCase().trim();
        if (!query) return debtors;
        return debtors.filter(
            (item) =>
                item.account.toLowerCase().includes(query) ||
                item.name.toLowerCase().includes(query) ||
                item.cellphone.toLowerCase().includes(query) ||
                item.telephone.toLowerCase().includes(query),
        );
    }, [appliedSearchQuery]);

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

    function onClose() {
        setIsOpen(false);
    }

    useEffect(() => {
        if (isOpen) handleClearSearch();
    }, [isOpen]);

    const handleSelectAndClose = () => {
        if (selectedDebtorInModal) {
            onSelectDebtor(selectedDebtorInModal);
            onClose();
        }
    };

    const handleRemoveDebtor = useCallback(() => {
        onSelectDebtor(null);
    }, []);

    return (
        <>
            <Label
                htmlFor="customer-select"
                className="cursor-pointer text-sm font-medium whitespace-nowrap"
                onClick={() => setIsOpen(true)}
            >
                <UserIcon className="h-6 w-6" />
                Customer:
            </Label>

            <div
                id="customer-select"
                className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus:ring-ring relative flex flex-1 cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => setIsOpen(true)}
            >
                <span className="flex-1 truncate">
                    {selectedDebtor
                        ? `${selectedDebtor.account} ${selectedDebtor.name ? ':' : ''} ${selectedDebtor.name}`
                        : 'None Selected'}
                </span>
                {selectedDebtor ? (
                    <Button
                        variant="ghost"
                        size="icon"
                        className="text-muted-foreground h-6 w-6 hover:text-red-500"
                        onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveDebtor();
                        }}
                    >
                        <XIcon className="ml-2" />
                        <span className="sr-only">Remove Customer</span>
                    </Button>
                ) : (
                    <ChevronDownIcon className="ml-2 h-5 w-5 opacity-50" />
                )}
            </div>

            <Dialog open={isOpen} onOpenChange={setIsOpen}>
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
                                data={filteredDebtors}
                                onRowClick={setSelectedDebtorInModal}
                                selectedRowKey={selectedDebtorInModal?.account}
                                rowKeyExtractor={(row) => row.account}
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
        </>
    );
}
