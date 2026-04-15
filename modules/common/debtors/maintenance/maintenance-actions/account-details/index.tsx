import React from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import AccountInformation from './account-details-actions/account-information';
import PaymentSettings from './account-details-actions/payment-settings';
import AdditionalInformation from './account-details-actions/additional-information';
import { UpdatedCompanyCreditor } from '@/types';

const AccountDetails = ({ debtor, onClose }: { debtor: UpdatedCompanyCreditor | null; onClose: () => void }) => {
    const accountDetailsMenu = [
        { value: 'information', label: 'Account Information' },
        // ...(debtor
        //     ? [
        //           { value: 'payment', label: 'Payment Settings' },
        //           { value: 'additional', label: 'Additional Information' },
        //       ]
        //     : []),
    ];

    return (
        <Tabs defaultValue="information" className="relative flex h-full">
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

            <div className="absolute top-9 bottom-0 w-full">
                <TabsContent value="information" className="h-full">
                    <AccountInformation debtor={debtor} onClose={onClose} />
                </TabsContent>

                {debtor && (
                    <>
                        <TabsContent value="payment" className="h-full">
                            <PaymentSettings debtor={debtor} onClose={onClose} />
                        </TabsContent>

                        <TabsContent value="additional" className="h-full">
                            <AdditionalInformation debtor={debtor} onClose={onClose} />
                        </TabsContent>
                    </>
                )}
            </div>
        </Tabs>
    );
};

export default AccountDetails;
