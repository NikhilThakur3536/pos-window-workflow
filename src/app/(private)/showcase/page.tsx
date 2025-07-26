'use client';

import MultiSelectPopover from '@/components/multi-select-popover';
import SelectPopover from '@/components/select-popover';
import { ColumnChips } from '@/components/table/column-chips';
import TableDateFilter from '@/components/table/date-filter';
import { useState } from 'react';

const columnChips = ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'];

const selectOptions = [
    { value: '1', label: 'Item 1' },
    { value: '2', label: 'Item 2' },
    { value: '3', label: 'Item 3' },
    { value: '4', label: 'Item 4' },
    { value: '5', label: 'Item 5' },
    { value: '6', label: 'Item 6' },
    { value: '7', label: 'Item 7' },
    { value: '8', label: 'Item 8' },
];

export default function ShowcasePage() {
    const [clearDate, setClearDate] = useState(false);
    const [selectedValue, setSelectedValue] = useState({
        from: '2023-01-01',
        to: '2023-01-31',
    });
    const [multiSelectValue, setMultiSelectValue] = useState<string[]>([]);
    const [selectvalue, setSelectvalue] = useState<string | null>(null);

    return (
        <div className="flex p-5 flex-col gap-4 max-w-5xl mx-auto">
            <ColumnChips items={columnChips} />
            <TableDateFilter
                setClearDate={setClearDate}
                clearDate={clearDate}
                from={selectedValue.from}
                to={selectedValue.to}
                onRangeChange={setSelectedValue}
                onClear={() => setSelectedValue({ from: '', to: '' })}
            />
            <MultiSelectPopover
                title="Select Items"
                options={selectOptions}
                selectedValue={multiSelectValue}
                onSelect={setMultiSelectValue}
            />
            <SelectPopover
                title="Select Item"
                options={selectOptions}
                selectedValue={selectvalue}
                onSelect={setSelectvalue}
            />
        </div>
    );
}
