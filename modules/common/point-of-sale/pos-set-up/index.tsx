import React, { useState } from 'react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';
import DefaultSettings from './default-settings';
import SlipDetails from './slip-details';
import DefineScanCodes from './define-scan-codes';

const posSetUpMenu = [
    { label: 'Default Settings (Store Parameters)', value: 'default' },
    { label: 'Slip Details & Laybye Contract', value: 'slip-details' },
    { label: 'Define Scan Codes', value: 'scan-codes' },
];

const POSSetUp = () => {
    const [tabValue, setTabValue] = useState('default');
    return (
        <div className="p-2">
            <Tabs value={tabValue} onValueChange={setTabValue} className="relative flex h-full">
                <TabsList className="mb-2 flex gap-2 rounded-lg bg-gray-100 p-1">
                    {posSetUpMenu.map((tab) => (
                        <TabsTrigger
                            key={tab.value}
                            value={tab.value}
                            className={cn('rounded-md px-4 py-2 text-sm font-medium capitalize transition-all', {
                                'text-primary bg-white shadow': tabValue === tab.value,
                                'text-muted-foreground hover:bg-gray-200': tabValue !== tab.value,
                            })}
                        >
                            {tab.label}
                        </TabsTrigger>
                    ))}
                </TabsList>

                <TabsContent value="default">
                    <DefaultSettings />
                </TabsContent>

                <TabsContent value="slip-details">
                    <SlipDetails />
                </TabsContent>

                <TabsContent value="scan-codes">
                    <DefineScanCodes />
                </TabsContent>
            </Tabs>
        </div>
    );
};

export default POSSetUp;
