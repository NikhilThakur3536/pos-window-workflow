import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { PriceLevelDataType } from '../cash-sales/cash-sales-types';
import { PRICE_LEVELS_LIST as priceLevels } from '../../../dummy-data/cash-sales-dummy-data';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';

interface PriceLevelDialogProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectPriceLevel: (priceLevel: PriceLevelDataType) => void;
}

export function PriceLevelDialog({ isOpen, onClose, onSelectPriceLevel }: PriceLevelDialogProps) {
    const [selectedPriceLevel, setSelectedPriceLevel] = useState<PriceLevelDataType | null>(null);
    const [search] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const dataColumns = useMemo(
        () => [
            { key: 'code', label: 'Code', className: 'w-[100px]' },
            { key: 'name', label: 'Name', className: 'flex-1' },
        ],
        [],
    );

    const filteredPriceLevel = useMemo(() => {
        const query = appliedSearchQuery.toLowerCase().trim();
        if (!query) return priceLevels;
        return priceLevels.filter(
            (item) => item.code.toLowerCase().includes(query) || item.name.toLowerCase().includes(query),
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

    const handleSelectAndClose = () => {
        if (selectedPriceLevel) {
            onSelectPriceLevel(selectedPriceLevel);
            onClose();
        }
    };

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedPriceLevel(null);
        }
    }, [isOpen]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex w-[50vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="mb-4 p-4 pb-0">
                    <DialogTitle>Select Price Level</DialogTitle>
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
                        data={filteredPriceLevel}
                        onRowClick={setSelectedPriceLevel}
                        selectedRowKey={selectedPriceLevel?.id}
                        rowKeyExtractor={(row) => row.id}
                    />
                </div>

                <DialogFooter className="flex justify-between p-4">
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSelectAndClose} disabled={!selectedPriceLevel}>
                        Select Price Level
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
