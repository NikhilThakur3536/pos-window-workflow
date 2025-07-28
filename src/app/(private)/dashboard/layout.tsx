import { Button } from '@/components/ui/button';
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from '@/components/ui/menubar';
import { ChevronDown, MessageCircle, Monitor, Settings } from 'lucide-react';
import Link from 'next/link';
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

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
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
                        <Menubar className="h-auto border-0 bg-transparent p-0 py-1 shadow-none">
                            {menuItems.map((item) =>
                                'href' in item ? (
                                    <Button
                                        key={item.label}
                                        variant="ghost"
                                        size="link"
                                        className="hover:text-primary gap-0.5 px-2 hover:underline"
                                    >
                                        <Link href={item.href}>{item.label}</Link>
                                    </Button>
                                ) : (
                                    <MenubarMenu key={item.label}>
                                        <MenubarTrigger className="hover:text-primary bg-transparent px-2 py-0">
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
            {children}
        </div>
    );
}
