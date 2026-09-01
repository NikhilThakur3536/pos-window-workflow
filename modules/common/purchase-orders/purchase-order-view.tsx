'use client';

import { useEffect, useState } from 'react';
import moment from 'moment';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { Separator } from '@/components/ui/separator';
import { Printer } from 'lucide-react';
import POItemsEditor from './components/po-items-editor';
import PurchaseOrderStatusDialog from './purchase-order-status-dialog';
import {
    PURCHASE_ORDER_STATUSES,
    PurchaseOrderDetails,
    useGetPurchaseOrderById,
    useGetPurchaseOrderTrace,
    useGeneratePurchaseOrderPdf,
} from '@/api-queries/purchase-orders';

interface PurchaseOrderViewProps {
    orderId: string | null;
    onClose: () => void;
}

const PurchaseOrderView = ({ orderId, onClose }: PurchaseOrderViewProps) => {
    const [isStatusOpen, setIsStatusOpen] = useState(false);

    const {
        data: getRes,
        isLoading,
        refetch,
    } = useGetPurchaseOrderById(orderId || '');

    const traceQuery = useGetPurchaseOrderTrace(orderId || '');

    useEffect(() => {
        if (orderId) {
            refetch();
            traceQuery.refetch();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orderId]);

    const order: PurchaseOrderDetails | undefined = getRes?.data;
    const traceRows = traceQuery?.data?.data || [];

    const generatePdf = useGeneratePurchaseOrderPdf();

    const handleGeneratePdf = async () => {
        if (!orderId) return;
        try {
            const blob = await generatePdf.mutateAsync(orderId);
            const url = URL.createObjectURL(blob);
            window.open(url, '_blank', 'noopener,noreferrer');
        } catch (error) {
            // @ts-ignore
            toast.error(error?.response?.data?.message || 'Failed to generate PDF');
        }
    };

    const items = order?.PurchaseOrderItems || order?.items || order?.orderItems || [];

    return (
        <Dialog open={!!orderId} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[860px]">
                <DialogHeader>
                    <DialogTitle className="font-semibold">Purchase Order Details</DialogTitle>
                </DialogHeader>

                <PageLoader isLoading={isLoading && !order}>
                    {order && (
                        <div className="space-y-3 rounded-md border border-blue-500 bg-gray-100 p-3 text-xs">
                            <div className="flex items-start justify-between">
                                <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                                    <div>
                                        <span className="font-bold">Order No :</span> {order.orderNumber || order.id || 'N/A'}
                                    </div>
                                    <div>
                                        <span className="font-bold">Status :</span>{' '}
                                        <span
                                            className={
                                                order.status === 'CANCELLED'
                                                    ? 'text-red-600'
                                                    : order.status === 'COMPLETED'
                                                      ? 'text-green-600'
                                                      : 'text-blue-600'
                                            }
                                        >
                                            {order.status || 'N/A'}
                                        </span>
                                    </div>
                                    <div>
                                        <span className="font-bold">Supplier :</span> {order.CompanyCreditor?.name || 'N/A'}
                                    </div>
                                    <div>
                                        <span className="font-bold">Expected Delivery :</span>{' '}
                                        {order.expectedDeliveryDate
                                            ? moment(order.expectedDeliveryDate).format('DD MMM, YY')
                                            : 'N/A'}
                                    </div>
                                    <div>
                                        <span className="font-bold">Delivery Cycle :</span> {order.deliveryCycle || 'N/A'}
                                    </div>
                                    <div>
                                        <span className="font-bold">Created :</span>{' '}
                                        {order.createdAt ? moment(order.createdAt).format('DD MMM, YY HH:mm') : 'N/A'}
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 text-xs"
                                        onClick={handleGeneratePdf}
                                        disabled={generatePdf.isPending}
                                    >
                                        <Printer className="h-3.5 w-3.5" /> PDF
                                    </Button>
                                    {order.status !== 'CANCELLED' && order.status !== 'COMPLETED' && (
                                        <Button
                                            size="sm"
                                            className="h-7 text-xs"
                                            onClick={() => setIsStatusOpen(true)}
                                        >
                                            Update Status
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {order.notes && (
                                <div>
                                    <span className="font-bold">Notes :</span> {order.notes}
                                </div>
                            )}
                            {order.qualityNotes && (
                                <div>
                                    <span className="font-bold">Quality Notes :</span> {order.qualityNotes}
                                </div>
                            )}

                            <Separator />

                            <POItemsEditor items={items} onChange={() => {}} readonly showQualityNotes />

                            <Separator />

                            <div>
                                <div className="mb-1 font-bold">Trace</div>
                                {!traceQuery.isLoading && traceRows.length === 0 && (
                                    <div className="text-xs text-muted-foreground">No trace entries.</div>
                                )}
                                <div className="max-h-40 space-y-1 overflow-auto">
                                    {traceRows.map((entry, idx) => (
                                        <div
                                            key={entry.id || idx}
                                            className="flex items-center justify-between border-b border-gray-200 py-1"
                                        >
                                            <div>
                                                <span className="font-semibold">{entry.action || entry.description || 'Action'}</span>
                                                {entry.status && <span className="ml-2 text-blue-600">{entry.status}</span>}
                                            </div>
                                            <div className="text-muted-foreground">
                                                {entry.createdAt ? moment(entry.createdAt).format('DD MMM, YY HH:mm') : ''}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </PageLoader>
            </DialogContent>

            {orderId && order && (
                <PurchaseOrderStatusDialog
                    open={isStatusOpen}
                    onClose={() => setIsStatusOpen(false)}
                    order={order}
                />
            )}
        </Dialog>
    );
};

export default PurchaseOrderView;
