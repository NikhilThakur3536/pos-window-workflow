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
    Users,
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
        { id: 'stock', label: 'Stock', href: '/stock' },
        { id: 'ledger', label: 'Ledger' },
        { id: 'utilities', label: 'Utilities', href: '/utilities' },
        { id: 'support', label: 'Support', href: '/support' },
        { id: 'point-of-sale', label: 'Point of Sale' },
        { id: 'windows', label: 'Windows', href: '/windows' },
        { id: 'help', label: 'Help' },
        { id: 'shortcuts', label: 'Shortcuts', href: '/shortcuts' },
    ],
    actionsByTabId: {
        'processing': [
            { label: 'New Processing', href: '/processing/new', icon: FileText },
            { label: 'Edit Processing', href: '/processing/edit', icon: FileText },
            { label: 'Open Processing Modal', component: ExampleModal, icon: MonitorDot },
        ],
        'debtors': [
            { label: 'Maintenance', href: '/debtors/maintenance', icon: UserCog },
            { label: 'Receipts', href: '/debtors/receipts', icon: Receipt },
            { label: 'Cash Deposits', href: '/debtors/cash-deposits', icon: Wallet },
            { label: 'Deposit Refunds', href: '/debtors/deposit-refunds', icon: HandCoins },
            { label: 'Journals', href: '/debtors/journals', icon: Calculator },
            { label: 'Allocations', href: '/debtors/allocations', icon: ArrowRightLeft },
            { label: 'Enquiries', href: '/debtors/enquiries', icon: FileSearch },
            { label: 'Reports', href: '/debtors/reports', icon: BarChart },
            { label: 'Interest Charging', href: '/debtors/interest-charging', icon: CreditCard },
            { label: 'Recurring Charges', href: '/debtors/recurring-charges', icon: RefreshCw },
            { label: 'Marketing', href: '/debtors/marketing', icon: Megaphone },
            { label: 'Credit Control', href: '/debtors/credit-control', icon: ShieldCheck },
            { label: 'Notifications', href: '/debtors/notifications', icon: Bell },
            { label: 'Close Debtor Period', href: '/debtors/close-period', icon: UserX },
            { label: 'Month End', href: '/debtors/month-end', icon: CalendarDays },
        ],
        'creditors': [
            { label: 'List Creditors', href: '/creditors', icon: Users },
            { label: 'Add Creditor', href: '/creditors/new', icon: Users },
            { label: 'Maintenance', href: '/creditors/maintenance', icon: Settings },
        ],
        'stock': [
            { label: 'View Stock', href: '/stock', icon: ShoppingCart },
            { label: 'Add Stock Item', href: '/stock/add', icon: ClipboardCheck },
        ],
        'ledger': [
            { label: 'View Ledger', href: '/ledger', icon: Book },
            { label: 'New Entry', href: '/ledger/new', icon: FileText },
        ],
        'utilities': [{ label: 'Settings', href: '/utilities/settings', icon: Settings }],
        'support': [{ label: 'Help Center', href: '/support/help-center', icon: LifeBuoy }],
        'point-of-sale': [
            { label: 'Open POS', href: '/pos', icon: ShoppingCart },
            { label: 'POS Settings', href: '/pos/settings', icon: Settings },
        ],
        'windows': [{ label: 'Open Window', href: '/windows/open', icon: MonitorDot }],
        'help': [
            { label: 'FAQ', href: '/help/faq', icon: CircleHelp },
            { label: 'Contact', href: '/help/contact', icon: MessageCircle },
        ],
        'shortcuts': [{ label: 'My Shortcuts', href: '/shortcuts/my', icon: ClipboardList }],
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

                {/* Main Menu */}
                <div className="border-b border-gray-300 bg-gray-100 px-4 py-1">
                    <Menubar className="h-auto border-0 bg-transparent p-0 py-1 shadow-none">
                        {allMenuData.topMenuItems.map((item) => (
                            <MenubarMenu key={item.id}>
                                <MenubarTrigger
                                    className={`cursor-pointer border px-4 py-1 text-sm font-medium transition-colors duration-200 ${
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
                    <div className="flex h-[80px] items-center space-x-2 bg-[#E0EEF9] px-4 py-1 shadow-inner">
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

                            const itemClasses = `flex h-[70px] w-[75px] flex-shrink-0 cursor-pointer flex-col items-center justify-start rounded-md p-1.5 transition-colors duration-150 ${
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

            {children}
            {isModalOpen && ModalContent && <ModalContent onClose={closeModal} />}
        </div>
    );
}
