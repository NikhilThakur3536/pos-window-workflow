import React, { Dispatch, SetStateAction, useEffect, useMemo, useState } from 'react';
import { SuspendedSales } from '../cash-sales-types';
import { Button } from '@/components/ui/button';
import { MinusCircleIcon, Play } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import moment from 'moment';

interface SuspendedCashSalesProps {
    suspendedSales: SuspendedSales[];
    setSuspendedSales: Dispatch<SetStateAction<SuspendedSales[]>>;
    onResumption: (sale: SuspendedSales) => void;
}

const SuspendedCashSales = ({ suspendedSales, setSuspendedSales, onResumption }: SuspendedCashSalesProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [selectedSale, setSelectedSale] = useState<SuspendedSales | null>(null);

    const [search] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const dataColumns = useMemo(
        () => [
            { key: 'name', label: 'Name' },
            { key: 'phone', label: 'Phone Number' },
            {
                key: 'id',
                label: 'Suspended At',
                render: (row: SuspendedSales) => moment(row.id).format('YYYY-MM-DD HH:mm'),
            },
        ],
        [],
    );

    const filteredSales = useMemo(() => {
        const query = appliedSearchQuery.toLowerCase().trim();
        if (!query) return suspendedSales;
        return suspendedSales.filter((item) => {
            const { name, phone } = item;
            return name.toLowerCase().includes(query) || phone.toLowerCase().includes(query);
        });
    }, [appliedSearchQuery, suspendedSales]);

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
        if (selectedSale) {
            onResumption(selectedSale);
            setIsOpen(false);
        }
    };

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedSale(null);
        }
    }, [isOpen]);

    function onClose() {
        handleClearSearch();
        setSelectedSale(null);
        setIsOpen(false);
    }

    function handleRemoveSuspendedSale() {
        if (selectedSale?.id) {
            setSuspendedSales((prev) => prev.filter((data) => data?.id !== selectedSale?.id));
            setSearchQuery('');
            setAppliedSearchQuery('');
            setSelectedSale(null);
        }
    }

    return (
        <>
            <Button className="bg-red-500 text-white hover:bg-red-600" onClick={() => setIsOpen(true)}>
                <Play />
                Resume Suspended Sale
            </Button>

            <Dialog open={isOpen} onOpenChange={onClose}>
                <DialogContent className="flex w-[50vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                    <DialogHeader className="mb-4 p-4 pb-0">
                        <DialogTitle>Select Sale</DialogTitle>
                        <div className="mt-2 flex items-center gap-2">
                            <Input
                                placeholder="Search by name or code"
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

                    <div className="overflow-y-auto px-4">
                        <ListOnlyTable
                            columns={dataColumns}
                            data={filteredSales}
                            onRowClick={setSelectedSale}
                            selectedRowKey={selectedSale?.id}
                            rowKeyExtractor={(row) => row.id}
                        />
                    </div>

                    <DialogFooter className="flex justify-between p-4">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>

                        <Button variant="destructive" onClick={handleRemoveSuspendedSale} disabled={!selectedSale}>
                            <MinusCircleIcon /> Remove Sale
                        </Button>

                        <Button onClick={handleSelectAndClose} disabled={!selectedSale}>
                            <Play /> Resume Sale
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
};

export default SuspendedCashSales;
