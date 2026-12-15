import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { money, plain, dateTime, RecordColumn, RecordTable } from './record-table';
import { AMOUNT_KEYS, asBlock, asRows, COUNT_KEYS, num, pick, QUANTITY_KEYS, VAT_KEYS } from './values';

// The blocks shared by the X-Report, the day-close preview and a closed day's snapshot.
// Each section renders only when the response carries it, so older responses (and older
// closed days) still display without empty boxes.

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
    return (
        <Card className="border border-gray-200 bg-white shadow-sm">
            <CardHeader className="border-b pb-3">
                <CardTitle className="text-base font-semibold text-gray-800">{title}</CardTitle>
                {note ? <p className="text-xs text-gray-500">{note}</p> : null}
            </CardHeader>
            <CardContent className="pt-4">{children}</CardContent>
        </Card>
    );
}

const DOCUMENT_LISTS: { key: string; label: string }[] = [
    { key: 'postedVoids', label: 'Posted Voids' },
    { key: 'cashRefunds', label: 'Cash Refunds' },
    { key: 'cashSales', label: 'Cash Sales' },
    { key: 'accountSales', label: 'Account Sales' },
    { key: 'creditNotes', label: 'Credit Notes' },
    { key: 'debtorReceipts', label: 'Debtor Receipts' },
    { key: 'debtorCashRefunds', label: 'Debtor Cash Refunds' },
    { key: 'unpaidCartVoids', label: 'Unpaid Cart Voids (info)' },
];

function DocumentLists({ lists, currencySymbol }: { lists: unknown; currencySymbol: string }) {
    const [active, setActive] = useState(DOCUMENT_LISTS[0].key);
    const columns: RecordColumn[] = [
        {
            label: 'Number',
            render: (r) => plain(pick(r, 'number', 'documentNumber', 'invoiceNumber', 'refundNumber', 'receiptNumber')),
        },
        { label: 'Date', render: (r) => dateTime(pick(r, 'date', 'documentDate', 'createdAt')) },
        { label: 'Amount', numeric: true, render: (r) => money(currencySymbol, pick(r, ...AMOUNT_KEYS)) },
        { label: 'VAT', numeric: true, render: (r) => money(currencySymbol, pick(r, ...VAT_KEYS)) },
        { label: 'Qty', numeric: true, render: (r) => plain(pick(r, ...QUANTITY_KEYS)) },
        { label: 'Terminal', render: (r) => plain(pick(r, 'terminal', 'terminalName', 'terminalId')) },
        { label: 'Till', render: (r) => plain(pick(r, 'till', 'tillName', 'tillNumber')) },
        { label: 'Done by', render: (r) => plain(pick(r, 'createdBy', 'addedByUser', 'addedBy', 'createdById')) },
        { label: 'Reason', render: (r) => plain(pick(r, 'reason', 'refundReason')) },
        { label: 'Refund method', render: (r) => plain(pick(r, 'refundMethod')) },
    ];

    return (
        <Section title="Documents">
            <div className="mb-3 flex flex-wrap gap-2">
                {DOCUMENT_LISTS.map((list) => (
                    <button
                        key={list.key}
                        type="button"
                        onClick={() => setActive(list.key)}
                        className={`rounded-md border px-2 py-1 text-xs ${
                            active === list.key ? 'border-blue-600 bg-blue-50 text-blue-700' : 'bg-white text-gray-600'
                        }`}
                    >
                        {list.label} ({asRows(asBlock(lists)?.[list.key]).length})
                    </button>
                ))}
            </div>
            <RecordTable columns={columns} rows={asRows(asBlock(lists)?.[active])} />
        </Section>
    );
}

export default function SalesCloseSections({ data, currencySymbol }: { data: unknown; currencySymbol: string }) {
    const sales = asBlock(pick(data, 'salesSection'));
    const reversals = asBlock(pick(data, 'reversalsSection'));
    const collections = asBlock(pick(data, 'collectionsSection'));
    const info = asBlock(pick(data, 'infoSection'));
    const documentLists = asBlock(pick(data, 'documentLists'));
    const vatRows = asRows(pick(data, 'vatByRate'));
    const net = pick(data, 'netSalesAfterReversals');

    const cash = (value: unknown) => money(currencySymbol, value);

    const summaryColumns = (withQuantity: boolean): RecordColumn[] => [
        { label: 'Type', render: (r) => plain(r.label) },
        { label: 'Count', numeric: true, render: (r) => plain(pick(r.values, ...COUNT_KEYS)) },
        ...(withQuantity
            ? [
                  {
                      label: 'Quantity',
                      numeric: true,
                      render: (r) => plain(pick(r.values, ...QUANTITY_KEYS)),
                  } as RecordColumn,
              ]
            : []),
        { label: 'Amount', numeric: true, render: (r) => cash(pick(r.values, ...AMOUNT_KEYS)) },
        { label: 'VAT', numeric: true, render: (r) => cash(pick(r.values, ...VAT_KEYS)) },
    ];

    const salesTotals = pick(sales, 'totals', 'total', 'overall') ?? {
        count: pick(sales, 'totalCount', 'count'),
        quantity: pick(sales, 'totalQuantity', 'quantity'),
        amount: pick(sales, 'totalAmount', 'amount'),
        vat: pick(sales, 'totalVat', 'totalVAT', 'totalTax', 'vat'),
    };

    // A figure that may arrive as a plain number or as { count, amount }.
    const figure = (value: unknown) => {
        if (!asBlock(value)) return cash(value);
        const count = pick(value, ...COUNT_KEYS);
        return `${cash(pick(value, ...AMOUNT_KEYS))}${count === undefined ? '' : ` (${count})`}`;
    };

    const infoLine = (label: string, value: unknown) => {
        if (value === undefined) return null;
        const count = Array.isArray(value) ? value.length : (num(value) ?? pick(value, ...COUNT_KEYS));
        const amount = pick(value, ...AMOUNT_KEYS);
        return (
            <div className="flex justify-between border-b py-1 last:border-0">
                <span>{label}</span>
                <span>
                    {plain(count)}
                    {amount === undefined ? '' : ` · ${cash(amount)}`}
                </span>
            </div>
        );
    };

    return (
        <>
            {sales ? (
                <Section title="Sales">
                    <RecordTable
                        columns={summaryColumns(true)}
                        rows={[
                            { label: 'Cash Sales (Retail)', values: sales.cashSales },
                            { label: 'Account Sales (DC)', values: sales.accountSales },
                            { label: 'Total', values: salesTotals },
                        ]}
                    />
                </Section>
            ) : null}

            {reversals ? (
                <Section title="Reversals">
                    <RecordTable
                        columns={summaryColumns(false)}
                        rows={[
                            { label: 'Posted Voids', values: reversals.postedVoids },
                            { label: 'Cash Refunds', values: reversals.cashRefunds },
                            { label: 'Credit Notes (reduce debtor balance, not drawer cash)', values: reversals.creditNotes },
                        ]}
                    />
                </Section>
            ) : null}

            {net !== undefined ? (
                <Card className="flex flex-row items-center justify-between border border-gray-200 bg-white p-4 shadow-sm">
                    <span className="font-semibold text-gray-800">Net Sales After Reversals</span>
                    <span className="text-xl font-bold">{figure(net)}</span>
                </Card>
            ) : null}

            {collections ? (
                <Section title="Collections">
                    <RecordTable
                        rows={asRows(collections.tenders)}
                        columns={[
                            {
                                label: 'Tender',
                                render: (r) => plain(pick(r, 'tenderName', 'tender', 'tenderType', 'name', 'tenderTypeId')),
                            },
                            { label: 'Cash Sales', numeric: true, render: (r) => cash(r.cashSaleAmount) },
                            { label: 'Account Sales', numeric: true, render: (r) => cash(r.accountSaleAmount) },
                            { label: 'Debtor Receipts', numeric: true, render: (r) => cash(r.debtorReceiptAmount) },
                            { label: 'Refunds Paid', numeric: true, render: (r) => cash(r.refundPaidOut) },
                            { label: 'Voids Paid', numeric: true, render: (r) => cash(r.voidPaidOut) },
                            { label: 'Net', numeric: true, render: (r) => cash(r.netAmount) },
                        ]}
                    />
                    <div className="mt-3 space-y-1 text-sm">
                        <div className="flex justify-between border-b py-1">
                            <span>Debtor Receipts</span>
                            <span>{figure(collections.debtorReceipts)}</span>
                        </div>
                        <div className="flex justify-between border-b py-1">
                            <span>Debtor Cash Refunds</span>
                            <span>{figure(collections.debtorCashRefunds)}</span>
                        </div>
                        <div className="flex justify-between py-1">
                            <span>Void payouts, tender unknown (split-tender sales)</span>
                            <span>{figure(collections.voidPayoutsTenderUnknown)}</span>
                        </div>
                    </div>
                </Section>
            ) : null}

            {vatRows.length ? (
                <Section title="VAT by Rate">
                    <RecordTable
                        rows={vatRows}
                        columns={[
                            {
                                label: 'Rate',
                                render: (r) => {
                                    const rate = plain(pick(r, 'rate', 'taxRate', 'vatRate', 'taxPercent'));
                                    return rate === '—' || rate.includes('%') ? rate : `${rate}%`;
                                },
                            },
                            {
                                label: 'Sales Taxable',
                                numeric: true,
                                render: (r) =>
                                    cash(pick(r, 'salesTaxable', 'salesTaxableAmount', 'taxableSales', 'sales.taxable')),
                            },
                            {
                                label: 'Sales VAT',
                                numeric: true,
                                render: (r) => cash(pick(r, 'salesVat', 'salesVatAmount', 'salesTax', 'sales.vat')),
                            },
                            {
                                label: 'Reversal Taxable',
                                numeric: true,
                                render: (r) =>
                                    cash(
                                        pick(
                                            r,
                                            'reversalTaxable',
                                            'reversalTaxableAmount',
                                            'reversalsTaxable',
                                            'reversals.taxable',
                                        ),
                                    ),
                            },
                            {
                                label: 'Reversal VAT',
                                numeric: true,
                                render: (r) =>
                                    cash(
                                        pick(r, 'reversalVat', 'reversalVatAmount', 'reversalsVat', 'reversals.vat'),
                                    ),
                            },
                            {
                                label: 'Net VAT',
                                numeric: true,
                                render: (r) => cash(pick(r, 'netVat', 'netVatAmount', 'netTax')),
                            },
                        ]}
                    />
                </Section>
            ) : null}

            {documentLists ? <DocumentLists lists={documentLists} currencySymbol={currencySymbol} /> : null}

            {info ? (
                <div className="rounded-md border border-dashed bg-gray-50 p-4 text-sm text-gray-500">
                    <div className="font-semibold">Information only — not included in any total above</div>
                    <div className="mt-2">
                        {infoLine('Carts voided before payment', info.unpaidCartVoids)}
                        {infoLine('Suspended sales', info.suspendedSales)}
                        {infoLine(
                            'Older suspended sales with no terminal',
                            pick(info, 'unassignedSuspendedSales.documentCount') ?? info.unassignedSuspendedSales,
                        )}
                        {infoLine('Documents with no terminal', info.unassignedDocuments)}
                        {infoLine('Documents with unresolved warehouse', info.warehouseUnresolved)}
                    </div>
                </div>
            ) : null}
        </>
    );
}
