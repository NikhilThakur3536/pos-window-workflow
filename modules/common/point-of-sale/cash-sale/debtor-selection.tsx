import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { ListOnlyTable } from '@/components/list-only-table';
import { type DebtorMaintenanceData } from '../../debtors/maintenance';
import { listData as debtors } from '../../debtors/maintenance';

interface DebtorSelectionProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectDebtor: (debtor: DebtorMaintenanceData) => void;
}

export function DebtorSelection({ isOpen, onClose, onSelectDebtor }: DebtorSelectionProps) {
    const [selectedDebtorInModal, setSelectedDebtorInModal] = useState<DebtorMaintenanceData | null>(null);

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

    const handleSelectAndClose = () => {
        if (selectedDebtorInModal) {
            onSelectDebtor(selectedDebtorInModal);
            onClose();
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="mb-4 p-4 pb-0">
                    <DialogTitle>Select Customer (Debtor)</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-hidden px-4">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable
                            columns={debtorColumns}
                            data={debtors}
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
    );
}
