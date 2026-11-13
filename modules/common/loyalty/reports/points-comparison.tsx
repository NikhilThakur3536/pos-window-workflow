import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { PageLoader } from '@/components/custom-components/PageLoader';
import TableDateFilter from '@/components/table/table-date-filter';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { buildReportDateParams, type FilterProps, useGetReports } from '@/api-queries/loyalty/reports';
import { HandCoins, Gift, Scale } from 'lucide-react';

/**
 * Points comparison: total earned versus total redeemed for a period. The comparison is a
 * whole-period aggregate returned by the backend, not a sum of the currently visible page.
 */
export default function PointsComparison() {
    const initialFilters = { fromDate: '', toDate: '' };
    const { filters, setFilters, appliedFilters, handleFilters, clearFilters, showClearButton } = useTableFilters<
        FilterProps & { fromDate: string; toDate: string }
    >(initialFilters);

    const dateParams = buildReportDateParams(appliedFilters?.fromDate, appliedFilters?.toDate);
    const query = useGetReports({
        reportUrl: 'pointsComparison',
        label: 'POINTS_COMPARISON',
        payload: dateParams,
    });

    const rows = query?.data?.data?.rows || [];
    const earn = Number(rows.find((row) => row.type === 'EARN')?.totalPoints || 0);
    const redeem = Number(rows.find((row) => row.type === 'REDEEM')?.totalPoints || 0);
    const difference = earn - redeem;
    const errorMessage = (query?.error as any)?.response?.data?.message || (query?.error as any)?.message;

    return (
        <PageLoader isLoading={query.isLoading}>
            <div className="space-y-4 p-3">
                <Card className="shadow-sm">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base">Points Comparison</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap items-center gap-3">
                        <TableDateFilter filters={filters} setFilters={setFilters} />
                        <Button onClick={() => handleFilters(filters)}>Apply</Button>
                        {showClearButton && (
                            <Button variant="outline" onClick={clearFilters}>
                                Clear
                            </Button>
                        )}
                    </CardContent>
                </Card>

                {errorMessage && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                        {errorMessage}
                    </div>
                )}

                <div className="grid gap-3 md:grid-cols-3">
                    <Card className="shadow-sm">
                        <CardContent className="flex items-center gap-3 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                                <HandCoins className="h-5 w-5 text-green-600" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-gray-500">Total Earned</p>
                                <p className="text-xl font-bold text-green-700">{earn} points</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="shadow-sm">
                        <CardContent className="flex items-center gap-3 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
                                <Gift className="h-5 w-5 text-red-600" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-gray-500">Total Redeemed</p>
                                <p className="text-xl font-bold text-red-700">{redeem} points</p>
                            </div>
                        </CardContent>
                    </Card>

                    <Card className="shadow-sm">
                        <CardContent className="flex items-center gap-3 p-4">
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                                <Scale className="h-5 w-5 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-gray-500">Net Movement</p>
                                <p
                                    className={
                                        difference < 0
                                            ? 'text-xl font-bold text-red-700'
                                            : 'text-xl font-bold text-blue-700'
                                    }
                                >
                                    {difference > 0 ? `+${difference}` : difference} points
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <div className="overflow-hidden rounded-md border">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-100 text-left text-xs">
                            <tr>
                                <th className="p-2">Type</th>
                                <th className="p-2 text-right">Total Points</th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.length ? (
                                rows.map((row) => (
                                    <tr key={row.type} className="border-t">
                                        <td className="p-2 capitalize">{row.type}</td>
                                        <td className="p-2 text-right font-semibold">{row.totalPoints}</td>
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={2} className="p-4 text-center text-gray-500">
                                        No points activity for the selected period.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <p className="text-xs text-gray-500">
                    The summary and export are limited to 10,000 transactions. If the backend reports that the limit was
                    exceeded, choose a shorter period.
                </p>
            </div>
        </PageLoader>
    );
}
