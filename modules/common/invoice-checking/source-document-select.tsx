import { useEffect, useMemo, useState } from 'react';
import { Label } from '@/components/ui/label';
import SelectPopover from '@/components/select-popover';
import { useGetGoodsReceivingList } from '@/api-queries/goods-receiving';
import { useGetPurchaseOrderList } from '@/api-queries/purchase-orders';
import { useGetCompanyDebtorOrderList } from '@/api-queries/company-debtor-orders';

const PAGE_SIZE = 20;

interface SourceDocumentOption {
    value: string;
    label: string;
}

// The backend catalogue (invoiceChecking/source-options) decides which types the
// current login can check, and every one of them has a real list endpoint:
//
//   GRV / GOODS_RECEIVING -> POST /api/company/creditorGoodsReceivingOrder/all
//   PURCHASE_ORDER        -> POST /api/company/purchaseOrder/list
//   SALE_ORDER            -> POST /api/company/companyDebtorOrder/all
//
// The codes are the API values. There is no SALES_ORDER alias here: the picker both
// displays and submits whatever code the catalogue returned.
export const SOURCE_DOCUMENT_LIST_TYPES = ['GRV', 'GOODS_RECEIVING', 'PURCHASE_ORDER', 'SALE_ORDER'] as const;

export const hasSourceDocumentList = (type?: string) =>
    !!type && (SOURCE_DOCUMENT_LIST_TYPES as readonly string[]).includes(type);

interface SourceDocumentSelectProps {
    sourceDocumentType: string;
    companyDebtorId?: string;
    companyCreditorId?: string;
    disabled?: boolean;
    value?: string;
    onSelect: (option: { id: string; number?: string } | null) => void;
}

const SourceDocumentSelect = ({
    sourceDocumentType,
    companyDebtorId,
    companyCreditorId,
    disabled,
    value,
    onSelect,
}: SourceDocumentSelectProps) => {
    const [limit, setLimit] = useState(PAGE_SIZE);
    const [search, setSearch] = useState('');

    const isListed = hasSourceDocumentList(sourceDocumentType);
    const isPurchaseOrder = sourceDocumentType === 'PURCHASE_ORDER';
    const isSalesOrder = sourceDocumentType === 'SALE_ORDER';
    const isGoodsReceiving = sourceDocumentType === 'GRV' || sourceDocumentType === 'GOODS_RECEIVING';

    // Only the selected type's list API is fetched. The other two stay disabled so
    // switching the dropdown never calls an unrelated endpoint.
    const grvQuery = useGetGoodsReceivingList(
        {
            limit,
            offset: 0,
            status: 'ACTIVE',
            ...(companyCreditorId ? { companyCreditorId } : {}),
            ...(search ? { search } : {}),
        },
        { enabled: isGoodsReceiving },
    );
    const poQuery = useGetPurchaseOrderList(
        {
            limit,
            offset: 0,
            ...(search ? { search } : {}),
            ...(companyCreditorId ? { companyCreditorId } : {}),
        },
        { enabled: isPurchaseOrder },
    );
    const cdoQuery = useGetCompanyDebtorOrderList(
        {
            limit,
            offset: 0,
            ...(companyDebtorId ? { companyDebtorId } : {}),
        },
        { enabled: isSalesOrder },
    );

    const activeQuery = isPurchaseOrder ? poQuery : isSalesOrder ? cdoQuery : grvQuery;

    // A new type or scope starts the paging again.
    useEffect(() => {
        setLimit(PAGE_SIZE);
        setSearch('');
    }, [sourceDocumentType, companyDebtorId, companyCreditorId]);

    // Each source keeps its own response shape: purchaseOrder/list returns a flat array
    // with `total`, while the GRV and company debtor order lists return { count, rows }.
    const { rows, count } = useMemo<{ rows: Record<string, any>[]; count: number }>(() => {
        if (!isListed) return { rows: [], count: 0 };
        if (isPurchaseOrder) {
            const res = poQuery.data;
            const list = Array.isArray(res?.data) ? res.data : (res?.data as { rows?: unknown[] } | undefined)?.rows;
            const safeList = Array.isArray(list) ? list : [];
            return {
                rows: safeList as unknown as Record<string, any>[],
                count: res?.total ?? safeList.length,
            };
        }
        const page = (isSalesOrder ? cdoQuery.data : grvQuery.data)?.data;
        return { rows: (page?.rows || []) as Record<string, any>[], count: page?.count ?? 0 };
    }, [isListed, isPurchaseOrder, isSalesOrder, poQuery.data, cdoQuery.data, grvQuery.data]);

    const options = useMemo<SourceDocumentOption[]>(() => {
        if (isPurchaseOrder) {
            return rows.map((r) => ({
                value: r.id,
                label: `${r.orderNumber || r.poNumber || r.id}${r.status ? ` — ${r.status}` : ''}`,
            }));
        }
        if (isSalesOrder) {
            return rows.map((r) => ({
                value: r.id,
                label: `${r.clientDocumentId || r.id}${r.lifecycleStatus ? ` — ${r.lifecycleStatus}` : ''}`,
            }));
        }
        return rows.map((r) => ({
            value: r.id,
            label: `${r.orderNumber || r.supplierInvoiceNumber || r.id}${r.grvDate ? ` — ${r.grvDate}` : ''}`,
        }));
    }, [rows, isPurchaseOrder, isSalesOrder]);

    const numberOf = (id: string) => options.find((o) => o.value === id)?.label?.split(' — ')[0];

    if (!isListed) return null;

    return (
        <div>
            <Label className="text-sm font-medium">Source Document</Label>
            <div className="mt-1">
                <SelectPopover
                    title="source document"
                    onlyTitle="Select document"
                    selectedValue={value || null}
                    // options are already filtered server side; the popover also filters
                    // locally, so keep the label in sync with the last fetched page
                    options={options}
                    onSelect={(v) => {
                        const id = String(v || '');
                        onSelect(id ? { id, number: numberOf(id) } : null);
                    }}
                    selectClass="w-full"
                    disabled={disabled || activeQuery?.isLoading}
                    isSearching={activeQuery?.isFetching}
                    hasMore={options.length < count}
                    onLoadMore={() => setLimit((prev) => prev + PAGE_SIZE)}
                    onSearch={(term) => {
                        setSearch(term);
                        setLimit(PAGE_SIZE);
                    }}
                />
            </div>
        </div>
    );
};

export default SourceDocumentSelect;
