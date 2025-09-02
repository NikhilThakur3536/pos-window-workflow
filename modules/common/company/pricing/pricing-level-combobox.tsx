import { useCompanyStockPricingLevelList } from '@/api-queries/company/stock-level';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import PricingLevelDialog from '@/modules/common/company/pricing/pricing-level-dialog';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

interface PricingLevelComboboxProps {
    id?: string | null;
    setId: (id: string | null) => void;
}

export function PricingLevelCombobox({ id, setId }: PricingLevelComboboxProps) {
    const [open, setOpen] = useState(false);
    const [showDialog, setShowDialog] = useState(false);
    const [search, setSearch] = useState('');
    const { data, isLoading, isError } = useCompanyStockPricingLevelList({});
    const levels = data?.data || [];

    const filteredLevels = search
        ? levels.filter((level) => level.name.toLowerCase().includes(search.toLowerCase()))
        : levels;

    const selectedLevel = useMemo(() => (id ? levels.find((level) => level.id === id) : null), [levels, id]);

    const noMatch = search && !filteredLevels.length && !isLoading && !isError;

    return (
        <>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
                        {isLoading
                            ? 'Loading...'
                            : isError
                              ? 'Error loading levels'
                              : selectedLevel
                                ? selectedLevel.name
                                : 'Select pricing level...'}
                        <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                    <Command>
                        <CommandInput
                            placeholder="Search Pricing Level..."
                            className="h-9"
                            value={search}
                            onValueChange={setSearch}
                        />
                        <CommandList>
                            <CommandEmpty>
                                {isLoading ? (
                                    'Loading...'
                                ) : isError ? (
                                    'Failed to load users'
                                ) : noMatch ? (
                                    <div className="flex flex-col gap-2 px-4">
                                        <span>No Users found.</span>
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            className="w-full px-2 py-1 text-xs"
                                            onClick={() => {
                                                setShowDialog(true);
                                            }}
                                        >
                                            Add as new Pricing type
                                        </Button>
                                    </div>
                                ) : (
                                    'No Pricing Type found.'
                                )}
                            </CommandEmpty>
                            <CommandGroup>
                                {filteredLevels.map((level) => (
                                    <CommandItem
                                        key={level.id}
                                        value={level.name}
                                        onSelect={() => {
                                            setId(level.id === id ? null : level.id);
                                            setOpen(false);
                                        }}
                                    >
                                        <div>
                                            <p>{level.name}</p>
                                        </div>
                                        <CheckIcon
                                            className={cn('ml-auto', id === level.id ? 'opacity-100' : 'opacity-0')}
                                        />
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
            {showDialog && (
                <PricingLevelDialog
                    open={showDialog}
                    onSuccess={(data) => {
                        setId(data.data.id);
                    }}
                    level={search}
                    onOpenChange={(value) => {
                        setShowDialog(value);
                        setOpen(false);
                        setSearch('');
                    }}
                />
            )}
        </>
    );
}

export default PricingLevelCombobox;
