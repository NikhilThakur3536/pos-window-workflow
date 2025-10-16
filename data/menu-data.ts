import type { LucideIcon } from 'lucide-react';
import {
    ArrowRightLeft,
    Banknote,
    BarChart,
    Bell,
    Book,
    Calculator,
    CalendarDays,
    CircleHelp,
    ClipboardCheck,
    ClipboardList,
    CreditCard,
    FileSearch,
    FileText,
    HandCoins,
    LifeBuoy,
    Megaphone,
    MessageCircle,
    MonitorDot,
    QrCode,
    Receipt,
    RefreshCw,
    Settings,
    ShieldCheck,
    ShoppingCart,
    TruckElectricIcon,
    UserCog,
    UserX,
    Wallet,
    Wrench,
    ScrollText,
    Users,
    ShoppingCartIcon,
    BuildingIcon,
    Table,
    FileDown,
    FileUp,
    Archive,
    Database,
    File,
    Clipboard,
    Grid,
    User,
    Star,
    Award,
    NotepadText,
} from 'lucide-react';

export interface TopMenuItem {
    id: string;
    label: string;
    href?: string;
}

export interface SubmenuAction {
    label: string;
    href?: string;
    icon: LucideIcon;
    subMenuItems?: SubmenuAction[];
}

export const getMenuData = (
    authUserType: string | undefined,
): {
    topMenuItems: TopMenuItem[];
    actionsByTabId: Record<string, SubmenuAction[]>;
} => ({
    topMenuItems: [
        { id: 'processing', label: 'Processing' },
        { id: 'debtors', label: 'Debtors' },
        { id: 'creditors', label: 'Creditors' },
        { id: 'stock', label: 'Stock', href: '/stocks' },
        { id: 'ledger', label: 'Ledger' },
        { id: 'utilities', label: 'Utilities' },
        { id: 'support', label: 'Support', href: '/' },
        { id: 'point-of-sale', label: 'Point of Sale' },
        { id: 'windows', label: 'Windows', href: '/' },
        { id: 'help', label: 'Help' },
        { id: 'shortcuts', label: 'Shortcuts', href: '/' },
    ],
    actionsByTabId: {
        'processing': [
            ...(authUserType === 'COMPANY-USER'
                ? [
                      { label: 'New Processing', href: '/', icon: FileText },
                      { label: 'Edit Processing', href: '/', icon: FileText },
                      { label: 'Open Processing Modal', href: '/', icon: MonitorDot },
                  ]
                : []),
            { label: 'Good Receivings', href: '/processing/goods-receiving', icon: TruckElectricIcon },
            { label: 'Debit Note', href: '/processing/debit-note', icon: FileDown },
        ],
        'debtors': [
            { label: 'Maintenance', href: '/debtors/maintenance', icon: UserCog },
            { label: 'Receipts', href: '/debtors/receipts', icon: Receipt },
            { label: 'Cash Deposits', href: '/', icon: Wallet },
            { label: 'Deposit Refunds', href: '/', icon: HandCoins },
            { label: 'Journals', href: '/', icon: Calculator },
            { label: 'Allocations', href: '/debtors/allocations', icon: ArrowRightLeft },
            { label: 'Enquiries', href: '/', icon: FileSearch },
            { label: 'Reports', href: '/', icon: BarChart },
            { label: 'Interest Charging', href: '/', icon: CreditCard },
            { label: 'Recurring Charges', href: '/', icon: RefreshCw },
            { label: 'Marketing', href: '/', icon: Megaphone },
            { label: 'Credit Control', href: '/', icon: ShieldCheck },
            { label: 'Notifications', href: '/', icon: Bell },
            { label: 'Close Debtor Period', href: '/', icon: UserX },
            { label: 'Month End', href: '/', icon: CalendarDays },
        ],
        'creditors': [
            { label: 'Maintenance', href: '/creditors/maintenance', icon: UserCog },
            { label: 'Payments', href: '/', icon: Banknote },
            { label: 'Journals', href: '/', icon: Calculator },
            { label: 'Allocations', href: '/', icon: ArrowRightLeft },
            { label: 'Enquiries', href: '/', icon: FileSearch },
            { label: 'Reports', href: '/', icon: BarChart },
            { label: 'Payment Run and Reconciliation', href: '/', icon: FileText },
            { label: 'Close Creditor Period', href: '/', icon: UserX },
            { label: 'Month End', href: '/', icon: CalendarDays },
        ],
        'stock': [
            { label: 'View Stocks', href: '/stocks', icon: ShoppingCart },
            { label: 'Add Stock Item', href: '/stocks?action=true', icon: ClipboardCheck },
            { label: 'Stock Inventory', href: '/stocks/inventory', icon: Archive },
            { label: 'Contract Price Maintenance', href: '/stocks/contract-prices', icon: File },
        ],
        'ledger': [
            { label: 'View Ledger', href: '/', icon: Book },
            { label: 'New Entry', href: '/', icon: FileText },
        ],
        'utilities': [
            {
                label: 'Set Up',
                icon: Settings,
                subMenuItems: [
                    {
                        label: 'User Group & Maintenance',
                        href: '/utilities/set-up/user-group-maintenance',
                        icon: Users,
                    },
                    {
                        label: 'Company Details',
                        href: '/utilities/set-up/company-details',
                        icon: BuildingIcon,
                    },
                    {
                        label: 'Default Tables',
                        href: '/utilities/set-up/masters',
                        icon: Table,
                    },
                ],
            },
            {
                label: 'Data Import Center',
                href: '/utilities/data-import-center',
                icon: Database,
            },
        ],
        'support': [{ label: 'Help Center', href: '/', icon: LifeBuoy }],
        'point-of-sale': [
            {
                label: 'Cash Sales',
                href: '/point-of-sale/cash-sales',
                icon: Banknote,
            },
            {
                label: 'Account Sales',
                href: '/point-of-sale/account-sales',
                icon: CreditCard,
            },
            {
                label: 'View Sales',
                icon: ShoppingCartIcon,
                subMenuItems: [
                    {
                        label: 'Cash Sales',
                        href: '/point-of-sale/cash-sales/view-sales',
                        icon: Banknote,
                    },
                    {
                        label: 'Account Sales',
                        href: '/point-of-sale/account-sales/view-sales/invoices',
                        icon: CreditCard,
                    },
                ],
            },
            { label: 'Credit Note', href: '/processing/credit-note', icon: FileUp },
            {
                label: 'POS Set Up',
                icon: Wrench,
                subMenuItems: [
                    { label: 'Default Settings', href: '/point-of-sale/pos-set-up/default-settings', icon: Settings },
                    {
                        label: 'Slip Details & Laybye Contracts',
                        href: '/point-of-sale/pos-set-up/slip-details',
                        icon: ScrollText,
                    },
                    { label: 'Define Scan Codes', href: '/point-of-sale/pos-set-up/define-scan-codes', icon: QrCode },
                ],
            },
            {
                label: 'Sales Report',
                icon: Clipboard,
                subMenuItems: [
                    {
                        label: 'Stock Wise Sales',
                        href: '/point-of-sale/reports/stock-wise',
                        icon: ShoppingCart,
                    },
                    {
                        label: 'Category Wise Sales',
                        href: '/point-of-sale/reports/category-wise',
                        icon: Grid,
                    },
                    {
                        label: 'Debtor Wise Sales',
                        href: '/point-of-sale/reports/debtor-wise',
                        icon: User,
                    },
                ],
            },
            {
                label: 'Loyalty',
                icon: Star,
                subMenuItems: [
                    {
                        label: 'Memberships',
                        href: '/loyalty/memberships',
                        icon: Award,
                    },
                    {
                        label: 'Cards',
                        href: '/loyalty/cards',
                        icon: CreditCard,
                    },
                    {
                        label: 'Transactions',
                        href: '/loyalty/transactions',
                        icon: Wallet,
                    },
                    {
                        label: 'Reports',
                        href: '/loyalty/reports/transaction-summary',
                        icon: NotepadText,
                    },
                ],
            },
        ],
        'windows': [{ label: 'Open Window', href: '/', icon: MonitorDot }],
        'help': [
            { label: 'FAQ', href: '/', icon: CircleHelp },
            { label: 'Contact', href: '/', icon: MessageCircle },
        ],
        'shortcuts': [{ label: 'My Shortcuts', href: '/', icon: ClipboardList }],
    },
});

export default getMenuData;
