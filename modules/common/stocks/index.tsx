import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StockDialog from '@/modules/common/stocks/stock-dialog';
import { PlusIcon } from 'lucide-react';
import { parseAsBoolean, useQueryState } from 'nuqs';
import { useState } from 'react';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { useGetUserGroupPermissions } from '@/api-queries/user-groups/user-group-permissions';

export default function StocksList() {
    const userGroupPermissions = useGetUserGroupPermissions({})?.data?.data?.rows;
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [action, setAction] = useQueryState('action', parseAsBoolean.withDefault(false));
    const [stockId, setStockId] = useState<string | null>(null);
    const stocksList = useCompanyStockDetailsList({});
    const data = stocksList.data?.data.rows || [];
    const largestPriceListCount = data.reduce((max, item) => Math.max(max, item.CompanyStockPricing?.length || 0), 0);

    const onClosePermissionDenied = () => {
        setIsPermissionDeniedOpen(false);
    };

    return (
        <div className="p-2">
            {action ? (
                <StockDialog open={action} stockId={stockId} setStockId={setStockId} onClose={() => setAction(false)} />
            ) : (
                <>
                    <div className="mb-3 flex justify-end">
                        <Button
                            onClick={() => {
                                if (
                                    hasPermission(userGroupPermissions, SYSTEM_MODULES.STOCK.MAINTENANCE.code, [
                                        SYSTEM_PERMISSIONS.CREATE,
                                    ])
                                ) {
                                    setAction(true);
                                } else {
                                    setIsPermissionDeniedOpen(true);
                                    return;
                                }
                            }}
                            variant="outline"
                            className="h-auto px-6"
                        >
                            <PlusIcon className="h-5 w-5" />
                            <span>Add</span>
                        </Button>
                    </div>

                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[100px]">Code</TableHead>
                                <TableHead>Description</TableHead>
                                {Array.from({ length: largestPriceListCount }).map((_, index) => (
                                    <TableHead key={index} className="text-right">
                                        Price {index + 1}
                                    </TableHead>
                                ))}
                                <TableHead className="text-right">On Hand</TableHead>
                                <TableHead className="text-right">On Hold?</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.map((item) => (
                                <TableRow
                                    key={item.id}
                                    onClick={() => {
                                        if (
                                            hasPermission(userGroupPermissions, SYSTEM_MODULES.STOCK.MAINTENANCE.code, [
                                                SYSTEM_PERMISSIONS.UPDATE,
                                            ])
                                        ) {
                                            setStockId(item.id);
                                            setAction(true);
                                        } else {
                                            setIsPermissionDeniedOpen(true);
                                            return;
                                        }
                                    }}
                                >
                                    <TableCell>{item.itemCode}</TableCell>
                                    <TableCell>{item.description}</TableCell>
                                    {Array.from({ length: largestPriceListCount }).map((_, index) => (
                                        <TableCell key={index} className="text-right">
                                            {item.CompanyStockPricing?.[index]?.priceInclusive}
                                        </TableCell>
                                    ))}
                                    <TableCell className="text-right">0.00</TableCell>
                                    <TableCell className="text-right">{item.itemOnHold ? '✅' : '❌'}</TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </>
            )}

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={onClosePermissionDenied}
                options={{ description: "You don't have access to add/update the stock." }}
            />
        </div>
    );
}
