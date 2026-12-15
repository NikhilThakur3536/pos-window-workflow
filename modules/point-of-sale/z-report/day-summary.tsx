import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import SalesCloseSections from '@/modules/common/report-sections/sales-close-sections';
import { money, plain } from '@/modules/common/report-sections/record-table';
import { asRows, pick } from '@/modules/common/report-sections/values';

// One trading day, from a preview (open day) or from a close's zReportSnapshot (closed day).
export default function DaySummary({ data, currencySymbol }: { data: unknown; currencySymbol: string }) {
    const cash = (...keys: string[]) => money(currencySymbol, pick(data, ...keys));

    const stats = [
        { label: 'Gross Sales', value: cash('sales.totalAmount', 'grossSales') },
        { label: 'Refunds', value: cash('refunds.totalAmount', 'refunds') },
        { label: 'Voids', value: cash('voids.totalAmount', 'voidAmount') },
        { label: 'Net Sales', value: cash('netSalesAmount', 'netSales') },
        { label: 'Quantity', value: plain(pick(data, 'sales.totalQuantity')) },
        { label: 'Transactions', value: plain(pick(data, 'sales.documentCount', 'transactionCount')) },
    ];

    const cashUpRows = [
        { label: 'Count', value: plain(pick(data, 'cashUp.count')) },
        { label: 'Expected Cash', value: cash('cashUp.expectedCash') },
        { label: 'Declared Cash', value: cash('cashUp.declaredCash') },
        { label: 'Variance', value: cash('cashUp.variance', 'cashVariance') },
        { label: 'Cash paid out on voids', value: cash('cashUp.cashVoidPaidOut') },
        { label: 'Void payouts, tender unknown', value: cash('cashUp.voidPayoutsTenderUnknown') },
    ];

    const tenders = asRows(pick(data, 'tenders'));

    return (
        <div className="space-y-3">
            <Card className="grid gap-2 p-4 md:grid-cols-3 lg:grid-cols-6">
                {stats.map((stat) => (
                    <div key={stat.label}>
                        <div className="text-xs font-medium text-gray-600">{stat.label}</div>
                        <div className="text-lg font-bold">{stat.value}</div>
                    </div>
                ))}
            </Card>

            <div className="grid gap-4 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-semibold">Cash Up</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm">
                        {cashUpRows.map((row) => (
                            <div key={row.label} className="flex justify-between border-b py-1 last:border-0">
                                <span>{row.label}</span>
                                <span className="font-semibold">{row.value}</span>
                            </div>
                        ))}
                    </CardContent>
                </Card>

                {tenders.length ? (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm font-semibold">Tenders</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm">
                            {tenders.map((row, index) => (
                                <div key={index} className="flex justify-between border-b py-1 last:border-0">
                                    <span>{plain(pick(row, 'tenderName', 'tenderType', 'name'))}</span>
                                    <span className="font-semibold">
                                        {money(currencySymbol, pick(row, 'amount', 'netAmount'))}
                                    </span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                ) : null}
            </div>

            <SalesCloseSections data={data} currencySymbol={currencySymbol} />
        </div>
    );
}
