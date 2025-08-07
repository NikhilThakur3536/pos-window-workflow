import { useState, useMemo, useEffect, useCallback, Dispatch, SetStateAction } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { RepresentativeDataType } from '../cash-sales-types';
import { REPRESENTATIVE_LIST as repsList } from '../cash-sales-dummy-data';
import { useQueryState } from 'nuqs';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { XIcon } from 'lucide-react';
import { Label } from '@/components/ui/label';

interface RepSelectionProps {
    selectedRep: RepresentativeDataType | null;
    onSelectRep: Dispatch<SetStateAction<RepresentativeDataType | null>>;
}

export function RepSelection({ selectedRep, onSelectRep }: RepSelectionProps) {
    const [isOpen, setIsOpen] = useState(false);

    const [selectedRepInModal, setSelectedRepInModal] = useState<RepresentativeDataType | null>(null);
    const [search] = useQueryState('search', { defaultValue: '' });
    const [searchQuery, setSearchQuery] = useState(search);
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const dataColumns = useMemo(
        () => [
            { key: 'name', label: 'Name', className: 'w-[100px]' },
            { key: 'repCode', label: 'Representative Code', className: 'flex-1' },
        ],
        [],
    );

    const filteredReps = useMemo(() => {
        const query = appliedSearchQuery.toLowerCase().trim();
        if (!query) return repsList;
        return repsList.filter(
            (item) => item.repCode.toLowerCase().includes(query) || item.name.toLowerCase().includes(query),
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
        if (selectedRepInModal) {
            onSelectRep(selectedRepInModal);
            onClose();
        }
    };

    const handleRemoveRep = useCallback(() => {
        onSelectRep(null);
    }, []);

    return (
        <>
            <div className="relative flex items-center gap-2">
                <Label htmlFor="rep" className="w-24 text-right">
                    Rep:
                </Label>
                <Input
                    id="rep"
                    value={selectedRep ? `${selectedRep?.name} - ${selectedRep?.repCode}` : ''}
                    readOnly
                    onClick={() => setIsOpen(true)}
                    className="flex-1 cursor-pointer"
                />

                {selectedRep && (
                    <XIcon
                        onClick={() => onSelectRep(null)}
                        className="absolute top-1/2 right-1 h-4 w-4 -translate-y-1/2 cursor-pointer text-red-500"
                    />
                )}
            </div>

            <Dialog open={isOpen} onOpenChange={setIsOpen}>
                <DialogContent className="flex w-[50vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                    <DialogHeader className="mb-4 p-4 pb-0">
                        <DialogTitle>Select Representative</DialogTitle>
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
                            data={filteredReps}
                            onRowClick={setSelectedRepInModal}
                            selectedRowKey={selectedRepInModal?.id}
                            rowKeyExtractor={(row) => row.id}
                        />
                    </div>

                    <DialogFooter className="flex justify-between p-4">
                        <Button variant="outline" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button onClick={handleSelectAndClose} disabled={!selectedRepInModal}>
                            Select Representative
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
