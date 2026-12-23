import { useState } from 'react';
import { AccountingConnection, getAccountingError } from '@/api-queries/accounting-integration';
import {
    MAPPING_PAGE_SIZE,
    Row,
    listOf,
    pickText,
    useGetEnabledMappings,
} from '@/api-queries/accounting-integration/reconciliation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { LoadError } from './shared';

/** A connection picked for the reconciliation screens. */
export type SelectedConnection = AccountingConnection;

export const todayUtc = () => new Date().toISOString().slice(0, 10);

const STATUS_STYLES: Record<string, string> = {
    MATCHED: 'bg-green-100 text-green-800',
    MISMATCH: 'bg-red-100 text-red-800',
    ACK_MISMATCH: 'bg-red-100 text-red-800',
    MISSING_IN_ACCOUNTING: 'bg-red-100 text-red-800',
    SOURCE_CONFLICT: 'bg-red-100 text-red-800',
    RESPONSE_CONFLICT: 'bg-red-100 text-red-800',
    LOCAL_CONFLICT: 'bg-red-100 text-red-800',
    INVALID_RESPONSE: 'bg-red-100 text-red-800',
    WAITING: 'bg-amber-100 text-amber-800',
    ACK_PENDING: 'bg-amber-100 text-amber-800',
    UNAVAILABLE: 'bg-orange-100 text-orange-800',
};

export const STATUS_HELP: Record<string, string> = {
    MATCHED: 'Details match',
    MISMATCH: 'Differences found',
    WAITING: 'Delivery pending or transactions held',
    ACK_PENDING: 'Accounting posted, POS confirmation pending',
    MISSING_IN_ACCOUNTING: 'Confirmed POS document missing in Accounting',
    ACK_MISMATCH: 'Posting details differ',
    UNAVAILABLE: 'Accounting connection issue',
    INVALID_RESPONSE: 'Invalid Accounting response',
    LOCAL_CONFLICT: 'POS transaction or allocation issue',
    SOURCE_CONFLICT: 'POS source or connection mismatch',
    RESPONSE_CONFLICT: 'Accounting response scope mismatch',
};

export function StatusBadge({ status }: { status: string }) {
    if (!status) return <span>—</span>;
    return (
        <Badge variant="secondary" className={STATUS_STYLES[status]} title={STATUS_HELP[status]}>
            {status.replace(/_/g, ' ')}
        </Badge>
    );
}

export function Pager({
    page,
    canPrevious,
    canNext,
    onPrevious,
    onNext,
}: {
    page?: number;
    canPrevious: boolean;
    canNext: boolean;
    onPrevious: () => void;
    onNext: () => void;
}) {
    if (!canPrevious && !canNext) return null;
    return (
        <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="outline" size="sm" disabled={!canPrevious} onClick={onPrevious}>
                Previous
            </Button>
            {page !== undefined && <span className="text-muted-foreground text-sm">Page {page}</span>}
            <Button type="button" variant="outline" size="sm" disabled={!canNext} onClick={onNext}>
                Next
            </Button>
        </div>
    );
}

export const mappingLabel = (mapping: Row) => {
    const debtor = [pickText(mapping, 'debtorCode'), pickText(mapping, 'debtorName')].filter(Boolean).join(' - ');
    const customer = pickText(mapping, 'accountingCustomerName', 'accountingCustomerId');
    return `${debtor || `Debtor ${pickText(mapping, 'companyDebtorId').slice(0, 8)}`} → ${customer}`;
};

export function MappingSelect({
    connectionId,
    value,
    onChange,
    allowAll = false,
    disabled = false,
}: {
    connectionId: string;
    value: Row | null;
    onChange: (mapping: Row | null) => void;
    allowAll?: boolean;
    disabled?: boolean;
}) {
    const [offset, setOffset] = useState(0);
    const query = useGetEnabledMappings(connectionId, offset);
    const rows = listOf(query.data);
    // Keep the chosen mapping selectable while paging through the others.
    const options = value && !rows.some((row) => row.id === value.id) ? [value, ...rows] : rows;

    return (
        <div className="space-y-1">
            <Label>Mapped Customer</Label>
            <div className="flex flex-wrap items-center gap-2">
                <Select
                    value={value ? String(value.id) : allowAll ? 'ALL' : ''}
                    onValueChange={(id) => onChange(options.find((row) => String(row.id) === id) ?? null)}
                    disabled={disabled}
                >
                    <SelectTrigger className="w-80">
                        <SelectValue placeholder={query.isLoading ? 'Loading…' : 'Select customer'} />
                    </SelectTrigger>
                    <SelectContent>
                        {allowAll && <SelectItem value="ALL">All customers</SelectItem>}
                        {options.map((row) => (
                            <SelectItem key={String(row.id)} value={String(row.id)}>
                                {mappingLabel(row)}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
                <Pager
                    canPrevious={offset > 0}
                    canNext={rows.length === MAPPING_PAGE_SIZE}
                    onPrevious={() => setOffset(offset - MAPPING_PAGE_SIZE)}
                    onNext={() => setOffset(offset + MAPPING_PAGE_SIZE)}
                />
            </div>
            {query.data !== undefined && !options.length && (
                <p className="text-muted-foreground text-xs">No mapped customers. Add one under Setup first.</p>
            )}
            {query.error && <LoadError message={getAccountingError(query.error)} onRetry={() => query.refetch()} />}
        </div>
    );
}
