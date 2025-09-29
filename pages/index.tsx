import { cn } from '@/lib/utils';
import { Calculator, Coffee, DollarSign, Globe, Package, ShoppingCart, Smartphone, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import { useAuthUser } from '@/stores/auth-user.store';
import { useGetUsersPermissions } from '@/api-queries/user';
import { useNetworkStore } from '@/stores/network.store';

const modules = [
    { id: 'accounting', name: 'ACCOUNTING', icon: Calculator, color: 'text-blue-600' },
    { id: 'pos', name: 'POS', icon: ShoppingCart, color: 'text-green-600' },
    { id: 'payroll', name: 'PAYROLL', icon: DollarSign, color: 'text-purple-600' },
    { id: 'crm', name: 'CRM', icon: Users, color: 'text-orange-600' },
    { id: 'hospitality', name: 'HOSPITALITY', icon: Coffee, color: 'text-red-600' },
    { id: 'erp', name: 'ERP', icon: Package, color: 'text-indigo-600' },
    { id: 'mobile', name: 'MOBILE', icon: Smartphone, color: 'text-pink-600' },
    { id: 'ecommerce', name: 'ECOMMERCE', icon: Globe, color: 'text-teal-600' },
];

const Dashboard: NextPageWithLayout = () => {
    const [activeModule, setActiveModule] = useState<string | null>(null);
    const isOnline = useNetworkStore((state) => state.online);
    const isAuthenticated = useAuthUser((state) => state.isLoggedIn);
    console.log('isAuthenticated', isAuthenticated);

    const companyUserGroupId = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.groupId);
    const { refetch } = useGetUsersPermissions({ companyUserGroupId }, isOnline, false);

    useEffect(() => {
        if (isAuthenticated) {
            refetch();
        }
    }, [isAuthenticated]);

    return (
        <div
            className="relative min-h-[calc(100vh-78px)]"
            style={{
                backgroundImage: `url('/images/dashboard-bg.png')`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundRepeat: 'no-repeat',
            }}
        >
            <div className="absolute inset-0 bg-slate-900/40"></div>
            <div className="relative z-10 flex min-h-[calc(100vh-78px)] flex-col items-center justify-center px-8">
                <div className="mb-16 text-center">
                    <div className="mb-8">
                        <h1 className="mb-4 text-6xl font-bold text-white">
                            I<span className="text-[#ED8D68]">n</span>f<span className="text-[#ED8D68]">oo</span>ware
                        </h1>
                        <div className="flex items-center justify-center gap-3 text-xl text-white">
                            <div className="h-8 w-8 rotate-45 transform bg-[#ED8D68]"></div>
                            <span>Commercial Systems Company</span>
                        </div>
                    </div>
                </div>
                <div className="mb-16 grid grid-cols-4 gap-8">
                    {modules.map((module) => {
                        const IconComponent = module.icon;
                        return (
                            <button
                                key={module.id}
                                onClick={() => setActiveModule(module.id)}
                                className={cn(
                                    'flex flex-col items-center gap-3 rounded-lg border border-white/20 bg-white/10 p-6 backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white/20 hover:shadow-lg',
                                    activeModule === module.id ? 'scale-105 bg-white/25' : '',
                                )}
                            >
                                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-white">
                                    <IconComponent className={cn('h-8 w-8', module.color)} />
                                </div>
                                <span className="text-sm font-medium tracking-wide text-white">{module.name}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
            <div className="absolute right-0 bottom-0 left-0 bg-slate-800/90 text-white backdrop-blur-sm">
                <div className="flex items-center justify-between px-6 py-3">
                    <div className="space-y-1 text-xs">
                        <div>Application: Infooware Retail - SaaS Business Test 10</div>
                        <div>Version: 2024.4.0.1 (23/05/2024 11:26:08)</div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="text-right">
                            <div className="text-2xl font-bold">
                                I<span className="text-[#ED8D68]">n</span>f<span className="text-[#ED8D68]">oo</span>
                                ware
                            </div>
                            <div className="text-xs text-gray-300">Commercial Systems Company</div>
                        </div>
                        <div className="h-8 w-8 rotate-45 transform bg-[#ED8D68]"></div>
                        <div className="rounded px-2 py-1 text-xs font-bold text-white">SaaS</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

Dashboard.layoutType = 'dashboard';

export default Dashboard;
