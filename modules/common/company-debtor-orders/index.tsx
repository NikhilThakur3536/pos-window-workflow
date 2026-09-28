'use client';

import { useEffect, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Orders from './orders';
import Configuration from './configuration';
import DeliverySchedule from './delivery-schedule';
import DispatchReceipt from './dispatch-receipt';
import StockBatchAllocation from './stock-batch-allocation';
import AislePicklist from './aisle-picklist';
import PickedOrders from './picked-orders';
import { useRouter } from 'next/router';

export type CompanyDebtorOrdersTab =
    | 'orders'
    | 'setup'
    | 'delivery-schedule'
    | 'dispatch-receipt'
    | 'stock-batch-allocation'
    | 'aisle-picklist'
    | 'picked-orders';

const CompanyDebtorOrders = ({ initialTab }: { initialTab?: CompanyDebtorOrdersTab }) => {
    const router = useRouter();
    const [tab, setTab] = useState<CompanyDebtorOrdersTab>(initialTab || 'orders');

    useEffect(() => {
        if (initialTab) setTab(initialTab);
    }, [initialTab]);

    const selectTab = (value: string) => {
        setTab(value as CompanyDebtorOrdersTab);
        const base = '/processing/company-debtor-orders';
        router.replace(
            value === 'setup'
                ? `${base}/setup`
                : value === 'delivery-schedule'
                  ? `${base}/delivery-schedule`
                  : value === 'dispatch-receipt'
                    ? `${base}/dispatch-receipt`
                    : value === 'stock-batch-allocation'
                      ? `${base}/stock-batch-allocation`
                      : value === 'aisle-picklist'
                        ? `${base}/aisle-picklist`
                        : base,
            undefined,
            { shallow: true },
        );
    };

    return (
        <div className="m-6 space-y-3">
            <Tabs value={tab} onValueChange={selectTab}>
                <TabsList className="flex w-max flex-wrap h-auto">
                    <TabsTrigger value="orders">Company Debtor Orders</TabsTrigger>
                    <TabsTrigger value="setup">Company Debtor Order Setup</TabsTrigger>
                    <TabsTrigger value="delivery-schedule">Delivery Schedule</TabsTrigger>
                    <TabsTrigger value="dispatch-receipt">Dispatch & Receipt</TabsTrigger>
                    <TabsTrigger value="stock-batch-allocation">Stock Batch Allocation</TabsTrigger>
                    <TabsTrigger value="aisle-picklist">Aisle Picklist</TabsTrigger>
                    <TabsTrigger value="picked-orders">Picked Orders</TabsTrigger>
                </TabsList>
                <TabsContent value="orders">
                    <Orders />
                </TabsContent>
                <TabsContent value="setup">
                    <Configuration />
                </TabsContent>
                <TabsContent value="delivery-schedule">
                    <DeliverySchedule />
                </TabsContent>
                <TabsContent value="dispatch-receipt">
                    <DispatchReceipt />
                </TabsContent>
                <TabsContent value="stock-batch-allocation">
                    <StockBatchAllocation />
                </TabsContent>
                <TabsContent value="aisle-picklist">
                    <AislePicklist />
                </TabsContent>
                <TabsContent value="picked-orders">
                    <PickedOrders />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default CompanyDebtorOrders;
