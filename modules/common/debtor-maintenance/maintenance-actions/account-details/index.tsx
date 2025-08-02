import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import AccountInformation from './account-details-actions/account-information';
import PaymentSettings from './account-details-actions/payment-settings';
import AdditionalInformation from './account-details-actions/additional-information';

const accountDetailsMenu = [
    { value: 'information', label: 'Account Information' },
    { value: 'payment', label: 'Payment Settings' },
    { value: 'additional', label: 'Additional Information' },
];

const AccountDetails = () => {
    return (
        <Tabs defaultValue="information" className="flex flex-1 flex-col">
            <TabsList className="flex h-7 flex-none rounded-none border-b border-gray-200 bg-gray-50 p-0">
                {accountDetailsMenu.map((tab) => (
                    <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="cursor-pointer rounded-none px-3 text-[12px] font-medium text-gray-600 transition-colors hover:bg-gray-100 data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-gray-900"
                    >
                        {tab.label}
                    </TabsTrigger>
                ))}
            </TabsList>

            <div className="mt-2">
                <TabsContent value="information">
                    <AccountInformation />
                </TabsContent>

                <TabsContent value="payment">
                    <PaymentSettings />
                </TabsContent>

                <TabsContent value="additional">
                    <AdditionalInformation />
                </TabsContent>
            </div>
        </Tabs>
    );
};

export default AccountDetails;
