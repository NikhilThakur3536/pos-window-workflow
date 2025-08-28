import { cn } from '@/lib/utils';
import { ReactNode } from 'react';

interface PageLoaderProps {
    color?: 'primary' | 'secondary' | 'muted';
    isLoading: boolean;
    children?: ReactNode;
}

export function PageLoader({ color = 'primary', isLoading, children }: PageLoaderProps) {
    return isLoading ? (
        <div className={'bg-background/80 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm'}>
            <div className="flex items-center space-x-2">
                {[0, 1, 2].map((index) => (
                    <div
                        key={index}
                        className={cn(
                            'h-3 w-3 animate-bounce rounded-full',
                            color === 'primary' && 'bg-primary',
                            color === 'secondary' && 'bg-secondary',
                            color === 'muted' && 'bg-muted-foreground',
                        )}
                        style={{
                            animationDelay: `${index * 0.1}s`,
                            animationDuration: '0.6s',
                        }}
                    />
                ))}
            </div>
            <span className="sr-only">Loading</span>
        </div>
    ) : (
        children
    );
}
