import { AlertCircle } from 'lucide-react';
import { type IqExportProblem, type IqExportProblemDetail } from '@/api-queries/iq-export';
import { cn } from '@/lib/utils';

const isProblemDetail = (problem: IqExportProblem): problem is IqExportProblemDetail =>
    typeof problem === 'object' && problem !== null;

export const IqExportErrorList = ({ errors, className }: { errors: IqExportProblem[]; className?: string }) => {
    if (!errors.length) return null;

    return (
        <div
            role="alert"
            className={cn('rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700', className)}
        >
            <div className="mb-1 flex items-center gap-1 font-semibold">
                <AlertCircle className="size-3.5" />
                Problems
            </div>
            <ul className="ml-4 list-disc space-y-0.5">
                {errors.map((problem, index) => {
                    if (typeof problem === 'string') return <li key={index}>{problem}</li>;

                    const missing = Array.isArray(problem.missing) ? problem.missing.join(', ') : '';
                    const hasDetail =
                        !!problem.invoiceNumber || !!problem.itemId || !!missing || Object.keys(problem).length > 0;

                    return (
                        <li key={index}>
                            {problem.invoiceNumber ? `${problem.invoiceNumber}: ` : ''}
                            {problem.itemId ? `Item ${problem.itemId}` : ''}
                            {missing ? `${problem.itemId ? ' — ' : ''}Missing: ${missing}` : ''}
                            {!hasDetail ? JSON.stringify(problem) : ''}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
};

const STATUS_CLASSES: Record<string, string> = {
    SUCCESS: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    BLOCKED: 'border-amber-200 bg-amber-50 text-amber-700',
    FAILED: 'border-red-200 bg-red-50 text-red-700',
    CHANGED: 'border-blue-200 bg-blue-50 text-blue-700',
};

export const IqExportStatusBadge = ({ status }: { status?: string | null }) => (
    <span
        className={cn(
            'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium',
            STATUS_CLASSES[status ?? ''] ?? 'border-gray-200 bg-gray-50 text-gray-700',
        )}
    >
        {status || '—'}
    </span>
);
