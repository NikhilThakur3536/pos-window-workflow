import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { ChevronDown, X } from 'lucide-react';
import { useState } from 'react';

interface Option {
    value: string;
    label: string;
}

interface SelectPopoverProps {
    title?: string;
    onlyTitle?: string;
    options: Option[];
    selectedValue?: string | null;
    onSelect: (value: any | null) => void;
    wrapperClass?: string;
    selectClass?: string;
    disabled?: boolean;
    mandatoryField?: boolean;
}

export default function SelectPopover({
    title = 'Data',
    onlyTitle,
    options,
    selectedValue,
    onSelect,
    wrapperClass,
    selectClass,
    disabled = false,
    mandatoryField = false,
}: SelectPopoverProps) {
    const [open, setOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const selectedOption = options.find((opt) => opt.value === selectedValue);

    const filteredOptions = options.filter((option) => option.label.toLowerCase().includes(searchQuery.toLowerCase()));

    const handleClear = () => {
        if (!disabled) onSelect('');
    };

    return (
        <div className={cn('relative min-w-[200px]', wrapperClass || '')}>
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        disabled={disabled}
                        variant="outline"
                        className={cn('flex w-full items-center justify-between', selectClass || '')}
                    >
                        <div
                            className={`${selectedOption ? '' : 'text-gray-600'} flex items-center gap-2 overflow-hidden font-normal`}
                        >
                            {selectedOption ? selectedOption.label : onlyTitle || `Select ${title}`}
                        </div>
                        <ChevronDown className={`${!mandatoryField && selectedValue ? 'mr-2' : ''} h-4 w-4`} />
                    </Button>
                </PopoverTrigger>

                {!disabled && (
                    <PopoverContent className="p-0" onWheel={(e) => e.stopPropagation()}>
                        <Command>
                            <CommandInput
                                placeholder={`Search ${title || ''}`}
                                onValueChange={(value) => setSearchQuery(value)}
                            />
                            <CommandList>
                                {filteredOptions.length === 0 ? (
                                    <CommandEmpty>No results found.</CommandEmpty>
                                ) : (
                                    filteredOptions.map((option) => (
                                        <CommandItem
                                            key={option.value}
                                            value={option.label}
                                            onSelect={() => {
                                                onSelect(option.value);
                                                setOpen(false);
                                                setSearchQuery('');
                                            }}
                                            className={selectedValue === option.value ? 'bg-blue-100' : ''}
                                        >
                                            {option.label}
                                        </CommandItem>
                                    ))
                                )}
                            </CommandList>
                        </Command>
                    </PopoverContent>
                )}
            </Popover>

            {!mandatoryField && selectedValue && !disabled && (
                <div className="absolute top-1/2 right-1 -translate-y-1/2 cursor-pointer" onClick={handleClear}>
                    <X className="h-4 w-4 text-red-500 hover:text-red-700" />
                </div>
            )}
        </div>
    );
}
