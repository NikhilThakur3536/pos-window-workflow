'use client';

import { Button } from '@/components/ui/button';
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from '@/components/ui/menubar';
import { cn } from '@/lib/utils';
import {
    Calculator,
    ChevronDown,
    Coffee,
    DollarSign,
    Globe,
    MessageCircle,
    Monitor,
    Package,
    Settings,
    ShoppingCart,
    Smartphone,
    Users,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';

type LinkProps = React.ComponentProps<typeof Link>;

interface MenuItemWithLink {
    label: string;
    href: LinkProps['href'];
}

interface MenuItemWithChildren {
    label: string;
    children?: { label: string; href: LinkProps['href'] }[];
}

type MenuItem = MenuItemWithLink | MenuItemWithChildren;

export default function Component() {
    const [activeModule, setActiveModule] = useState<string | null>(null);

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

    const menuItems: MenuItem[] = [
        {
            label: 'Processing',
            children: [
                { label: 'New Processing', href: '/processing/new' },
                { label: 'Edit Processing', href: '/processing/edit' },
            ],
        },
        {
            label: 'Debtors',
            children: [
                { label: 'List Debtors', href: '/debtors' },
                { label: 'Add Debtor', href: '/debtors/new' },
            ],
        },
        {
            label: 'Creditors',
            children: [
                { label: 'List Creditors', href: '/creditors' },
                { label: 'Add Creditor', href: '/creditors/new' },
            ],
        },
        {
            label: 'Stock',
            href: '/stock',
        },
        {
            label: 'Ledger',
            children: [
                { label: 'View Ledger', href: '/ledger' },
                { label: 'New Entry', href: '/ledger/new' },
            ],
        },
        {
            label: 'Utilities',
            href: '/utilities',
        },
        {
            label: 'Support',
            href: '/support',
        },
        {
            label: 'Point of Sale',
            children: [
                { label: 'Open POS', href: '/pos' },
                { label: 'POS Settings', href: '/pos/settings' },
            ],
        },
        {
            label: 'Windows',
            href: '/windows',
        },
        {
            label: 'Help',
            children: [
                { label: 'FAQ', href: '/help/faq' },
                { label: 'Contact', href: '/help/contact' },
            ],
        },
        {
            label: 'Shortcuts',
            href: '/shortcuts',
        },
    ];

    return (
        <div className="min-h-screen bg-gray-100">
            <div className="border-b border-gray-300 bg-white">
                <div className="flex items-center justify-between bg-slate-600 px-4 py-2 text-white">
                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-2">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-orange-500">
                                <span className="text-xs font-bold">iQ</span>
                            </div>
                            <span className="font-medium">Retail - SAAS</span>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm">
                            <Settings className="h-4 w-4" />
                            Actions
                            <ChevronDown className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm">
                            <Settings className="h-4 w-4" />
                            Options
                            <ChevronDown className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm">
                            <Monitor className="h-4 w-4" />
                            Screen
                            <ChevronDown className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm">
                            <MessageCircle className="h-4 w-4" />
                            Chat
                        </Button>
                    </div>
                </div>

                <div className="border-b border-gray-300 bg-gray-100 px-4 py-1">
                    <div className="flex items-center gap-6 text-sm">
                        <Menubar className="border-0 bg-transparent p-0">
                            {menuItems.map((item) =>
                                'href' in item ? (
                                    <Button
                                        key={item.label}
                                        variant="ghost"
                                        size="link"
                                        className="hover:text-primary gap-0.5 hover:underline"
                                    >
                                        <Link href={item.href}>{item.label}</Link>
                                    </Button>
                                ) : (
                                    <MenubarMenu key={item.label}>
                                        <MenubarTrigger className="hover:text-primary bg-transparent">
                                            {item.label}
                                        </MenubarTrigger>
                                        <MenubarContent>
                                            {(item as { children: { label: string; href: string }[] }).children?.map(
                                                (child) => (
                                                    <MenubarItem key={child.label}>{child.label}</MenubarItem>
                                                ),
                                            )}
                                        </MenubarContent>
                                    </MenubarMenu>
                                ),
                            )}
                        </Menubar>
                    </div>
                </div>
            </div>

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
                                i<span className="text-pink-500">Q</span>Retail
                            </h1>
                            <div className="flex items-center justify-center gap-3 text-xl text-white">
                                <div className="h-8 w-8 rotate-45 transform bg-pink-500"></div>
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
                            <div>Application: iQ Retail - SaaS Business Test 10</div>
                            <div>Version: 2024.4.0.1 (23/05/2024 11:26:08)</div>
                        </div>
                        <div className="flex items-center gap-3">
                            <div className="text-right">
                                <div className="text-2xl font-bold">
                                    i<span className="text-pink-500">Q</span>Retail
                                </div>
                                <div className="text-xs text-gray-300">Commercial Systems Company</div>
                            </div>
                            <div className="h-8 w-8 rotate-45 transform bg-pink-500"></div>
                            <div className="rounded px-2 py-1 text-xs font-bold text-white">SaaS</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
