import React, { useState, useMemo, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { useCompanyStockPricingList } from '@/api-queries/company/stock-pricing';
import { CartItemPricingType } from '@/api-queries/point-of-sale';
import { useAuthUser } from '@/stores/auth-user.store';

interface PriceLevelDialogProps {
    companyStockDetailId: string;
    isOpen: boolean;
    onClose: () => void;
    onSelectPriceLevel: (priceLevel: CartItemPricingType) => void;
}

export function PriceLevelDialog({ isOpen, onClose, onSelectPriceLevel, companyStockDetailId }: PriceLevelDialogProps) {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const priceLevels = useCompanyStockPricingList(companyStockDetailId)?.data?.rows?.[0]?.pricingTypes;

    const [selectedPriceLevel, setSelectedPriceLevel] = useState<CartItemPricingType | null>(null);
    const [search] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const dataColumns = useMemo(
        () => [
            {
                key: 'idNumber',
                label: 'ID',
                className: '!hidden md:table-cell',
                render: (row: CartItemPricingType) => row.id || '--',
            },
            {
                key: 'name',
                label: 'Name',
                className: 'text-left',
                render: (row: CartItemPricingType) => (row.type.name ? `${row.type.name}` : '--'),
            },
            {
                key: 'priceExclusive',
                label: 'Price (Exc.)',
                className: 'text-right',
                render: (row: CartItemPricingType) =>
                    row.priceInclusive ? `${currencySymbol} ${row.priceExclusive}` : '--',
            },
            {
                key: 'priceInclusive',
                label: 'Price (Inc.)',
                className: 'text-right',
                render: (row: CartItemPricingType) =>
                    row.priceInclusive ? `${currencySymbol} ${row.priceInclusive}` : '--',
            },
        ],
        [],
    );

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
                        data={priceLevels || []}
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
