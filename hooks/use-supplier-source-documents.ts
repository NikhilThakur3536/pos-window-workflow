import { useGetPurchaseOrderList } from '@/api-queries/purchase-orders';
import { useGetGoodsReceivingList } from '@/api-queries/goods-receiving';
import { useGetSupplierInvoiceList } from '@/api-queries/supplier-invoices';

// Source documents a supplier movement can point at. `sourceType` is free text on the
// backend, so these values are only the ones the POS offers.
export const SOURCE_DOCUMENT_TYPES = [
    { value: 'GRV', label: 'GRV' },
    { value: 'SUPPLIER_INVOICE', label: 'Supplier Invoice' },
    { value: 'PURCHASE_ORDER', label: 'Purchase Order' },
] as const;

export type SourceDocumentType = (typeof SOURCE_DOCUMENT_TYPES)[number]['value'];

export interface SourceDocumentOption {
    id: string;
    number: string;
}

interface Params {
    type: SourceDocumentType | '';
    /** Empty means company-wide: documents of every supplier are listed. */
    supplierId?: string | null;
    search?: string;
    enabled?: boolean;
}

// Lists the first 20 documents of the chosen type (optionally for one supplier). Only the
// query matching `type` is sent.
export function useSupplierSourceDocuments({ type, supplierId, search, enabled = true }: Params) {
    const params = {
        limit: 20,
        offset: 0,
        ...(supplierId ? { companyCreditorId: supplierId } : {}),
        ...(search ? { search } : {}),
    };
    const poQuery = useGetPurchaseOrderList(params, { enabled: enabled && type === 'PURCHASE_ORDER' });
    const grvQuery = useGetGoodsReceivingList(params, { enabled: enabled && type === 'GRV' });
    const invoiceQuery = useGetSupplierInvoiceList(params, { enabled: enabled && type === 'SUPPLIER_INVOICE' });

    const options: SourceDocumentOption[] =
        type === 'PURCHASE_ORDER'
            ? (poQuery.data?.data || []).map((d) => ({ id: d.id, number: d.poNumber || d.orderNumber || '—' }))
            : type === 'GRV'
              ? (grvQuery.data?.data?.rows || []).map((d) => ({ id: d.id, number: d.invoiceNumber || '—' }))
              : type === 'SUPPLIER_INVOICE'
                ? (invoiceQuery.data?.data || []).map((d) => ({ id: d.id, number: d.invoiceNumber || '—' }))
                : [];
    const isFetching =
        type === 'PURCHASE_ORDER'
            ? poQuery.isFetching
            : type === 'GRV'
              ? grvQuery.isFetching
              : type === 'SUPPLIER_INVOICE'
                ? invoiceQuery.isFetching
                : false;

    return { options, isFetching };
}
