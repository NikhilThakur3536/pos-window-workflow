'use client';

import MultiSelectPopover from '@/components/multi-select-popover';
import SelectPopover from '@/components/select-popover';
import { ColumnChips } from '@/components/table/column-chips';
import TableDateFilter from '@/components/table/date-filter';

export default function ShowcasePage() {
    return (
        <div className="flex p-5 flex-col gap-4 max-w-5xl mx-auto">
            <ColumnChips items={['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5']} />
            <TableDateFilter
                setClearDate={console.log}
                clearDate={false}
                from="2023-01-01"
                to="2023-01-31"
                onRangeChange={(range) => console.log(range)}
                onClear={() => console.log('clear')}
            />
            <MultiSelectPopover
                title="Select Items"
                options={[
                    { value: '1', label: 'Item 1' },
                    { value: '2', label: 'Item 2' },
                    { value: '3', label: 'Item 3' },
                    { value: '4', label: 'Item 4' },
                    { value: '5', label: 'Item 5' },
                    { value: '6', label: 'Item 6' },
                    { value: '7', label: 'Item 7' },
                    { value: '8', label: 'Item 8' },
                ]}
                selectedValue={['1', '2', '3']}
                onSelect={(value) => console.log(value)}
            />
            <SelectPopover
                title="Select Item"
                options={[
                    { value: '1', label: 'Item 1' },
                    { value: '2', label: 'Item 2' },
                    { value: '3', label: 'Item 3' },
                    { value: '4', label: 'Item 4' },
                    { value: '5', label: 'Item 5' },
                    { value: '6', label: 'Item 6' },
                    { value: '7', label: 'Item 7' },
                    { value: '8', label: 'Item 8' },
                ]}
                selectedValue="1"
                onSelect={(value) => console.log(value)}
            />
        </div>
    );
}
