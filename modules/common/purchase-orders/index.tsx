'use client';

import { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import PurchaseOrdersTab from './purchase-orders-tab';
import PurchaseRequestsTab from './purchase-requests-tab';
import SupplierQuotationsTab from './supplier-quotations-tab';
import SupplierInvoicesTab from './supplier-invoices-tab';

const PURCHASE_TAB = 'purchase-orders';
const REQUEST_TAB = 'purchase-requests';
const QUOTATION_TAB = 'supplier-quotations';
const INVOICE_TAB = 'supplier-invoices';

const PurchaseOrders = () => {
    const [activeTab, setActiveTab] = useState(PURCHASE_TAB);
    const [quotationPurchaseRequestId, setQuotationPurchaseRequestId] = useState<string | null>(null);

    const openQuotationsForRequest = (purchaseRequestId: string) => {
        setQuotationPurchaseRequestId(purchaseRequestId);
        setActiveTab(QUOTATION_TAB);
    };

    return (
        <div className="space-y-2 p-3">
            <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value)}>
                <TabsList>
                    <TabsTrigger value={PURCHASE_TAB}>Purchase Orders</TabsTrigger>
                    <TabsTrigger value={REQUEST_TAB}>Purchase Requests</TabsTrigger>
                    <TabsTrigger value={QUOTATION_TAB}>Supplier Quotations</TabsTrigger>
                    <TabsTrigger value={INVOICE_TAB}>Supplier Invoices</TabsTrigger>
                </TabsList>

                <TabsContent value={PURCHASE_TAB}>
                    <PurchaseOrdersTab />
                </TabsContent>

                <TabsContent value={REQUEST_TAB}>
                    <PurchaseRequestsTab openSupplierQuotationsTab={openQuotationsForRequest} />
                </TabsContent>

                <TabsContent value={QUOTATION_TAB}>
                    <SupplierQuotationsTab key={quotationPurchaseRequestId || 'all'} purchaseRequestId={quotationPurchaseRequestId} />
                </TabsContent>

                <TabsContent value={INVOICE_TAB}>
                    <SupplierInvoicesTab />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default PurchaseOrders;