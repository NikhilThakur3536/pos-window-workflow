'use client';

import type React from 'react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Menubar, MenubarMenu, MenubarTrigger } from '@/components/ui/menubar';
import {
    ChevronDown,
    MessageCircle,
    Monitor,
    Settings,
    Receipt,
    Book,
    LifeBuoy,
    ShoppingCart,
    CreditCard,
    Bell,
    FileText,
    BarChart,
    ArrowRightLeft,
    ClipboardList,
    HandCoins,
    CircleHelp,
    MonitorDot,
    ClipboardCheck,
    FileSearch,
    Megaphone,
    CalendarDays,
    UserCog,
    Wallet,
    Calculator,
    RefreshCw,
    ShieldCheck,
    UserX,
    Banknote,
} from 'lucide-react';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import { useRouter } from 'next/router';

interface SubmenuAction {
    label: string;
    href?: string;
    component?: React.ComponentType<{ onClose: () => void }>;
    icon: LucideIcon;
}

interface TopMenuItem {
    id: string;
    label: string;
    href?: string;
}

const ExampleModal = ({ onClose }: { onClose: () => void }) => {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="rounded-lg bg-white p-6 shadow-lg">
                <h2 className="mb-4 text-xl font-bold">Example Modal</h2>
                <p>This is a placeholder for a component or modal.</p>
                <Button onClick={onClose} className="mt-4">
                    Close
                </Button>
            </div>
        </div>
    );
};

const allMenuData: {
    topMenuItems: TopMenuItem[];
    actionsByTabId: Record<string, SubmenuAction[]>;
} = {
    topMenuItems: [
        { id: 'processing', label: 'Processing' },
        { id: 'debtors', label: 'Debtors' },
        { id: 'creditors', label: 'Creditors' },
        { id: 'stock', label: 'Stock', href: '/user' },
        { id: 'ledger', label: 'Ledger' },
        { id: 'utilities', label: 'Utilities', href: '/user' },
        { id: 'support', label: 'Support', href: '/user' },
        { id: 'point-of-sale', label: 'Point of Sale' },
        { id: 'windows', label: 'Windows', href: '/user' },
        { id: 'help', label: 'Help' },
        { id: 'shortcuts', label: 'Shortcuts', href: '/user' },
    ],
    actionsByTabId: {
        'processing': [
            { label: 'New Processing', href: '/user', icon: FileText },
            { label: 'Edit Processing', href: '/user', icon: FileText },
            { label: 'Open Processing Modal', component: ExampleModal, icon: MonitorDot },
        ],
        'debtors': [
            { label: 'Maintenance', href: '/debtors/maintenance', icon: UserCog },
            { label: 'Receipts', href: '/debtors/receipts', icon: Receipt },
            { label: 'Cash Deposits', href: '/user', icon: Wallet },
            { label: 'Deposit Refunds', href: '/user', icon: HandCoins },
            { label: 'Journals', href: '/user', icon: Calculator },
            { label: 'Allocations', href: '/user', icon: ArrowRightLeft },
            { label: 'Enquiries', href: '/user', icon: FileSearch },
            { label: 'Reports', href: '/user', icon: BarChart },
            { label: 'Interest Charging', href: '/user', icon: CreditCard },
            { label: 'Recurring Charges', href: '/user', icon: RefreshCw },
            { label: 'Marketing', href: '/user', icon: Megaphone },
            { label: 'Credit Control', href: '/user', icon: ShieldCheck },
            { label: 'Notifications', href: '/user', icon: Bell },
            { label: 'Close Debtor Period', href: '/user', icon: UserX },
            { label: 'Month End', href: '/user', icon: CalendarDays },
        ],
        'creditors': [
            { label: 'Maintenance', href: '/creditors/maintenance', icon: UserCog },
            { label: 'Payments', href: '/user', icon: Banknote },
            { label: 'Journals', href: '/user', icon: Calculator },
            { label: 'Allocations', href: '/user', icon: ArrowRightLeft },
            { label: 'Enquiries', href: '/user', icon: FileSearch },
            { label: 'Reports', href: '/user', icon: BarChart },
            { label: 'Payment Run and Reconciliation', href: '/user', icon: FileText },
            { label: 'Close Creditor Period', href: '/user', icon: UserX },
            { label: 'Month End', href: '/user', icon: CalendarDays },
        ],
        'stock': [
            { label: 'View Stock', href: '/user', icon: ShoppingCart },
            { label: 'Add Stock Item', href: '/user', icon: ClipboardCheck },
        ],
        'ledger': [
            { label: 'View Ledger', href: '/user', icon: Book },
            { label: 'New Entry', href: '/user', icon: FileText },
        ],
        'utilities': [{ label: 'Settings', href: '/utilities/settings', icon: Settings }],
        'support': [{ label: 'Help Center', href: '/user', icon: LifeBuoy }],
        'point-of-sale': [
            { label: 'Cash Sale', href: '/point-of-sale/cash-sales', icon: ShoppingCart },
            { label: 'POS Set Up', href: '/point-of-sale/pos-set-up', icon: Settings },
        ],
        'windows': [{ label: 'Open Window', href: '/user', icon: MonitorDot }],
        'help': [
            { label: 'FAQ', href: '/user', icon: CircleHelp },
            { label: 'Contact', href: '/user', icon: MessageCircle },
        ],
        'shortcuts': [{ label: 'My Shortcuts', href: '/user', icon: ClipboardList }],
    },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();

    const [activeTabId, setActiveTabId] = useState<string | null>(allMenuData.topMenuItems[0]?.id || null);
    const [isSubmenuOpen, setIsSubmenuOpen] = useState(true);
    const [activeSubmenuLabel, setActiveSubmenuLabel] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [ModalContent, setModalContent] = useState<React.ComponentType<{ onClose: () => void }> | null>(null);

    const currentTabActions = activeTabId ? allMenuData.actionsByTabId[activeTabId] || [] : [];

    const openModal = (Component: React.ComponentType<{ onClose: () => void }>) => {
        setModalContent(() => Component);
        setIsModalOpen(true);
    };

    const closeModal = () => {
        setIsModalOpen(false);
        setModalContent(null);
    };

    useEffect(() => {
        const path = router.pathname;

        for (const tabId in allMenuData.actionsByTabId) {
            const matchedAction = allMenuData.actionsByTabId[tabId].find((action) => action.href === path);
            if (matchedAction) {
                setActiveTabId(tabId);
                setActiveSubmenuLabel(matchedAction.label);
                setIsSubmenuOpen(false);
                break;
            }
        }
    }, [router.pathname]);

    return (
        <div className="min-h-screen bg-gray-100">
            <div className="border-b border-gray-300 bg-white">
                {/* Top Bar */}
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
                            <Settings className="h-4 w-4" /> Actions <ChevronDown className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm">
                            <Settings className="h-4 w-4" /> Options <ChevronDown className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm">
                            <Monitor className="h-4 w-4" /> Screen <ChevronDown className="h-3 w-3" />
                        </Button>
                        <Button variant="ghost" size="sm">
                            <MessageCircle className="h-4 w-4" /> Chat
                        </Button>
                    </div>
                </div>

                <div className="relative">
                    {/* Main Menu */}

                    <div className="overflow-x-auto border-b border-gray-300 bg-gray-100 px-4 py-1">
                        <Menubar className="h-auto border-0 bg-transparent p-0 py-1 shadow-none">
                            {allMenuData.topMenuItems.map((item) => (
                                <MenubarMenu key={item.id}>
                                    <MenubarTrigger
                                        className={`cursor-pointer border px-4 py-1 text-sm font-medium whitespace-nowrap transition-colors duration-200 ${
                                            activeTabId === item.id
                                                ? 'relative z-10 -mb-px rounded-t-md border-gray-300 bg-[#E0EEF9] text-blue-800'
                                                : 'rounded-md border-transparent bg-transparent text-gray-700 hover:bg-gray-200'
                                        } `}
                                        onClick={() => {
                                            if (activeTabId === item.id) {
                                                setIsSubmenuOpen((prev) => !prev);
                                            } else {
                                                setActiveTabId(item.id);
                                                setIsSubmenuOpen(true);
                                            }
                                            if (item.href) {
                                                router.push(item.href);
                                            }
                                        }}
                                    >
                                        {item.label}
                                    </MenubarTrigger>
                                </MenubarMenu>
                            ))}
                        </Menubar>
                    </div>

                    {/* Submenu */}
                    {isSubmenuOpen && activeTabId && (
                        <div className="absolute top-12 right-0 left-0 z-30 flex h-[80px] items-center space-x-2 bg-[#E0EEF9] px-4 py-1 shadow-inner">
                            {currentTabActions.map((action) => {
                                const Icon = action.icon;
                                const isActive = activeSubmenuLabel === action.label;

                                const content = (
                                    <>
                                        {Icon && (
                                            <Icon
                                                className={`h-6 w-6 flex-shrink-0 ${isActive ? 'text-white' : 'text-blue-800'}`}
                                            />
                                        )}
                                        <span
                                            className={`mt-0.5 w-full text-center text-[11px] leading-tight font-bold ${
                                                isActive ? 'text-white' : 'text-blue-800'
                                            }`}
                                        >
                                            {action.label}
                                        </span>
                                    </>
                                );

                                const itemClasses = `flex h-[75px] w-[80px] flex-shrink-0 cursor-pointer flex-col items-center justify-start rounded-md p-1.5 transition-colors duration-150 ${
                                    isActive ? 'bg-blue-600' : 'hover:bg-blue-200'
                                }`;

                                if (action.href) {
                                    return (
                                        <Link
                                            key={action.label}
                                            href={action.href}
                                            className={itemClasses}
                                            onClick={() => {
                                                setActiveSubmenuLabel(action.label);
                                                setIsSubmenuOpen(false);
                                            }}
                                        >
                                            {content}
                                        </Link>
                                    );
                                } else if (action.component) {
                                    return (
                                        <div
                                            key={action.label}
                                            onClick={() => {
                                                setActiveSubmenuLabel(action.label);
                                                setIsSubmenuOpen(false);
                                                openModal(action.component!);
                                            }}
                                            className={itemClasses}
                                        >
                                            {content}
                                        </div>
                                    );
                                }
                                return null;
                            })}
                        </div>
                    )}
                </div>
            </div>

            {children}
            {isModalOpen && ModalContent && <ModalContent onClose={closeModal} />}
        </div>
    );
}
