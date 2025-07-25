import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import React from 'react';

interface ColumnChipsProps {
    items: string[];
    maxVisibleChips?: number;
}

export const ColumnChips: React.FC<ColumnChipsProps> = ({ items, maxVisibleChips = 3 }) => {
    if (!items?.length) {
        return <span className="text-gray-500">N/A</span>;
    }

    const visibleItems = items.slice(0, maxVisibleChips);
    const remainingCount = items.length - maxVisibleChips;
    const hasMoreItems = remainingCount > 0;

    return (
        <div className="flex flex-wrap gap-2">
            {visibleItems.map((item, index) => (
                <span
                    key={`visible-${index}`}
                    className="inline-flex items-center rounded-full w-max bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800"
                >
                    {item}
                </span>
            ))}

            {hasMoreItems && (
                <HoverCard>
                    <HoverCardTrigger>
                        <span className="inline-flex cursor-pointer items-center rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-800 hover:bg-gray-200">
                            +{remainingCount}
                        </span>
                    </HoverCardTrigger>
                    <HoverCardContent className="w-80 p-4">
                        <div className="flex flex-wrap gap-2">
                            {items.map((item, index) => (
                                <span
                                    key={`hover-${index}`}
                                    className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800"
                                >
                                    {item}
                                </span>
                            ))}
                        </div>
                    </HoverCardContent>
                </HoverCard>
            )}
        </div>
    );
};
