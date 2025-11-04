import { useCompanyStockPricingTypeList } from '@/api-queries/company/stock-pricing-type';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import PricingTypeDialog from '@/modules/common/company/pricing/pricing-type-dialog';
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react';
import { useMemo, useState } from 'react';

type PricingTypeComboboxProps = {
    id?: string | null;
    setId: (id: string | null) => void;
};

export default function PricingTypeCombobox({ id, setId }: PricingTypeComboboxProps) {
    const [open, setOpen] = useState(false);
    const [showDialog, setShowDialog] = useState(false);
    const [search, setSearch] = useState('');
    const pricingTypes = useCompanyStockPricingTypeList({});
    const pricingTypesList = pricingTypes.data?.data || [];

    const filterPricingTypes = search
        ? pricingTypesList.filter((type) => type.name.toLowerCase().includes(search.toLowerCase()))
        : pricingTypesList;

    const selectedType = useMemo(
        () => (id ? filterPricingTypes.find((type) => type.id === id) : null),
        [pricingTypes, id],
    );

    const noMatch = search && !filterPricingTypes.length && !pricingTypes.isLoading && !pricingTypes.isError;

    return (
        <>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
                        {pricingTypes.isLoading
                            ? 'Loading...'
                            : pricingTypes.isError
                              ? 'Error loading pricing types'
                              : selectedType
                                ? selectedType.name
                                : 'Select pricing type...'}
                        <ChevronsUpDownIcon className="opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-full p-0">
                    <Command>
                        <CommandInput
                            placeholder="Search Pricing Type..."
                            className="h-9"
                            value={search}
                            onValueChange={setSearch}
                        />
                        <CommandList>
                            <CommandEmpty>
                                {pricingTypes.isLoading ? (
                                    'Loading...'
                                ) : pricingTypes.isError ? (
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
                                {filterPricingTypes.map((type) => (
                                    <CommandItem
                                        key={type.id}
                                        value={type.name}
                                        onSelect={() => {
                                            setId(type.id === id ? null : type.id);
                                            setOpen(false);
                                        }}
                                    >
                                        <div>
                                            <p>{type.name}</p>
                                        </div>
                                        <CheckIcon
                                            className={cn('ml-auto', id === type.id ? 'opacity-100' : 'opacity-0')}
                                        />
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>

            {showDialog && (
                <PricingTypeDialog
                    open={showDialog}
                    onSucces={(data) => {
                        setId(data.data.id);
                    }}
                    type={search}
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
