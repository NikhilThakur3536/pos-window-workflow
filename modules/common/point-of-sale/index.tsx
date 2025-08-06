import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useRouter } from 'next/router';
import clsx from 'clsx';

const tabRoutes = [
    { label: 'Cash Sales', value: '/point-of-sale/cash-sales' },
    { label: 'Account Sales', value: '/point-of-sale/account-sales' },
    { label: 'Suspended Cash Sales', value: '/point-of-sale/cash-sales/suspended' },
];

export default function PointOfSale({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const currentPath = router.pathname;

    const handleTabChange = (path: string) => {
        router.push(path);
    };

    return (
        <div className="p-2">
            <Tabs defaultValue={currentPath} value={currentPath} className="flex h-full flex-col">
                <TabsList className="mb-2 flex gap-2 rounded-lg bg-gray-100 p-1">
                    {tabRoutes.map((tab) => (
                        <TabsTrigger
                            key={tab.value}
                            value={tab.value}
                            onClick={() => handleTabChange(tab.value)}
                            className={clsx('rounded-md px-4 py-2 text-sm font-medium capitalize transition-all', {
                                'text-primary bg-white shadow': currentPath === tab.value,
                                'text-muted-foreground hover:bg-gray-200': currentPath !== tab.value,
                            })}
                        >
                            {tab.label}
                        </TabsTrigger>
                    ))}
                </TabsList>

                {children}
            </Tabs>
        </div>
    );
}
