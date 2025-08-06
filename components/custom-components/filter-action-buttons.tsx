import React from 'react';
import { Button } from '../ui/button';
import { SearchIcon, XIcon } from 'lucide-react';

interface FilterActionButtonProps {
    showClearButton: boolean;
    onApplyFilters: () => void;
    onClearClick: () => void;
}

const FilterActionButtons = ({ showClearButton, onClearClick, onApplyFilters }: FilterActionButtonProps) => {
    return (
        <>
            <Button type="button" onClick={onApplyFilters} size="icon">
                <SearchIcon className="h-4 w-4" />
            </Button>

            {showClearButton ? (
                <Button type="button" onClick={onClearClick} variant="outline" size="icon">
                    <XIcon className="h-4 w-4" />
                </Button>
            ) : null}
        </>
    );
};

export default FilterActionButtons;
