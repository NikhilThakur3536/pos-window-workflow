import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card';
import { cn } from '@/lib/utils';
import React from 'react';

interface ColumnChipsProps {
    items: string[];
    maxVisibleChips?: number;
    chipClassName?: string;
}

export const ColumnChips: React.FC<ColumnChipsProps> = ({ items, maxVisibleChips = 3, chipClassName }) => {
    if (!items?.length) return <span className="text-gray-500">N/A</span>;

    const visibleItems = items.slice(0, maxVisibleChips);
    const remainingCount = items.length - maxVisibleChips;

    return (
        <div className="flex flex-wrap gap-2">
            <HoverCard>
                <HoverCardTrigger className="flex">
                    {visibleItems.map((item, index) => (
                        <Chip key={`visible-${index}`} className={cn('p-2 size-6', chipClassName)}>
                            {item.slice(0, 1)}
                        </Chip>
                    ))}
                    <Chip className="p-2 size-6 bg-muted">+{remainingCount}</Chip>
                </HoverCardTrigger>
                <HoverCardContent className="w-80 p-2">
                    <div className="flex flex-wrap gap-2">
                        {items.map((item, index) => (
                            <Chip key={`visible-${index}`} className="w-fit size-auto aspect-auto px-3 py-1">
                                {item}
                            </Chip>
                        ))}
                    </div>
                </HoverCardContent>
            </HoverCard>
        </div>
    );
};

type ChipProps = {
    children: React.ReactNode;
} & React.HTMLAttributes<HTMLSpanElement>;

function Chip({ children, className, ...props }: ChipProps) {
    return (
        <span
            {...props}
            className={cn(
                'flex items-center justify-center aspect-square size-5 rounded-full  text-sm font-medium',
                'bg-blue-100 text-blue-800',
                className,
            )}
        >
            {children}
        </span>
    );
}
