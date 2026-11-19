import { useCallback, useEffect, useMemo, useState } from 'react';
import SelectPopover from '@/components/select-popover';
import { useGetCustomerLoyaltyCards, type CustomerLoyaltyCardDetails } from '@/api-queries/loyalty/customer-cards';
import { useGetDebtorLoyaltyCards, type DebtorLoyaltyCardDetails } from '@/api-queries/loyalty/debtor-cards';

const PAGE_SIZE = 25;

export type LoyaltyCardHolderType = 'CUSTOMER' | 'DEBTOR';

/** `Holder name (card number)` — enough to tell two cards for the same holder apart. */
export const customerLoyaltyCardLabel = (card: Pick<CustomerLoyaltyCardDetails, 'customer' | 'loyaltyCard'>) => {
    const holder = card.customer?.name || 'Unknown customer';
    const cardNumber = card.loyaltyCard?.cardNumber;
    return cardNumber ? `${holder} (${cardNumber})` : holder;
};

export const debtorLoyaltyCardLabel = (card: Pick<DebtorLoyaltyCardDetails, 'CompanyDebtor' | 'loyaltyCard'>) => {
    const holder = card.CompanyDebtor?.name || 'Unknown debtor';
    const cardNumber = card.loyaltyCard?.cardNumber;
    return cardNumber ? `${holder} (${cardNumber})` : holder;
};

interface LoyaltyCardSelectProps {
    /** Selected loyalty card account `id` (the value sent as `customerLoyaltyCardId` / `debtorLoyaltyCardId`). */
    value?: string;
    onChange: (id: string) => void;
    disabled?: boolean;
    enabled?: boolean;
}

/**
 * Customer loyalty card dropdown backed by /api/company/loyalty/customerLoyaltyCard/all
 * with server-side search and "Load more" pagination. The account `id` is the only value
 * exposed to the caller.
 */
export const CustomerLoyaltyCardSelect = ({ value, onChange, disabled, enabled = true }: LoyaltyCardSelectProps) => {
    const [search, setSearch] = useState('');
    const [offset, setOffset] = useState(0);
    const [loaded, setLoaded] = useState<CustomerLoyaltyCardDetails[]>([]);
    const [selectedCache, setSelectedCache] = useState<CustomerLoyaltyCardDetails | undefined>();

    const query = useGetCustomerLoyaltyCards({ search, limit: PAGE_SIZE, offset }, { enabled });
    const rows = query.data?.data?.rows;
    const count = query.data?.data?.count ?? 0;

    // Accumulate pages; reset happens in handleSearch.
    useEffect(() => {
        if (!rows) return;
        setLoaded((prev) => {
            if (offset === 0) return rows;
            const seen = new Set(prev.map((card) => card.id));
            return [...prev, ...rows.filter((card) => !seen.has(card.id))];
        });
    }, [rows, offset]);

    const handleSearch = useCallback((text: string) => {
        setSearch(text);
        setOffset(0);
        setLoaded([]);
    }, []);

    const options = useMemo(() => {
        const list = [...loaded];
        // Keep the chosen card visible even when a search hides it.
        if (selectedCache && value === selectedCache.id && !list.some((card) => card.id === selectedCache.id)) {
            list.unshift(selectedCache);
        }
        return list.map((card) => ({ value: card.id, label: customerLoyaltyCardLabel(card) }));
    }, [loaded, selectedCache, value]);

    return (
        <SelectPopover
            title="customer card"
            onlyTitle="All customer cards"
            selectedValue={value || ''}
            options={options}
            disabled={disabled}
            onSearch={handleSearch}
            isSearching={query.isFetching}
            hasMore={loaded.length < count}
            onLoadMore={() => setOffset(loaded.length)}
            onSelect={(id) => {
                const card = loaded.find((row) => row.id === id) ?? (selectedCache?.id === id ? selectedCache : undefined);
                setSelectedCache(card);
                onChange(id ? String(id) : '');
            }}
        />
    );
};

/**
 * Debtor loyalty card dropdown backed by /api/company/loyalty/debtorLoyaltyCard/all
 * with server-side search and "Load more" pagination. The account `id` is the only value
 * exposed to the caller.
 */
export const DebtorLoyaltyCardSelect = ({ value, onChange, disabled, enabled = true }: LoyaltyCardSelectProps) => {
    const [search, setSearch] = useState('');
    const [offset, setOffset] = useState(0);
    const [loaded, setLoaded] = useState<DebtorLoyaltyCardDetails[]>([]);
    const [selectedCache, setSelectedCache] = useState<DebtorLoyaltyCardDetails | undefined>();

    const query = useGetDebtorLoyaltyCards({ search, limit: PAGE_SIZE, offset }, { enabled });
    const rows = query.data?.data?.rows;
    const count = query.data?.data?.count ?? 0;

    useEffect(() => {
        if (!rows) return;
        setLoaded((prev) => {
            if (offset === 0) return rows;
            const seen = new Set(prev.map((card) => card.id));
            return [...prev, ...rows.filter((card) => !seen.has(card.id))];
        });
    }, [rows, offset]);

    const handleSearch = useCallback((text: string) => {
        setSearch(text);
        setOffset(0);
        setLoaded([]);
    }, []);

    const options = useMemo(() => {
        const list = [...loaded];
        if (selectedCache && value === selectedCache.id && !list.some((card) => card.id === selectedCache.id)) {
            list.unshift(selectedCache);
        }
        return list.map((card) => ({ value: card.id, label: debtorLoyaltyCardLabel(card) }));
    }, [loaded, selectedCache, value]);

    return (
        <SelectPopover
            title="debtor card"
            onlyTitle="All debtor cards"
            selectedValue={value || ''}
            options={options}
            disabled={disabled}
            onSearch={handleSearch}
            isSearching={query.isFetching}
            hasMore={loaded.length < count}
            onLoadMore={() => setOffset(loaded.length)}
            onSelect={(id) => {
                const card = loaded.find((row) => row.id === id) ?? (selectedCache?.id === id ? selectedCache : undefined);
                setSelectedCache(card);
                onChange(id ? String(id) : '');
            }}
        />
    );
};
