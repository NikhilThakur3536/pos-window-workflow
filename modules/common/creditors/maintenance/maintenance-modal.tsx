import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { CreditorMaintenanceData } from '.';
import AccountDetails from './maintenance-actions/account-details';
import MultipleContacts from './maintenance-actions/mutilple-contacts';
import RecurringCharges from './maintenance-actions/recurring-charges';
import B2BEDI from './maintenance-actions/b2b-edi';
import StoreDepartments from './maintenance-actions/store-departments';

interface MaintenanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: CreditorMaintenanceData | null;
}

const creditorMaintenanceMenu = [
    { value: 'account', label: 'Account Details' },
    { value: 'contacts', label: 'Multiple Contacts/Delivery Addresses' },
    { value: 'recurring', label: 'Recurring Charges' },
    { value: 'b2b', label: 'B2B / EDI' },
    { value: 'departments', label: 'Store Departments' },
];

export default function MaintenanceModal({ isOpen, onClose, data }: MaintenanceModalProps) {
    if (!data) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="flex-none px-4 py-2">
                    <DialogTitle className="text-lg font-semibold">Creditor Maintenance</DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="account" className="flex flex-1 flex-col overflow-hidden px-4">
                    <TabsList className="flex h-7 flex-none rounded-none border-b border-gray-200 bg-gray-50 p-0">
                        {creditorMaintenanceMenu.map((tab) => (
                            <TabsTrigger
                                key={tab.value}
                                value={tab.value}
                                className="cursor-pointer rounded-none px-3 text-[12px] font-medium text-gray-600 transition-colors hover:bg-gray-100 data-[state=active]:bg-white data-[state=active]:font-semibold data-[state=active]:text-gray-900"
                            >
                                {tab.label}
                            </TabsTrigger>
                        ))}
                    </TabsList>

                    <div className="mt-2 flex h-full flex-1 flex-col">
                        <TabsContent value="account" className="h-full overflow-hidden">
                            <AccountDetails />
                        </TabsContent>
                        <TabsContent value="contacts" className="h-full overflow-hidden">
                            <MultipleContacts />
                        </TabsContent>
                        <TabsContent value="recurring" className="h-full overflow-hidden">
                            <RecurringCharges />
                        </TabsContent>
                        <TabsContent value="b2b" className="h-full overflow-hidden">
                            <B2BEDI />
                        </TabsContent>
                        <TabsContent value="departments" className="h-full overflow-hidden">
                            <StoreDepartments />
                        </TabsContent>
                    </div>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
