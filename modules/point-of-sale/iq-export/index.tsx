import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ChangedDaysTab from './changed-days-tab';
import ExportTab from './export-tab';
import HistoryTab from './history-tab';
import OutletsTab from './outlets-tab';
import SettingsTab from './settings-tab';

const IQ_EXPORT_TABS = [
    { value: 'export', label: 'Export' },
    { value: 'outlets', label: 'Outlets' },
    { value: 'settings', label: 'Settings' },
    { value: 'history', label: 'History' },
    { value: 'changed-days', label: 'Changed days' },
] as const;

const IqExportModule = () => (
    <div className="flex h-full flex-1 flex-col bg-slate-50/30">
        <Tabs defaultValue="export" className="flex min-h-0 flex-1 flex-col px-4 py-4">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
                <div>
                    <h1 className="text-base font-semibold text-gray-900">IQ Export</h1>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                        Manage finished-day exports from the depot PC.
                    </p>
                </div>
            </div>

            <TabsList className="mb-4 flex h-9 w-full flex-none justify-start gap-1 rounded-lg border border-gray-200 bg-white p-1 shadow-sm sm:w-auto">
                {IQ_EXPORT_TABS.map((tab) => (
                    <TabsTrigger
                        key={tab.value}
                        value={tab.value}
                        className="cursor-pointer rounded-md px-4 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-100 hover:text-gray-900 data-[state=active]:bg-slate-900 data-[state=active]:font-semibold data-[state=active]:text-white data-[state=active]:shadow-sm"
                    >
                        {tab.label}
                    </TabsTrigger>
                ))}
            </TabsList>

            <div className="min-h-0 flex-1 overflow-auto">
                <TabsContent value="export" className="mt-0">
                    <ExportTab />
                </TabsContent>
                <TabsContent value="outlets" className="mt-0">
                    <OutletsTab />
                </TabsContent>
                <TabsContent value="settings" className="mt-0">
                    <SettingsTab />
                </TabsContent>
                <TabsContent value="history" className="mt-0">
                    <HistoryTab />
                </TabsContent>
                <TabsContent value="changed-days" className="mt-0">
                    <ChangedDaysTab />
                </TabsContent>
            </div>
        </Tabs>
    </div>
);

export default IqExportModule;
