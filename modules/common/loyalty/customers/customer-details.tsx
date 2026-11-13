import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Pencil, PlusCircle, SlidersHorizontal, Power } from 'lucide-react';
import moment from 'moment';
import { toast } from 'sonner';

import { B2CCustomerDetails, useUpdateB2CCustomer } from '@/api-queries/b2c-customers';
import { CustomerLoyaltyCardDetails, useGetCustomerLoyaltyCards } from '@/api-queries/loyalty/customer-cards';
import { useGetCustomerPurchases } from '@/api-queries/b2c-customers';
import { useGetLoyaltyTransactions, getSignedPoints } from '@/api-queries/loyalty/transactions';
import { describeMembershipRules } from '@/api-queries/loyalty/memberships';
import { useHasLoyaltyPointsAdjust } from '@/api-queries/security';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { hasPermission } from '@/components/permission-guards';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import IssueLoyaltyCardDialog from '../components/issue-loyalty-card-dialog';
import AdjustLoyaltyPointsDialog from '../components/adjust-loyalty-points-dialog';

interface CustomerDetailsProps {
    open: boolean;
    onClose: () => void;
    customer: B2CCustomerDetails | null;
    onEdit: (customer: B2CCustomerDetails) => void;
}

const formatDate = (value?: string | null) => (value ? moment(value).format('DD MMM YYYY') : '—');

export default function CustomerDetails({ open, onClose, customer, onEdit }: CustomerDetailsProps) {
    const [isIssueOpen, setIsIssueOpen] = useState(false);
    const [isAdjustOpen, setIsAdjustOpen] = useState(false);

    const userGroupPermissions = useUsersPermissions();
    const canUpdate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.UPDATE,
    ]);
    const canCreate = hasPermission(userGroupPermissions, SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code, [
        SYSTEM_PERMISSIONS.CREATE,
    ]);
    const { canAdjust } = useHasLoyaltyPointsAdjust();

    const accountQuery = useGetCustomerLoyaltyCards(
        { customerId: customer?.id, limit: 50, offset: 0 },
        { enabled: open && !!customer?.id },
    );
    const purchasesQuery = useGetCustomerPurchases(
        { customerId: customer?.id || '', limit: 25, offset: 0 },
        { enabled: open && !!customer?.id },
    );
    const pointsQuery = useGetLoyaltyTransactions(
        { customerId: customer?.id, limit: 25, offset: 0 },
        { enabled: open && !!customer?.id },
    );

    // A holder has one current account; filter defensively in case the backend list is not
    // scoped by customerId.
    const account: CustomerLoyaltyCardDetails | undefined = useMemo(
        () =>
            (accountQuery?.data?.data?.rows || []).find((row) => !customer?.id || row.customerId === customer.id) ||
            accountQuery?.data?.data?.rows?.[0],
        [accountQuery?.data?.data?.rows, customer?.id],
    );

    const purchases = purchasesQuery?.data?.data?.rows || [];
    const pointsHistory = pointsQuery?.data?.data?.rows || [];
    const currentBalance = Number(account?.availablePoints || 0);

    const { mutate: updateCustomer, isPending: isStatusPending } = useUpdateB2CCustomer();
    const toggleStatus = () => {
        if (!customer) return;
        updateCustomer(
            { id: customer.id, status: customer.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE' },
            {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Customer status update failed');
                        return;
                    }
                    toast.success('Customer status updated');
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Internal Server Error!'),
            },
        );
    };

    if (!customer) return null;

    return (
        <>
            <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[760px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            {customer.name}
                            <Badge
                                className={
                                    customer.status === 'ACTIVE'
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-gray-200 text-gray-700'
                                }
                            >
                                {customer.status === 'ACTIVE' ? 'Active' : 'Inactive'}
                            </Badge>
                        </DialogTitle>
                    </DialogHeader>

                    <div className="grid gap-3">
                        <div className="grid grid-cols-2 gap-3 rounded-md border bg-gray-50 p-3 text-sm">
                            <div>
                                <span className="text-gray-500">Phone: </span>
                                {customer.phone || '—'}
                            </div>
                            <div>
                                <span className="text-gray-500">Email: </span>
                                {customer.email || '—'}
                            </div>
                            <div className="col-span-2">
                                <span className="text-gray-500">Address: </span>
                                {customer.address || '—'}
                            </div>
                        </div>

                        <Card className="shadow-sm">
                            <CardContent className="space-y-2 p-4">
                                <div className="flex items-center justify-between">
                                    <div className="text-sm font-semibold">Loyalty account</div>
                                    <div className="flex gap-2">
                                        {canCreate && (
                                            <Button size="sm" variant="outline" onClick={() => setIsIssueOpen(true)}>
                                                <PlusCircle className="mr-1 h-4 w-4" />
                                                {account ? 'Issue / Replace' : 'Issue Card'}
                                            </Button>
                                        )}
                                        {canAdjust && account && (
                                            <Button size="sm" variant="outline" onClick={() => setIsAdjustOpen(true)}>
                                                <SlidersHorizontal className="mr-1 h-4 w-4" />
                                                Adjust Points
                                            </Button>
                                        )}
                                    </div>
                                </div>

                                {accountQuery.isLoading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : account ? (
                                    <div className="grid grid-cols-2 gap-3 text-sm">
                                        <div>
                                            <span className="text-gray-500">Card: </span>
                                            {account.loyaltyCard?.name} ({account.loyaltyCard?.cardNumber})
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Barcode: </span>
                                            {account.loyaltyCard?.barcode || '—'}
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Membership: </span>
                                            {account.membership?.name} ({account.membership?.code})
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Available points: </span>
                                            <span className="font-semibold">{account.availablePoints}</span>
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Issued: </span>
                                            {formatDate(account.issueDate)}
                                        </div>
                                        <div>
                                            <span className="text-gray-500">Expires: </span>
                                            {formatDate(account.expiryDate)}
                                        </div>
                                        <div className="col-span-2 text-xs text-gray-600">
                                            {describeMembershipRules(account.membership)}
                                        </div>
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">
                                        No loyalty account is assigned. Issue a card to start earning points.
                                    </p>
                                )}
                            </CardContent>
                        </Card>

                        <Tabs defaultValue="purchases">
                            <TabsList>
                                <TabsTrigger value="purchases">Purchase History</TabsTrigger>
                                <TabsTrigger value="points">Points History</TabsTrigger>
                            </TabsList>

                            <TabsContent value="purchases">
                                <div className="max-h-[280px] overflow-y-auto rounded-md border">
                                    <table className="w-full text-sm">
                                        <thead className="sticky top-0 bg-gray-100 text-left text-xs">
                                            <tr>
                                                <th className="p-2">Date</th>
                                                <th className="p-2">Reference</th>
                                                <th className="p-2 text-right">Total</th>
                                                <th className="p-2 text-right">Points</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {purchases.length ? (
                                                purchases.map((purchase, index) => (
                                                    <tr key={purchase.id || index} className="border-t">
                                                        <td className="p-2">
                                                            {formatDate(
                                                                purchase.date ||
                                                                    purchase.createdAt ||
                                                                    (purchase.transactionDate as string),
                                                            )}
                                                        </td>
                                                        <td className="p-2">
                                                            {purchase.invoiceNumber ||
                                                                purchase.documentNumber ||
                                                                (purchase.reference as string) ||
                                                                '—'}
                                                        </td>
                                                        <td className="p-2 text-right">
                                                            {Number(
                                                                purchase.totalAmount ??
                                                                    purchase.totalPrice ??
                                                                    (purchase.amount as number) ??
                                                                    0,
                                                            ).toFixed(2)}
                                                        </td>
                                                        <td className="p-2 text-right">
                                                            {Number(
                                                                purchase.pointsEarned ?? purchase.earnedPoints ?? 0,
                                                            )}
                                                        </td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={4} className="p-4 text-center text-gray-500">
                                                        No purchases recorded.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </TabsContent>

                            <TabsContent value="points">
                                <div className="max-h-[280px] overflow-y-auto rounded-md border">
                                    <table className="w-full text-sm">
                                        <thead className="sticky top-0 bg-gray-100 text-left text-xs">
                                            <tr>
                                                <th className="p-2">Date</th>
                                                <th className="p-2">Type</th>
                                                <th className="p-2 text-right">Points</th>
                                                <th className="p-2">Remarks</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {pointsHistory.length ? (
                                                pointsHistory.map((transaction) => {
                                                    const signed = getSignedPoints(transaction);
                                                    return (
                                                        <tr key={transaction.id} className="border-t">
                                                            <td className="p-2">
                                                                {moment(
                                                                    transaction.transactionDate ||
                                                                        transaction.createdAt,
                                                                ).format('DD MMM YYYY HH:mm')}
                                                            </td>
                                                            <td className="p-2 capitalize">
                                                                {transaction.transactionType}
                                                            </td>
                                                            <td
                                                                className={
                                                                    signed < 0
                                                                        ? 'p-2 text-right font-semibold text-red-600'
                                                                        : 'p-2 text-right font-semibold text-green-700'
                                                                }
                                                            >
                                                                {signed > 0 ? `+${signed}` : signed}
                                                            </td>
                                                            <td className="max-w-[220px] truncate p-2">
                                                                {transaction.remarks || '—'}
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            ) : (
                                                <tr>
                                                    <td colSpan={4} className="p-4 text-center text-gray-500">
                                                        No points activity recorded.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </TabsContent>
                        </Tabs>

                        <div className="flex justify-end gap-2">
                            <Button variant="outline" onClick={onClose}>
                                Close
                            </Button>
                            {canUpdate && (
                                <Button variant="outline" onClick={() => onEdit(customer)}>
                                    <Pencil className="mr-1 h-4 w-4" />
                                    Edit
                                </Button>
                            )}
                            {canUpdate && (
                                <Button
                                    variant="outline"
                                    onClick={toggleStatus}
                                    disabled={isStatusPending}
                                    className={customer.status === 'ACTIVE' ? 'text-red-600' : ''}
                                >
                                    <Power className="mr-1 h-4 w-4" />
                                    {customer.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                                </Button>
                            )}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {canCreate && (
                <IssueLoyaltyCardDialog
                    open={isIssueOpen}
                    onClose={() => setIsIssueOpen(false)}
                    ownerType="CUSTOMER"
                    holderId={customer.id}
                    holderName={customer.name}
                />
            )}

            {canAdjust && account && (
                <AdjustLoyaltyPointsDialog
                    open={isAdjustOpen}
                    onClose={() => setIsAdjustOpen(false)}
                    ownerType="CUSTOMER"
                    accountId={account.id}
                    holderName={customer.name}
                    cardNumber={account.loyaltyCard?.cardNumber}
                    currentBalance={currentBalance}
                />
            )}
        </>
    );
}
