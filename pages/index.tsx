import { cn } from '@/lib/utils';
import { BarChart2, Database, DollarSign, Package, Receipt, ShoppingCart, Users, Warehouse } from 'lucide-react';
import type { NextPageWithLayout } from '@/types/next-page.types';
import { APP_VERSION, SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import Link from 'next/link';
import getMenuData, { SubmenuAction } from '@/data/menu-data';
import { hasPermission } from '@/components/permission-guards';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { useAuthUser } from '@/stores/auth-user.store';

const { POINT_OF_SALE, STOCK, PROCESSING, UTILITIES } = SYSTEM_MODULES;
const { USER_GROUPS, USERS } = UTILITIES.SETUP.MODULE_PARAMETERS.USER_GROUP_AND_MAINTENANCE;

// `access` mirrors the permission the target page checks; any one entry is enough.
const modules = [
    {
        id: 'sales',
        name: 'SALES REPORT',
        icon: BarChart2,
        color: 'text-blue-600',
        href: '/point-of-sale/reports/stock-wise',
        access: [[POINT_OF_SALE.SALES_REPORT.DEBTOR_WISE_SALES.code, SYSTEM_PERMISSIONS.READ]],
    },
    {
        id: 'pos',
        name: 'POS',
        icon: ShoppingCart,
        color: 'text-green-600',
        href: '/point-of-sale/cash-sales',
        access: [[POINT_OF_SALE.CASH_SALE.code, SYSTEM_PERMISSIONS.CREATE]],
    },
    {
        id: 'promotions',
        name: 'PROMOTIONS',
        icon: DollarSign,
        color: 'text-purple-600',
        href: '/promotions',
        access: [[POINT_OF_SALE.PROMOTIONS.code, SYSTEM_PERMISSIONS.READ]],
    },
    {
        id: 'users',
        name: 'USERS',
        icon: Users,
        color: 'text-orange-600',
        href: '/utilities/set-up/user-group-maintenance',
        access: [
            [USER_GROUPS.code, SYSTEM_PERMISSIONS.READ],
            [USERS.code, SYSTEM_PERMISSIONS.READ],
        ],
    },
    {
        id: 'stocks',
        name: 'STOCKS',
        icon: Package,
        color: 'text-red-600',
        href: '/stocks',
        access: [[STOCK.MAINTENANCE.code, SYSTEM_PERMISSIONS.READ]],
    },
    {
        id: 'inventory',
        name: 'INVENTORY',
        icon: Warehouse,
        color: 'text-indigo-600',
        href: '/stocks/inventory',
        access: [[STOCK.MAINTENANCE.STOCK_INVENTORY.code, SYSTEM_PERMISSIONS.READ]],
    },
    {
        id: 'grv',
        name: 'GRV',
        icon: Receipt,
        color: 'text-pink-600',
        href: '/processing/goods-receiving',
        access: [[PROCESSING.GOODS_RECEIVING.code, SYSTEM_PERMISSIONS.READ]],
    },
    {
        id: 'dataImportCenter',
        name: 'DATA IMPORT CENTER',
        icon: Database,
        color: 'text-teal-600',
        href: '/utilities/data-import-center',
        access: [[UTILITIES.code, SYSTEM_PERMISSIONS.SHOW_IN_MENU]],
    },
];

// A shortcut is shown only if the top menu offers that page to this user and the page itself will open.
const useAllowedModules = () => {
    const userType = useAuthUser((state) => state.user?.userType);
    const groupName = useAuthUser((state) => state.user?.companyUserGroups?.[0]?.group?.name);
    const permissions = useUsersPermissions();

    // Still loading. (`null` is not loading: hasPermission treats it as full access.)
    if (permissions === undefined) return [];

    const { topMenuItems, actionsByTabId } = getMenuData(userType, permissions);
    const flatten = (actions: SubmenuAction[]): (string | undefined)[] =>
        actions.flatMap((action) => [action.href, ...flatten(action.subMenuItems ?? [])]);
    const menuLinks = new Set(topMenuItems.flatMap((tab) => flatten(actionsByTabId[tab.id] ?? [])));

    return modules.filter((module) => {
        if (!menuLinks.has(module.href)) return false;
        // Admin group members can always open User Groups.
        if (module.id === 'users' && groupName?.toLowerCase() === 'admin') return true;
        return module.access.some(([code, permission]) => hasPermission(permissions, code, [permission]));
    });
};

const Dashboard: NextPageWithLayout = () => {
    const allowedModules = useAllowedModules();
    const deviceType = process.env.NEXT_PUBLIC_APP_TYPE;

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
                <div className="my-8 text-center">
                    <img src={`/assets/images/onetouch-logo.jpg`} className="!h-36 rounded-full" />
                </div>
                <div className="mb-16 flex max-w-[50rem] flex-wrap justify-center gap-8">
                    {allowedModules.map((module) => {
                        const IconComponent = module.icon;
                        const content = (
                            <>
                                <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-white">
                                    <IconComponent className={cn('h-8 w-8', module.color)} />
                                </div>
                                <span className="text-sm font-medium tracking-wide text-white">{module.name}</span>
                            </>
                        );

                        return (
                            <Link
                                key={module.id}
                                href={module.href}
                                className="flex w-44 flex-col items-center gap-3 rounded-lg border border-white/20 bg-white/10 p-6 text-center backdrop-blur-sm transition-all duration-200 hover:scale-105 hover:bg-white/20 hover:shadow-lg"
                            >
                                {content}
                            </Link>
                        );
                    })}
                </div>
            </div>
            <div className="absolute right-0 bottom-0 left-0 bg-slate-800/90 text-white backdrop-blur-sm">
                <div className="flex items-center justify-between px-6 py-3">
                    <div className="space-y-1 text-xs">
                        <div>Application: OneTouch {deviceType === 'WAREHOUSE-USER' ? 'DC' : 'Retail'} POS</div>
                        <div>Version: {APP_VERSION}</div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="text-right">
                            <div className="text-2xl font-bold">
                                <span className="text-[#ED8D68]">O</span>ne
                                <span className="text-[#ED8D68]">T</span>
                                ouch
                            </div>
                            <div className="text-xs text-gray-300">Commercial Systems Company</div>
                        </div>
                        <div className="h-8 w-8 rotate-45 transform bg-[#ED8D68]"></div>
                        <div className="rounded px-2 py-1 text-xs font-bold text-white">
                            {deviceType === 'WAREHOUSE-USER' ? 'DC' : 'Retail'} SaaS
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

Dashboard.layoutType = 'dashboard';

export default Dashboard;
