// import { UserTypesType } from '@/api-queries/user';
// import { UserGroupPermissionDetails } from '@/api-queries/user-groups/user-group-permissions';
// import { hasPermission } from '@/components/permission-guards';
// import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
// import type { LucideIcon } from 'lucide-react';
// import {
//     ArrowRightLeft,
//     Banknote,
//     BarChart,
//     Bell,
//     Book,
//     Calculator,
//     CalendarDays,
//     CircleHelp,
//     ClipboardCheck,
//     ClipboardList,
//     CreditCard,
//     FileSearch,
//     FileText,
//     HandCoins,
//     LifeBuoy,
//     Megaphone,
//     MessageCircle,
//     MonitorDot,
//     QrCode,
//     Receipt,
//     RefreshCw,
//     Settings,
//     ShieldCheck,
//     ShoppingCart,
//     TruckElectricIcon,
//     UserCog,
//     UserX,
//     Wallet,
//     Wrench,
//     ScrollText,
//     Users,
//     ShoppingCartIcon,
//     BuildingIcon,
//     Table,
//     FileDown,
//     FileUp,
//     Archive,
//     Database,
//     File,
//     Clipboard,
//     Grid,
//     User,
//     Star,
//     Award,
//     NotepadText,
//     ArrowLeftRight,
//     UsersRound,
//     Notebook,
//     Percent,
//     Vault,
//     TruckElectric,
//     HelpCircle,
//     Settings2,
//     Barcode,
//     DollarSign,
// } from 'lucide-react';

// export interface TopMenuItem {
//     id: string;
//     label: string;
//     href?: string;
// }

// export interface SubmenuAction {
//     label: string;
//     href?: string;
//     icon: LucideIcon;
//     subMenuItems?: SubmenuAction[];
// }

// export const getMenuData = (
//     authUserType: UserTypesType | undefined,
//     userGroupPermissions: UserGroupPermissionDetails[],
// ): {
//     topMenuItems: TopMenuItem[];
//     actionsByTabId: Record<string, SubmenuAction[]>;
// } => {
//     const isMenuPermission = (key: string) =>
//         hasPermission(userGroupPermissions, key, [SYSTEM_PERMISSIONS.SHOW_IN_MENU]);
//     console.log("user permissions",userGroupPermissions)
//     console.log("auth user type",authUserType)
//     return {
//         topMenuItems:
//             authUserType === 'COMPANY-DEBTOR-USER'
//                 ? [
//                       ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.code)
//                           ? [{ id: 'processing', label: 'Processing' }]
//                           : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.STOCK.code) ? [{ id: 'stock', label: 'Stock' }] : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.code)
//                           ? [{ id: 'utilities', label: 'Utilities' }]
//                           : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.code)
//                           ? [{ id: 'point-of-sale', label: 'Point of Sale' }]
//                           : []),
//                   ]
//                 : [
//                       ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.code)
//                           ? [{ id: 'processing', label: 'Processing' }]
//                           : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.code) ? [{ id: 'debtors', label: 'Debtors' }] : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.code)
//                           ? [{ id: 'creditors', label: 'Creditors' }]
//                           : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.STOCK.code) ? [{ id: 'stock', label: 'Stock' }] : []),
//                       //   { id: 'ledger', label: 'Ledger' },
//                       ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.code) &&
//                         (authUserType === 'COMPANY-USER' || authUserType !== 'WAREHOUSE-USER')
//                         ? [{ id: 'utilities', label: 'Utilities' }]
//                         : []),
//                       ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.code)
//                           ? [{ id: 'point-of-sale', label: 'Point of Sale' }]
//                           : []),
//                       //   { id: 'support', label: 'Support', href: '/' },
//                       //   { id: 'windows', label: 'Windows', href: '/' },
//                       //   { id: 'help', label: 'Help' },
//                       //   { id: 'shortcuts', label: 'Shortcuts', href: '/' },
//                   ],
//                   //@ts-ignore    
//         actionsByTabId:
//             authUserType === 'COMPANY-DEBTOR-USER'
//                 ? // ------ COMPANY DEBTOR USER ---------
//                   {
//                       'processing': [
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code)
//                               ? [
//                                     {
//                                         label: 'Good Receivings',
//                                         href: '/processing/goods-receiving',
//                                         icon: TruckElectricIcon,
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RETURN.code)
//                               ? [{ label: 'Goods Return', href: '/processing/goods-return', icon: FileDown },
//                            ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code) ||
//                            isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code) ||
//                            isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code) ||
//                            isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
//                                ? [
//                                      {
//                                          label: 'NST',
//                                          icon: Percent,
//                                          subMenuItems: [
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Allocations',
//                                                            href: '/processing/nst',
//                                                            icon: ClipboardList,
//                                                        },
//                                                    ]
//                                                  : []),
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Discount Recommendations',
//                                                            href: '/processing/nst/candidates',
//                                                            icon: Percent,
//                                                        },
//                                                    ]
//                                                  : []),
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Approval Rules',
//                                                            href: '/processing/nst/rules',
//                                                            icon: ShieldCheck,
//                                                        },
//                                                    ]
//                                                  : []),
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Report',
//                                                            href: '/processing/nst/report',
//                                                            icon: BarChart,
//                                                        },
//                                                    ]
//                                                  : []),
//                                          ],
//                                      },
//                                  ]
//                                : [])]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
//                               ? [{ label: 'Goods Discount', href: '/processing/goods-discount', icon: Percent }]
//                               : []),
//                             //   ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code)
//                             //   ? [
//                             //         {
//                             //             label: 'Good Receivings Claim',
//                             //             href: '/processing/claim',
//                             //             icon: TruckElectricIcon,
//                             //         },
//                             //     ]
//                             //   : []),
//                       ],
//                       'stock': [
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code)
//                               ? [
//                                     { label: 'View Stocks', href: '/stocks', icon: ShoppingCart },
//                                     { label: 'Add Stock Item', href: '/stocks?action=true', icon: ClipboardCheck },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
//                               ? [{ label: 'Stock Inventory', href: '/stocks/inventory', icon: Archive }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.CONTRACT_PRICE_MAINTENANCE.code)
//                               ? [{ label: 'Contract Price Maintenance', href: '/stocks/contract-prices', icon: File }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
//                               ? [{ label: 'Inventory Summary', href: "/inventory-summary", icon: File }]
//                               : []),
//                       ],
                      
//                                 'utilities': [
//                                     ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.SETUP.code)
//                                         ? [
//                                               {
//                                                   label: 'Set Up',
//                                                   icon: Settings,
//                                                   subMenuItems: [
//                                                       {
//                                                           label: 'User Group & Maintenance',
//                                                           href: '/utilities/set-up/user-group-maintenance',
//                                                           icon: Users,
//                                                       },
//                                                       ...(isMenuPermission(
//                                                           SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.code,
//                                                       )
//                                                           ? [
//                                                                 {
//                                                                     label: 'Company Details',
//                                                                     href: '/utilities/set-up/company-details',
//                                                                     icon: BuildingIcon,
//                                                                 },
//                                                             ]
//                                                           : []),
//                                                       ...(isMenuPermission(
//                                                           SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.code,
//                                                       )
//                                                           ? [
//                                                                 {
//                                                                     label: 'Default Tables',
//                                                                     href: '/utilities/set-up/masters',
//                                                                     icon: Table,
//                                                                 },
//                                                             ]
//                                                           : []),
//                                                   ],
//                                               },
//                                           ]
//                                         : []),
//                                     // ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.code)
//                                     //     ? [
//                                     //           {
//                                     //               label: 'Data Import Center',
//                                     //               href: '/utilities/data-import-center',
//                                     //               icon: Database,
//                                     //           },
//                                     //           {
//                                     //               label: 'File Drive',
//                                     //               href: '/utilities/file-drive',
//                                     //               icon: Database,
//                                     //           },
//                                     //           {
//                                     //               label: 'Settings',
//                                     //               href: '/utilities/settings',
//                                     //               icon: Settings2,
//                                     //           },
//                                     //       ]
//                                     //     : []),
//                                     ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.LABELS.code)
//                                         ? [
//                                             {
//                                                 label: 'Labels',
//                                                 href: '/utilities/labels',
//                                                 icon: Barcode,
//                                             },
//                                         ]
//                                         : []),
//                                     ...(isMenuPermission(
//                                         SYSTEM_MODULES.UTILITIES.SETUP.MODULE_PARAMETERS.USER_GROUP_AND_MAINTENANCE
//                                             .USERS.code,
//                                     )
//                                         ? [
//                                               {
//                                                   label: 'Tills Report',
//                                                   href: '/utilities/set-up/users-till-report',
//                                                   icon: Notebook,
//                                               },
//                                               {
//                                                   label: 'Company Safes',
//                                                   icon: Vault,
//                                                   subMenuItems: [
//                                                       {
//                                                           label: 'Safes',
//                                                           href: '/utilities/safes/company-safes',
//                                                           icon: Vault,
//                                                       },
//                                                       {
//                                                           label: 'Vendors',
//                                                           href: '/utilities/safes/vendors',
//                                                           icon: User,
//                                                       },
//                                                       {
//                                                           label: 'Transactions',
//                                                           href: '/utilities/safes/transactions',
//                                                           icon: ArrowLeftRight,
//                                                       },
//                                                   ],
//                                               },
//                                           ]
//                                         : []),
//                                 ],

//                       'point-of-sale': [
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
//                               ? [
//                                     {
//                                         label: 'Cash Sales',
//                                         href: '/point-of-sale/cash-sales',
//                                         icon: Banknote,
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_REFUND.code)
//                               ? [
//                                     {
//                                         label: 'Cash Refund',
//                                         href: '/point-of-sale/cash-refund',
//                                         icon: ArrowLeftRight,
//                                     },
//                                 ]
//                               : []),

//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code) ||
//                           isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
//                               ? [
//                                     {
//                                         label: 'View Sales',
//                                         icon: ShoppingCartIcon,
//                                         subMenuItems: [
//                                             ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
//                                                 ? [
//                                                       {
//                                                           label: 'Cash Sales',
//                                                           href: '/point-of-sale/cash-sales/view-sales',
//                                                           icon: Banknote,
//                                                       },
//                                                   ]
//                                                 : []),
//                                         ],
//                                     },
//                                 ]
//                               : []),

//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code)
//                               ? [
//                                     {
//                                         label: 'Loyalty',
//                                         icon: UsersRound,
//                                         subMenuItems: [
//                                             {
//                                                 label: 'Memberships',
//                                                 href: '/loyalty/memberships',
//                                                 icon: Award,
//                                             },
//                                             {
//                                                 label: 'Cards',
//                                                 href: '/loyalty/cards',
//                                                 icon: CreditCard,
//                                             },
//                                             {
//                                                 label: 'Transactions',
//                                                 href: '/loyalty/transactions',
//                                                 icon: Wallet,
//                                             },
//                                             {
//                                                 label: 'Reports',
//                                                 href: '/loyalty/reports/transaction-summary',
//                                                 icon: NotepadText,
//                                             },
//                                         ],
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.PROMOTIONS.code)
//                               ? [{ label: 'Promotions', href: '/promotions', icon: Star }]
//                               : []),
//                       ],
//                   }
//                 : {
//                       'processing': [
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code)
//                               ? [
//                                     {
//                                         label: 'Good Receivings',
//                                         href: '/processing/goods-receiving',
//                                         icon: TruckElectricIcon,
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RETURN.code)
//                               ? [{ label: 'Goods Return', href: '/processing/goods-return', icon: FileDown },
//                            ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code) ||
//                            isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code) ||
//                            isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code) ||
//                            isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
//                                ? [
//                                      {
//                                          label: 'NST',
//                                          icon: Percent,
//                                          subMenuItems: [
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Allocations',
//                                                            href: '/processing/nst',
//                                                            icon: ClipboardList,
//                                                        },
//                                                    ]
//                                                  : []),
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Discount Recommendations',
//                                                            href: '/processing/nst/candidates',
//                                                            icon: Percent,
//                                                        },
//                                                    ]
//                                                  : []),
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Approval Rules',
//                                                            href: '/processing/nst/rules',
//                                                            icon: ShieldCheck,
//                                                        },
//                                                    ]
//                                                  : []),
//                                              ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
//                                                  ? [
//                                                        {
//                                                            label: 'Report',
//                                                            href: '/processing/nst/report',
//                                                            icon: BarChart,
//                                                        },
//                                                    ]
//                                                  : []),
//                                          ],
//                                      },
//                                  ]
//                                : [])]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.DEBIT_NOTE.code)
//                               ? [{ label: 'Debit Note', href: '/processing/debit-note', icon: FileDown }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
//                               ? [{ label: 'Goods Discount', href: '/processing/goods-discount', icon: Percent }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
//                               ? [{ label: 'Goods Receiving Claims', href: '/processing/claim', icon: DollarSign }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
//                               ? [{ label: 'Supplier Deal Price', href: '/processing/supplier-deals', icon: HandCoins }]
//                               : []),
//                       ],
//                       'debtors': [
//                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.MAINTENANCE.code)
//                               ? [{ label: 'Maintenance', href: '/debtors/maintenance', icon: UserCog }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.RECEIPTS.code)
//                               ? [{ label: 'Receipts', href: '/debtors/receipts', icon: Receipt }]
//                               : []),
//                           // { label: 'Cash Deposits', href: '/', icon: Wallet },
//                           // { label: 'Deposit Refunds', href: '/', icon: HandCoins },
//                           // { label: 'Journals', href: '/', icon: Calculator },
//                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.ALLOCATIONS.code)
//                               ? [{ label: 'Allocations', href: '/debtors/allocations', icon: ArrowRightLeft }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.TRANSACTIONS.code)
//                               ? [{ label: 'Transactions', href: '/debtors/transactions', icon: CreditCard }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.ENQUIRIES.code)
//                               ? [{ label: 'Enquiries', href: '/debtors/enquiries', icon: HelpCircle }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.TRANSACTIONS.code)
//                               ? [{ label: 'Customer Relations', href: '/debtors/customer-relations', icon: Users }]
//                               : []),
//                           // { label: 'Enquiries', href: '/', icon: FileSearch },
//                           // { label: 'Reports', href: '/', icon: BarChart },
//                           // { label: 'Interest Charging', href: '/', icon: CreditCard },
//                           // { label: 'Recurring Charges', href: '/', icon: RefreshCw },
//                           // { label: 'Marketing', href: '/', icon: Megaphone },
//                           // { label: 'Credit Control', href: '/', icon: ShieldCheck },
//                           // { label: 'Notifications', href: '/', icon: Bell },
//                           // { label: 'Close Debtor Period', href: '/', icon: UserX },
//                           // { label: 'Month End', href: '/', icon: CalendarDays },
//                       ],
//                       'creditors': [
//                           ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.MAINTENANCE.code)
//                               ? [{ label: 'Maintenance', href: '/creditors/maintenance', icon: UserCog }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.TRANSACTIONS.code)
//                               ? [{ label: 'Transactions', href: '/creditors/transactions', icon: CreditCard }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.ENQUIRIES.code)
//                               ? [{ label: 'Enquiries', href: '/creditors/enquiries', icon: HelpCircle }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.TRANSACTIONS.code)
//                               ? [{ label: 'Customer Relations', href: '/creditors/customer-relations', icon: Users }]
//                               : []),
//                           // { label: 'Payments', href: '/', icon: Banknote },
//                           // { label: 'Journals', href: '/', icon: Calculator },
//                           // { label: 'Allocations', href: '/', icon: ArrowRightLeft },
//                           // { label: 'Enquiries', href: '/', icon: FileSearch },
//                           // { label: 'Reports', href: '/', icon: BarChart },
//                           // { label: 'Payment Run and Reconciliation', href: '/', icon: FileText },
//                           // { label: 'Close Creditor Period', href: '/', icon: UserX },
//                           // { label: 'Month End', href: '/', icon: CalendarDays },
//                       ],
//                       'stock': [
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code)
//                               ? [
//                                     { label: 'View Stocks', href: '/stocks', icon: ShoppingCart },
//                                     { label: 'Add Stock Item', href: '/stocks?action=true', icon: ClipboardCheck },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
//                               ? [{ label: 'Stock Inventory', href: '/stocks/inventory', icon: Archive }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
//                               ? [{ label: 'Inventory Summary', href: '/inventory-summary', icon: Archive }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.CONTRACT_PRICE_MAINTENANCE.code)
//                               ? [{ label: 'Contract Price Maintenance', href: '/stocks/contract-prices', icon: File }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.STOCK.ENQUIRIES.code)
//                               ? [{ label: 'Enquiries', href: '/stocks/enquiries', icon: HelpCircle }]
//                               : []),
//                       ],
//                       //   'ledger': [
//                       //       // { label: 'View Ledger', href: '/', icon: Book },
//                       //       // { label: 'New Entry', href: '/', icon: FileText },
//                       //   ],
//                       ...(authUserType === 'WAREHOUSE-USER'
//                           ? {}
//                           : {
//                                 utilities: [
//                                     {
//                                         label: 'Set Up',
//                                         icon: Settings,
//                                         subMenuItems: [
//                                             {
//                                                 label: 'User Group & Maintenance',
//                                                 href: '/utilities/set-up/user-group-maintenance',
//                                                 icon: Users,
//                                             },
//                                             ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.code)
//                                                 ? [
//                                                       {
//                                                           label: 'Company Details',
//                                                           href: '/utilities/set-up/company-details',
//                                                           icon: BuildingIcon,
//                                                       },
//                                                   ]
//                                                 : []),
//                                             ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.code)
//                                                 ? [
//                                                       {
//                                                           label: 'Default Tables',
//                                                           href: '/utilities/set-up/masters',
//                                                           icon: Table,
//                                                       },
//                                                   ]
//                                                 : []),
//                                         ],
//                                     },
//                                     {
//                                         label: 'Data Import Center',
//                                         href: '/utilities/data-import-center',
//                                         icon: Database,
//                                     },
//                                     {
//                                         label: 'File Drive',
//                                         href: '/utilities/file-drive',
//                                         icon: Database,
//                                     },
//                                     {
//                                         label: 'Labels',
//                                         href: '/utilities/labels',
//                                         icon: Barcode,
//                                     },
//                                     {
//                                         label: 'Settings',
//                                         href: '/utilities/settings',
//                                         icon: Settings2,
//                                     },
//                                     // {
//                                     //     label: 'File Upload Center',
//                                     //     href: '/file-imports',
//                                     //     icon: File,
//                                     // },
//                                     ...(isMenuPermission(
//                                         SYSTEM_MODULES.UTILITIES.SETUP.MODULE_PARAMETERS.USER_GROUP_AND_MAINTENANCE
//                                             .USERS.code,
//                                     )
//                                         ? [
//                                               {
//                                                   label: 'Tills Report',
//                                                   href: '/utilities/set-up/users-till-report',
//                                                   icon: Notebook,
//                                               },
//                                               {
//                                                   label: 'Company Safes',
//                                                   icon: Vault,
//                                                   subMenuItems: [
//                                                       {
//                                                           label: 'Safes',
//                                                           href: '/utilities/safes/company-safes',
//                                                           icon: Vault,
//                                                       },
//                                                       {
//                                                           label: 'Vendors',
//                                                           href: '/utilities/safes/vendors',
//                                                           icon: User,
//                                                       },
//                                                       {
//                                                           label: 'Transactions',
//                                                           href: '/utilities/safes/transactions',
//                                                           icon: ArrowLeftRight,
//                                                       },
//                                                   ],
//                                               },
//                                           ]
//                                         : []),
//                                 ],
//                             }),
//                       'point-of-sale': [
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
//                               ? [
//                                     {
//                                         label: 'Cash Sales',
//                                         href: '/point-of-sale/cash-sales',
//                                         icon: Banknote,
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_REFUND.code)
//                               ? [
//                                     {
//                                         label: 'Cash Refund',
//                                         href: '/point-of-sale/cash-refund',
//                                         icon: ArrowLeftRight,
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code)
//                               ? [
//                                     {
//                                         label: 'Account Sales',
//                                         href: '/point-of-sale/account-sales',
//                                         icon: CreditCard,
//                                     },
//                                 ]
//                               : []),

//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code) ||
//                           isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
//                               ? [
//                                     {
//                                         label: 'View Sales',
//                                         icon: ShoppingCartIcon,
//                                         subMenuItems: [
//                                             ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
//                                                 ? [
//                                                       {
//                                                           label: 'Cash Sales',
//                                                           href: '/point-of-sale/cash-sales/view-sales',
//                                                           icon: Banknote,
//                                                       },
//                                                   ]
//                                                 : []),
//                                             ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code)
//                                                 ? [
//                                                       {
//                                                           label: 'Account Sales',
//                                                           href: '/point-of-sale/account-sales/view-sales/invoices',
//                                                           icon: CreditCard,
//                                                       },
//                                                   ]
//                                                 : []),
//                                         ],
//                                     },
//                                 ]
//                               : []),

//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CREDIT_NOTES.code)
//                               ? [{ label: 'Credit Note', href: '/processing/credit-note', icon: FileUp }]
//                               : []),
//                           //   ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.code)
//                           //       ? [
//                           //             {
//                           //                 label: 'POS Set Up',
//                           //                 icon: Wrench,
//                           //                 subMenuItems: [
//                           //                     ...(isMenuPermission(
//                           //                         SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.DEFAULT_SETTINGS.code,
//                           //                     )
//                           //                         ? [
//                           //                               {
//                           //                                   label: 'Default Settings',
//                           //                                   href: '/point-of-sale/pos-set-up/default-settings',
//                           //                                   icon: Settings,
//                           //                               },
//                           //                           ]
//                           //                         : []),
//                           //                     ...(isMenuPermission(
//                           //                         SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.SLIP_DETAILS_AND_LAYBYE_CONTRACTS
//                           //                             .code,
//                           //                     )
//                           //                         ? [
//                           //                               {
//                           //                                   label: 'Slip Details & Laybye Contracts',
//                           //                                   href: '/point-of-sale/pos-set-up/slip-details',
//                           //                                   icon: ScrollText,
//                           //                               },
//                           //                           ]
//                           //                         : []),
//                           //                     ...(isMenuPermission(
//                           //                         SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.DEFAULT_SCAN_CODES.code,
//                           //                     )
//                           //                         ? [
//                           //                               {
//                           //                                   label: 'Define Scan Codes',
//                           //                                   href: '/point-of-sale/pos-set-up/define-scan-codes',
//                           //                                   icon: QrCode,
//                           //                               },
//                           //                           ]
//                           //                         : []),
//                           //                 ],
//                           //             },
//                           //         ]
//                           //       : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.SALES_REPORT.code)
//                               ? [
//                                     {
//                                         label: 'Sales Report',
//                                         icon: Clipboard,
//                                         subMenuItems: [
//                                             {
//                                                 label: 'Stock Wise Sales',
//                                                 href: '/point-of-sale/reports/stock-wise',
//                                                 icon: ShoppingCart,
//                                             },
//                                             {
//                                                 label: 'Category Wise Sales',
//                                                 href: '/point-of-sale/reports/category-wise',
//                                                 icon: Grid,
//                                             },
//                                             {
//                                                 label: 'Debtor Wise Sales',
//                                                 href: '/point-of-sale/reports/debtor-wise',
//                                                 icon: User,
//                                             },
//                                         ],
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code)
//                               ? [
//                                     {
//                                         label: 'Loyalty',
//                                         icon: UsersRound,
//                                         subMenuItems: [
//                                             {
//                                                 label: 'Memberships',
//                                                 href: '/loyalty/memberships',
//                                                 icon: Award,
//                                             },
//                                             {
//                                                 label: 'Cards',
//                                                 href: '/loyalty/cards',
//                                                 icon: CreditCard,
//                                             },
//                                             {
//                                                 label: 'Transactions',
//                                                 href: '/loyalty/transactions',
//                                                 icon: Wallet,
//                                             },
//                                             {
//                                                 label: 'Reports',
//                                                 href: '/loyalty/reports/transaction-summary',
//                                                 icon: NotepadText,
//                                             },
//                                         ],
//                                     },
//                                 ]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.PROMOTIONS.code)
//                               ? [{ label: 'Promotions', href: '/promotions', icon: Star }]
//                               : []),
//                           ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.SALES_DISCOUNT.code)
//                               ? [{ label: 'Sales Discount', href: '/point-of-sale/sales-discount', icon: Percent }]
//                               : []),
//                       ],
//                       //   'support': [{ label: 'Help Center', href: '/', icon: LifeBuoy }],
//                       //   'windows': [{ label: 'Open Window', href: '/', icon: MonitorDot }],
//                       //   'help': [
//                       //       { label: 'FAQ', href: '/', icon: CircleHelp },
//                       //       { label: 'Contact', href: '/', icon: MessageCircle },
//                       //   ],
//                       //   'shortcuts': [{ label: 'My Shortcuts', href: '/', icon: ClipboardList }],
//                   },
//     };
// };

// export default getMenuData;
import { UserTypesType } from '@/api-queries/user';
import { UserGroupPermissionDetails } from '@/api-queries/user-groups/user-group-permissions';
import { hasPermission } from '@/components/permission-guards';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowRightLeft,
    Banknote,
    BarChart,
    Bell,
    Book,
    Calculator,
    CalendarClock,
    CalendarDays,
    CircleHelp,
    ClipboardCheck,
    ClipboardList,
    CreditCard,
    FileSearch,
    FileText,
    Fingerprint,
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
    Truck,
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
    ArrowLeftRight,
    UsersRound,
    Notebook,
    Percent,
    Vault,
    TruckElectric,
    HelpCircle,
    Settings2,
    Barcode,
    DollarSign,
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

const COMPANY_CONTEXT_KEY = 'companyContext';

const getStoredCompanyContext = (): { isChildCompany?: boolean; [key: string]: any } | null => {
    if (typeof window === 'undefined') return null;
    try {
        const raw = localStorage.getItem(COMPANY_CONTEXT_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
};

export const getMenuData = (
    authUserType: UserTypesType | undefined,
    userGroupPermissions: UserGroupPermissionDetails[],
): {
    topMenuItems: TopMenuItem[];
    actionsByTabId: Record<string, SubmenuAction[]>;
} => {
    const isMenuPermission = (key: string) =>
        hasPermission(userGroupPermissions, key, [SYSTEM_PERMISSIONS.SHOW_IN_MENU]);
    console.log("user permissions",userGroupPermissions)
    console.log("auth user type",authUserType)

    const companyContext = getStoredCompanyContext();
    const isChildCompany = companyContext?.isChildCompany === true;

    return {
        topMenuItems:
            authUserType === 'COMPANY-DEBTOR-USER'
                ? [
                      ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.code)
                          ? [{ id: 'processing', label: 'Processing' }]
                          : []),
                      ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.STATEMENTS.code)
                          ? [{ id: 'debtors', label: 'Debtors' }]
                          : []),
                      ...(isMenuPermission(SYSTEM_MODULES.STOCK.code) ? [{ id: 'stock', label: 'Stock' }] : []),
                      ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.code)
                          ? [{ id: 'utilities', label: 'Utilities' }]
                          : []),
                      ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.code)
                          ? [{ id: 'point-of-sale', label: 'Point of Sale' }]
                          : []),
                  ]
                : [
                      ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.code)
                          ? [{ id: 'processing', label: 'Processing' }]
                          : []),
                      ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.code) ? [{ id: 'debtors', label: 'Debtors' }] : []),
                      ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.code)
                          ? [{ id: 'creditors', label: 'Creditors' }]
                          : []),
                      ...(isMenuPermission(SYSTEM_MODULES.STOCK.code) ? [{ id: 'stock', label: 'Stock' }] : []),
                      //   { id: 'ledger', label: 'Ledger' },
                      ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.code) &&
                        (authUserType === 'COMPANY-USER' || authUserType !== 'WAREHOUSE-USER')
                        ? [{ id: 'utilities', label: 'Utilities' }]
                        : []),
                      ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.code)
                          ? [{ id: 'point-of-sale', label: 'Point of Sale' }]
                          : []),
                      //   { id: 'support', label: 'Support', href: '/' },
                      //   { id: 'windows', label: 'Windows', href: '/' },
                      //   { id: 'help', label: 'Help' },
                      //   { id: 'shortcuts', label: 'Shortcuts', href: '/' },
                  ],
                  //@ts-ignore    
        actionsByTabId:
            authUserType === 'COMPANY-DEBTOR-USER'
                ? // ------ COMPANY DEBTOR USER ---------
                  {
                      'processing': [
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code)
                              ? [
                                    {
                                        label: 'Good Receivings',
                                        href: '/processing/goods-receiving',
                                        icon: TruckElectricIcon,
                                    },
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RETURN.code)
                              ? [{ label: 'Goods Return', href: '/processing/goods-return', icon: FileDown },
                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
                               ? [
                                     {
                                         label: 'NST',
                                         icon: Percent,
                                         subMenuItems: [
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code)
                                                 ? [
                                                       {
                                                           label: 'Allocations',
                                                           href: '/processing/nst',
                                                           icon: ClipboardList,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code)
                                                 ? [
                                                       {
                                                           label: 'Discount Recommendations',
                                                           href: '/processing/nst/candidates',
                                                           icon: Percent,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code)
                                                 ? [
                                                       {
                                                           label: 'Approval Rules',
                                                           href: '/processing/nst/rules',
                                                           icon: ShieldCheck,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
                                                 ? [
                                                       {
                                                           label: 'Report',
                                                           href: '/processing/nst/report',
                                                           icon: BarChart,
                                                       },
                                                   ]
                                                 : []),
                                         ],
                                     },
                                 ]
                               : [])]
                              : []),
                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
                              ? [{ label: 'Goods Discount', href: '/processing/goods-discount', icon: Percent }]
                              : []),
                           ...(isMenuPermission(
                               SYSTEM_MODULES.PROCESSING.STORE_ORDERS.code,
                           ) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.STORE_ORDER_SETUP.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.DELIVERY_SCHEDULE.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.DISPATCH_AND_RECEIPT.code)
                               ? [
                                     {
                                         label: 'Store Orders',
                                         icon: ShoppingCart,
                                         subMenuItems: [
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.STORE_ORDERS.code)
                                                 ? [
                                                       {
                                                           label: 'Store Orders',
                                                           href: '/processing/store-orders',
                                                           icon: ShoppingCart,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.STORE_ORDER_SETUP.code)
                                                 ? [
                                                       {
                                                           label: 'Store Order Setup',
                                                           href: '/processing/store-orders/setup',
                                                           icon: Settings,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.DELIVERY_SCHEDULE.code)
                                                 ? [
                                                       {
                                                           label: 'Delivery Schedule',
                                                           href: '/processing/store-orders/delivery-schedule',
                                                           icon: CalendarClock,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.DISPATCH_AND_RECEIPT.code)
                                                 ? [
                                                       {
                                                           label: 'Dispatch & Receipt',
                                                           href: '/processing/store-orders/dispatch-receipt',
                                                           icon: Truck,
                                                       },
                                                   ]
                                                 : []),
                                         ],
                                     },
                                 ]
                               : []),
                            //   ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code)
                            //   ? [
                            //         {
                            //             label: 'Good Receivings Claim',
                            //             href: '/processing/claim',
                            //             icon: TruckElectricIcon,
                            //         },
                            //     ]
                            //   : []),
                            ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.PURCHASE_ORDER.code)
                                ? [
                                      {
                                          label: 'Supplier Purchase Order',
                                          href: '/processing/purchase-orders',
                                          icon: ClipboardList,
                                      },
                                  ]
                                : []),
                            ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.SHORTAGE_REPORT.code) ||
                            isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.GOODS_RETURN_REPORT.code) ||
                            isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.BARCODE_MISMATCH_REPORT.code) ||
                            isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.REASON_MASTER.code)
                                ? [
                                      {
                                          label: 'Invoice Checking',
                                          icon: FileSearch,
                                          subMenuItems: [
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.SHORTAGE_REPORT.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Shortage Report',
                                                            href: '/processing/invoice-checking/shortage-report',
                                                            icon: FileText,
                                                        },
                                                    ]
                                                  : []),
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.GOODS_RETURN_REPORT.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Goods Return Report',
                                                            href: '/processing/invoice-checking/goods-return-report',
                                                            icon: Truck,
                                                        },
                                                    ]
                                                  : []),
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.BARCODE_MISMATCH_REPORT.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Barcode Mismatch Report',
                                                            href: '/processing/invoice-checking/barcode-mismatch-report',
                                                            icon: QrCode,
                                                        },
                                                    ]
                                                  : []),
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.REASON_MASTER.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Shortage/Return Reason Master',
                                                            href: '/processing/invoice-checking/reason-master',
                                                            icon: ClipboardCheck,
                                                        },
                                                    ]
                                                  : []),
                                          ],
                                      },
                                  ]
                                : []),
                      ],
                      'debtors': [
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.STATEMENTS.code)
                              ? [{ label: 'Statements', href: '/debtors/statements', icon: ScrollText }]
                              : []),
                      ],
                      'stock': [
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code)
                              ? [
                                    { label: 'View Stocks', href: '/stocks', icon: ShoppingCart },
                                    // ...(isChildCompany
                                    //     ? []
                                    //     : [{ label: 'Add Stock Item', href: '/stocks?action=true', icon: ClipboardCheck }]),
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
                              ? [{ label: 'Stock Inventory', href: '/stocks/inventory', icon: Archive }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.CONTRACT_PRICE_MAINTENANCE.code)
                              ? [{ label: 'Contract Price Maintenance', href: '/stocks/contract-prices', icon: File }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
                              ? [{ label: 'Inventory Summary', href: "/inventory-summary", icon: File }]
                              : []),
                      ],
                      
                                'utilities': [
                                    ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.SETUP.code)
                                        ? [
                                              {
                                                  label: 'Set Up',
                                                  icon: Settings,
                                                  subMenuItems: [
                                                      {
                                                          label: 'User Group & Maintenance',
                                                          href: '/utilities/set-up/user-group-maintenance',
                                                          icon: Users,
                                                      },
                                                      ...(isMenuPermission(
                                                          SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.code,
                                                      )
                                                          ? [
                                                                {
                                                                    label: 'Company Details',
                                                                    href: '/utilities/set-up/company-details',
                                                                    icon: BuildingIcon,
                                                                },
                                                            ]
                                                          : []),
                                                      ...(isMenuPermission(
                                                          SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.code,
                                                      )
                                                          ? [
                                                                {
                                                                    label: 'Default Tables',
                                                                    href: '/utilities/set-up/masters',
                                                                    icon: Table,
                                                                },
                                                            ]
                                                          : []),
                                                  ],
                                              },
                                          ]
                                        : []),
                                    ...(isMenuPermission(SYSTEM_MODULES.SECURITY.code)
                                        ? [
                                              {
                                                  label: 'Group / Supervisor Security',
                                                  href: '/security',
                                                  icon: ShieldCheck,
                                              },
                                              {
                                                  label: 'Fingerprint Enrollment',
                                                  href: '/security/fingerprint',
                                                  icon: Fingerprint,
                                              },
                                          ]
                                        : []),
                                    // ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.code)
                                    //     ? [
                                    //           {
                                    //               label: 'Data Import Center',
                                    //               href: '/utilities/data-import-center',
                                    //               icon: Database,
                                    //           },
                                    //           {
                                    //               label: 'File Drive',
                                    //               href: '/utilities/file-drive',
                                    //               icon: Database,
                                    //           },
                                    //           {
                                    //               label: 'Settings',
                                    //               href: '/utilities/settings',
                                    //               icon: Settings2,
                                    //           },
                                    //       ]
                                    //     : []),
                                    ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.LABELS.code)
                                        ? [
                                            {
                                                label: 'Labels',
                                                href: '/utilities/labels',
                                                icon: Barcode,
                                            },
                                        ]
                                        : []),
                                    ...(isMenuPermission(
                                        SYSTEM_MODULES.UTILITIES.SETUP.MODULE_PARAMETERS.USER_GROUP_AND_MAINTENANCE
                                            .USERS.code,
                                    )
                                        ? [
                                              {
                                                  label: 'Tills Report',
                                                  href: '/utilities/set-up/users-till-report',
                                                  icon: Notebook,
                                              },
                                              {
                                                  label: 'Company Safes',
                                                  icon: Vault,
                                                  subMenuItems: [
                                                      {
                                                          label: 'Safes',
                                                          href: '/utilities/safes/company-safes',
                                                          icon: Vault,
                                                      },
                                                      {
                                                          label: 'Vendors',
                                                          href: '/utilities/safes/vendors',
                                                          icon: User,
                                                      },
                                                      {
                                                          label: 'Transactions',
                                                          href: '/utilities/safes/transactions',
                                                          icon: ArrowLeftRight,
                                                      },
                                                  ],
                                              },
                                              
                                          ]
                                        : []),
                                        {
                                                label:"Report",
                                                icon:Notebook,
                                                subMenuItems:[
                                                    {
                                                       label:'X-Report',
                                                       href:'/utilities/reports/x-report',
                                                    },
                                                    {
                                                        label:'Pos-Report',
                                                        href:'/utilities/reports/pos-report'
                                                    }
                                                ]
                                              }
                                ],

                      'point-of-sale': [
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
                              ? [
                                    {
                                        label: 'Cash Sales',
                                        href: '/point-of-sale/cash-sales',
                                        icon: Banknote,
                                    },
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_REFUND.code)
                              ? [
                                    {
                                        label: 'Cash Refund',
                                        href: '/point-of-sale/cash-refund',
                                        icon: ArrowLeftRight,
                                    },
                                ]
                              : []),

                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code) ||
                          isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
                              ? [
                                    {
                                        label: 'View Sales',
                                        icon: ShoppingCartIcon,
                                        subMenuItems: [
                                            ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
                                                ? [
                                                      {
                                                          label: 'Cash Sales',
                                                          href: '/point-of-sale/cash-sales/view-sales',
                                                          icon: Banknote,
                                                      },
                                                  ]
                                                : []),
                                        ],
                                    },
                                ]
                              : []),

                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code)
                              ? [
                                    {
                                        label: 'Loyalty',
                                        icon: UsersRound,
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
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.PROMOTIONS.code)
                              ? [{ label: 'Promotions', href: '/promotions', icon: Star }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.EFT_NOTIFICATION.code)
                              ? [
                                    {
                                        label: 'EFT Notifications',
                                        href: '/eft-notifications',
                                        icon: Bell,
                                    },
                                ]
                              : []),
                      ],
                  }
                : {
                      'processing': [
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code)
                              ? [
                                    {
                                        label: 'Good Receivings',
                                        href: '/processing/goods-receiving',
                                        icon: TruckElectricIcon,
                                    },
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_RETURN.code)
                              ? [{ label: 'Goods Return', href: '/processing/goods-return', icon: FileDown },
                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
                               ? [
                                     {
                                         label: 'NST',
                                         icon: Percent,
                                         subMenuItems: [
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.ALLOCATIONS.code)
                                                 ? [
                                                       {
                                                           label: 'Allocations',
                                                           href: '/processing/nst',
                                                           icon: ClipboardList,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.CANDIDATES.code)
                                                 ? [
                                                       {
                                                           label: 'Discount Recommendations',
                                                           href: '/processing/nst/candidates',
                                                           icon: Percent,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.RULES.code)
                                                 ? [
                                                       {
                                                           label: 'Approval Rules',
                                                           href: '/processing/nst/rules',
                                                           icon: ShieldCheck,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.NST.REPORT.code)
                                                 ? [
                                                       {
                                                           label: 'Report',
                                                           href: '/processing/nst/report',
                                                           icon: BarChart,
                                                       },
                                                   ]
                                                 : []),
                                         ],
                                     },
                                 ]
                               : [])]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.DEBIT_NOTE.code)
                              ? [{ label: 'Debit Note', href: '/processing/debit-note', icon: FileDown }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
                              ? [{ label: 'Goods Discount', href: '/processing/goods-discount', icon: Percent }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
                              ? [{ label: 'Goods Receiving Claims', href: '/processing/claim', icon: DollarSign }]
                              : []),
                           ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code)
                              ? [{ label: 'Supplier Deal Price', href: '/processing/supplier-deals', icon: HandCoins }]
                              : []),
                           ...(isMenuPermission(
                               SYSTEM_MODULES.PROCESSING.STORE_ORDERS.code,
                           ) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.STORE_ORDER_SETUP.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.DELIVERY_SCHEDULE.code) ||
                           isMenuPermission(SYSTEM_MODULES.PROCESSING.DISPATCH_AND_RECEIPT.code)
                               ? [
                                     {
                                         label: 'Store Orders',
                                         icon: ShoppingCart,
                                         subMenuItems: [
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.STORE_ORDERS.code)
                                                 ? [
                                                       {
                                                           label: 'Store Orders',
                                                           href: '/processing/store-orders',
                                                           icon: ShoppingCart,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.STORE_ORDER_SETUP.code)
                                                 ? [
                                                       {
                                                           label: 'Store Order Setup',
                                                           href: '/processing/store-orders/setup',
                                                           icon: Settings,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.DELIVERY_SCHEDULE.code)
                                                 ? [
                                                       {
                                                           label: 'Delivery Schedule',
                                                           href: '/processing/store-orders/delivery-schedule',
                                                           icon: CalendarClock,
                                                       },
                                                   ]
                                                 : []),
                                             ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.DISPATCH_AND_RECEIPT.code)
                                                 ? [
                                                       {
                                                           label: 'Dispatch & Receipt',
                                                           href: '/processing/store-orders/dispatch-receipt',
                                                           icon: Truck,
                                                       },
                                                    ]
                                                  : []),
                                          ],
                                      },
                                  ]
                                : []),
                            ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.PURCHASE_ORDER.code)
                                ? [
                                      {
                                          label: 'Supplier Purchase Order',
                                          href: '/processing/purchase-orders',
                                          icon: ClipboardList,
                                      },
                                  ]
                                : []),
                            ...(isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.SHORTAGE_REPORT.code) ||
                            isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.GOODS_RETURN_REPORT.code) ||
                            isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.BARCODE_MISMATCH_REPORT.code) ||
                            isMenuPermission(SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.REASON_MASTER.code)
                                ? [
                                      {
                                          label: 'Invoice Checking',
                                          icon: FileSearch,
                                          subMenuItems: [
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.SHORTAGE_REPORT.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Shortage Report',
                                                            href: '/processing/invoice-checking/shortage-report',
                                                            icon: FileText,
                                                        },
                                                    ]
                                                  : []),
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.GOODS_RETURN_REPORT.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Goods Return Report',
                                                            href: '/processing/invoice-checking/goods-return-report',
                                                            icon: Truck,
                                                        },
                                                    ]
                                                  : []),
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.BARCODE_MISMATCH_REPORT.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Barcode Mismatch Report',
                                                            href: '/processing/invoice-checking/barcode-mismatch-report',
                                                            icon: QrCode,
                                                        },
                                                    ]
                                                  : []),
                                              ...(isMenuPermission(
                                                  SYSTEM_MODULES.PROCESSING.INVOICE_CHECKING.REASON_MASTER.code,
                                              )
                                                  ? [
                                                        {
                                                            label: 'Shortage/Return Reason Master',
                                                            href: '/processing/invoice-checking/reason-master',
                                                            icon: ClipboardCheck,
                                                        },
                                                    ]
                                                  : []),
                                          ],
                                      },
                                  ]
                                : []),
                       ],
                       'debtors': [
                           ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.MAINTENANCE.code)
                              ? [{ label: 'Maintenance', href: '/debtors/maintenance', icon: UserCog }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.RECEIPTS.code)
                              ? [{ label: 'Receipts', href: '/debtors/receipts', icon: Receipt }]
                              : []),
                          // { label: 'Cash Deposits', href: '/', icon: Wallet },
                          // { label: 'Deposit Refunds', href: '/', icon: HandCoins },
                          // { label: 'Journals', href: '/', icon: Calculator },
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.ALLOCATIONS.code)
                              ? [{ label: 'Allocations', href: '/debtors/allocations', icon: ArrowRightLeft }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.TRANSACTIONS.code)
                              ? [{ label: 'Transactions', href: '/debtors/transactions', icon: CreditCard }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.ENQUIRIES.code)
                              ? [{ label: 'Enquiries', href: '/debtors/enquiries', icon: HelpCircle }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.STATEMENTS.code)
                              ? [{ label: 'Statements', href: '/debtors/statements', icon: ScrollText }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.DEBTORS.TRANSACTIONS.code)
                              ? [{ label: 'Customer Relations', href: '/debtors/customer-relations', icon: Users }]
                              : []),
                          // { label: 'Enquiries', href: '/', icon: FileSearch },
                          // { label: 'Reports', href: '/', icon: BarChart },
                          // { label: 'Interest Charging', href: '/', icon: CreditCard },
                          // { label: 'Recurring Charges', href: '/', icon: RefreshCw },
                          // { label: 'Marketing', href: '/', icon: Megaphone },
                          // { label: 'Credit Control', href: '/', icon: ShieldCheck },
                          // { label: 'Notifications', href: '/', icon: Bell },
                          // { label: 'Close Debtor Period', href: '/', icon: UserX },
                          // { label: 'Month End', href: '/', icon: CalendarDays },
                      ],
                      'creditors': [
                          ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.MAINTENANCE.code)
                              ? [{ label: 'Maintenance', href: '/creditors/maintenance', icon: UserCog }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.TRANSACTIONS.code)
                              ? [{ label: 'Transactions', href: '/creditors/transactions', icon: CreditCard }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.ENQUIRIES.code)
                              ? [{ label: 'Enquiries', href: '/creditors/enquiries', icon: HelpCircle }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.CREDITORS.TRANSACTIONS.code)
                              ? [{ label: 'Customer Relations', href: '/creditors/customer-relations', icon: Users }]
                              : []),
                          // { label: 'Payments', href: '/', icon: Banknote },
                          // { label: 'Journals', href: '/', icon: Calculator },
                          // { label: 'Allocations', href: '/', icon: ArrowRightLeft },
                          // { label: 'Enquiries', href: '/', icon: FileSearch },
                          // { label: 'Reports', href: '/', icon: BarChart },
                          // { label: 'Payment Run and Reconciliation', href: '/', icon: FileText },
                          // { label: 'Close Creditor Period', href: '/', icon: UserX },
                          // { label: 'Month End', href: '/', icon: CalendarDays },
                      ],
                      'stock': [
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code)
                              ? [
                                    { label: 'View Stocks', href: '/stocks', icon: ShoppingCart },
                                    ...(isChildCompany
                                        ? []
                                        : [{ label: 'Add Stock Item', href: '/stocks?action=true', icon: ClipboardCheck }]),
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
                              ? [{ label: 'Stock Inventory', href: '/stocks/inventory', icon: Archive }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code)
                              ? [{ label: 'Inventory Summary', href: '/inventory-summary', icon: Archive }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.CONTRACT_PRICE_MAINTENANCE.code)
                              ? [{ label: 'Contract Price Maintenance', href: '/stocks/contract-prices', icon: File }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.STOCK.ENQUIRIES.code)
                              ? [{ label: 'Enquiries', href: '/stocks/enquiries', icon: HelpCircle }]
                              : []),
                      ],
                      //   'ledger': [
                      //       // { label: 'View Ledger', href: '/', icon: Book },
                      //       // { label: 'New Entry', href: '/', icon: FileText },
                      //   ],
                      ...(authUserType === 'WAREHOUSE-USER'
                          ? {}
                          : {
                                utilities: [
                                    {
                                        label: 'Set Up',
                                        icon: Settings,
                                        subMenuItems: [
                                            {
                                                label: 'User Group & Maintenance',
                                                href: '/utilities/set-up/user-group-maintenance',
                                                icon: Users,
                                            },
                                            ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.code)
                                                ? [
                                                      {
                                                          label: 'Company Details',
                                                          href: '/utilities/set-up/company-details',
                                                          icon: BuildingIcon,
                                                      },
                                                  ]
                                                : []),
                                            ...(isMenuPermission(SYSTEM_MODULES.UTILITIES.SETUP.DEFAULT_TABLES.code)
                                                ? [
                                                      {
                                                          label: 'Default Tables',
                                                          href: '/utilities/set-up/masters',
                                                          icon: Table,
                                                      },
                                                  ]
                                                : []),
                                        ],
                                    },
                                    {
                                        label: 'Data Import Center',
                                        href: '/utilities/data-import-center',
                                        icon: Database,
                                    },
                                    {
                                        label: 'File Drive',
                                        href: '/utilities/file-drive',
                                        icon: Database,
                                    },
                                    {
                                        label: 'Labels',
                                        href: '/utilities/labels',
                                        icon: Barcode,
                                    },
                                    {
                                        label: 'Settings',
                                        href: '/utilities/settings',
                                        icon: Settings2,
                                    },
                                    // {
                                    //     label: 'File Upload Center',
                                    //     href: '/file-imports',
                                    //     icon: File,
                                    // },
                                    ...(isMenuPermission(
                                        SYSTEM_MODULES.UTILITIES.SETUP.MODULE_PARAMETERS.USER_GROUP_AND_MAINTENANCE
                                            .USERS.code,
                                    )
                                        ? [
                                              {
                                                  label: 'Tills Report',
                                                  href: '/utilities/set-up/users-till-report',
                                                  icon: Notebook,
                                              },
                                              {
                                                  label: 'Company Safes',
                                                  icon: Vault,
                                                  subMenuItems: [
                                                      {
                                                          label: 'Safes',
                                                          href: '/utilities/safes/company-safes',
                                                          icon: Vault,
                                                      },
                                                      {
                                                          label: 'Vendors',
                                                          href: '/utilities/safes/vendors',
                                                          icon: User,
                                                      },
                                                      {
                                                          label: 'Transactions',
                                                          href: '/utilities/safes/transactions',
                                                          icon: ArrowLeftRight,
                                                      },
                                                  ],
                                              },
                                              {
                                                label:"Report",
                                                icon:Notebook,
                                                subMenuItems:[
                                                    {
                                                       label:'X-Report',
                                                       href:'/utilities/reports/x-report',
                                                    },
                                                    {
                                                        label:'Pos-Report',
                                                        href:'/utilities/reports/pos-report'
                                                    }
                                                ]
                                              }
                                          ]
                                        : []),
                                ],
                            }),
                      'point-of-sale': [
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
                              ? [
                                    {
                                        label: 'Cash Sales',
                                        href: '/point-of-sale/cash-sales',
                                        icon: Banknote,
                                    },
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_REFUND.code)
                              ? [
                                    {
                                        label: 'Cash Refund',
                                        href: '/point-of-sale/cash-refund',
                                        icon: ArrowLeftRight,
                                    },
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code)
                              ? [
                                    {
                                        label: 'Account Sales',
                                        href: '/point-of-sale/account-sales',
                                        icon: CreditCard,
                                    },
                                ]
                              : []),

                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code) ||
                          isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
                              ? [
                                    {
                                        label: 'View Sales',
                                        icon: ShoppingCartIcon,
                                        subMenuItems: [
                                            ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CASH_SALE.code)
                                                ? [
                                                      {
                                                          label: 'Cash Sales',
                                                          href: '/point-of-sale/cash-sales/view-sales',
                                                          icon: Banknote,
                                                      },
                                                  ]
                                                : []),
                                            ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.ACCOUNT_SALES.code)
                                                ? [
                                                      {
                                                          label: 'Account Sales',
                                                          href: '/point-of-sale/account-sales/view-sales/invoices',
                                                          icon: CreditCard,
                                                      },
                                                  ]
                                                : []),
                                        ],
                                    },
                                ]
                              : []),

                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.CREDIT_NOTES.code)
                              ? [{ label: 'Credit Note', href: '/processing/credit-note', icon: FileUp }]
                              : []),
                          //   ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.code)
                          //       ? [
                          //             {
                          //                 label: 'POS Set Up',
                          //                 icon: Wrench,
                          //                 subMenuItems: [
                          //                     ...(isMenuPermission(
                          //                         SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.DEFAULT_SETTINGS.code,
                          //                     )
                          //                         ? [
                          //                               {
                          //                                   label: 'Default Settings',
                          //                                   href: '/point-of-sale/pos-set-up/default-settings',
                          //                                   icon: Settings,
                          //                               },
                          //                           ]
                          //                         : []),
                          //                     ...(isMenuPermission(
                          //                         SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.SLIP_DETAILS_AND_LAYBYE_CONTRACTS
                          //                             .code,
                          //                     )
                          //                         ? [
                          //                               {
                          //                                   label: 'Slip Details & Laybye Contracts',
                          //                                   href: '/point-of-sale/pos-set-up/slip-details',
                          //                                   icon: ScrollText,
                          //                               },
                          //                           ]
                          //                         : []),
                          //                     ...(isMenuPermission(
                          //                         SYSTEM_MODULES.POINT_OF_SALE.POS_SETUP.DEFAULT_SCAN_CODES.code,
                          //                     )
                          //                         ? [
                          //                               {
                          //                                   label: 'Define Scan Codes',
                          //                                   href: '/point-of-sale/pos-set-up/define-scan-codes',
                          //                                   icon: QrCode,
                          //                               },
                          //                           ]
                          //                         : []),
                          //                 ],
                          //             },
                          //         ]
                          //       : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.SALES_REPORT.code)
                              ? [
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
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.LOYALTY_SETUP.code)
                              ? [
                                    {
                                        label: 'Loyalty',
                                        icon: UsersRound,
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
                                ]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.PROMOTIONS.code)
                              ? [{ label: 'Promotions', href: '/promotions', icon: Star }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.POINT_OF_SALE.SALES_DISCOUNT.code)
                              ? [{ label: 'Sales Discount', href: '/point-of-sale/sales-discount', icon: Percent }]
                              : []),
                          ...(isMenuPermission(SYSTEM_MODULES.EFT_NOTIFICATION.code)
                              ? [
                                    {
                                        label: 'EFT Notifications',
                                        href: '/eft-notifications',
                                        icon: Bell,
                                    },
                                ]
                              : []),
                      ],
                      //   'support': [{ label: 'Help Center', href: '/', icon: LifeBuoy }],
                      //   'windows': [{ label: 'Open Window', href: '/', icon: MonitorDot }],
                      //   'help': [
                      //       { label: 'FAQ', href: '/', icon: CircleHelp },
                      //       { label: 'Contact', href: '/', icon: MessageCircle },
                      //   ],
                      //   'shortcuts': [{ label: 'My Shortcuts', href: '/', icon: ClipboardList }],
                  },
    };
};

export default getMenuData;
