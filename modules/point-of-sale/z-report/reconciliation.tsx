import { Badge } from '@/components/ui/badge';
import { RecordTable } from '@/modules/common/report-sections/record-table';
import { asBlock, Block, text } from '@/modules/common/report-sections/values';

const STATUS_STYLES: Record<string, string> = {
    PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
    RECONCILED: 'border-green-200 bg-green-50 text-green-700',
    MISMATCH: 'border-red-200 bg-red-50 text-red-700',
};

// Older closes (and closes still on the till) have no status, and show nothing.
export function ReconciliationBadge({ status }: { status?: string | null }) {
    if (!status) return null;
    return (
        <Badge variant="outline" className={STATUS_STYLES[status] || ''}>
            {status}
        </Badge>
    );
}

const DIFFERENCE_GROUPS = [
    { key: 'missing', label: 'Missing' },
    { key: 'changed', label: 'Changed' },
    { key: 'extra', label: 'Extra' },
    { key: 'tenderDifferences', label: 'Tender differences' },
    { key: 'vatDifferences', label: 'VAT differences' },
];

export function ReconciliationDetails({ details }: { details: unknown }) {
    const block = asBlock(details);
    const groups = DIFFERENCE_GROUPS.map((group) => {
        const value = block?.[group.key];
        const rows: Block[] = Array.isArray(value) ? value.map((item) => asBlock(item) ?? { value: item }) : [];
        return { ...group, rows };
    }).filter((group) => group.rows.length);

    if (!groups.length) return null;

    return (
        <div className="space-y-2">
            {groups.map((group) => {
                const keys = [...new Set(group.rows.flatMap((row) => Object.keys(row)))];
                return (
                    <details key={group.key} className="rounded-md border border-red-200 p-2">
                        <summary className="cursor-pointer text-sm font-semibold text-red-700">
                            {group.label} ({group.rows.length})
                        </summary>
                        <div className="mt-2">
                            <RecordTable
                                rows={group.rows}
                                columns={keys.map((key) => ({
                                    label: key,
                                    render: (row: Block) =>
                                        row[key] && typeof row[key] === 'object'
                                            ? JSON.stringify(row[key])
                                            : text(row[key]) || String(row[key] ?? '—'),
                                }))}
                            />
                        </div>
                    </details>
                );
            })}
        </div>
    );
}
