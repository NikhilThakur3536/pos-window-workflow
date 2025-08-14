import { Button } from '@/components/ui/button';
import { RowSelectionState } from '@tanstack/react-table';

interface SelectionStatusProps<T> {
    rowSelection: RowSelectionState;
    onClearSelection: () => void;
    className?: string;
}

export function SelectionStatus<T>({
    rowSelection,
    onClearSelection,
    className = '',
}: SelectionStatusProps<T>) {
    const selectedCount = Object.keys(rowSelection).length;

    if (selectedCount === 0) {
        return null;
    }

    return (
        <div className={`mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md ${className}`}>
            <div className="flex items-center justify-between">
                <p className="text-blue-800 font-medium">
                    {selectedCount} row(s) selected
                </p>
                <div className="flex gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onClearSelection}
                        className="text-blue-600 hover:text-blue-800 hover:bg-blue-100"
                    >
                        Clear Selection
                    </Button>
                    
                </div>
            </div>
        </div>
    );
}
