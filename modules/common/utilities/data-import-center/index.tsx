import React, { ReactNode } from 'react';
import ImportModule from '@/components/import-sheets/import-module';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import { Box, FileSpreadsheet, History, ShoppingCart, Store, Tag } from 'lucide-react';
import { hasPermission } from '@/components/permission-guards';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { useRouter } from 'next/router';

export interface ImportGroup {
    name: string;
    icon: ReactNode;
    items: ImportGroupItem[];
}

export interface ImportGroupItem {
    module: string;
    route: string;
    hasImportPermission: boolean;
    url: string;

    detailsRoute?: string;
    isDirect?: boolean;
    customRoute?: string;
    fileFieldName?: string;
    showHistory?: boolean;
}

const DataImportCenter = () => {
    const userGroupPermissions = useUsersPermissions();
    const router = useRouter();

    function hasImportPermission(code: string) {
        return hasPermission(userGroupPermissions, code, [SYSTEM_PERMISSIONS.CREATE]);
    }

    const importGroups: ImportGroup[] = [
        {
            name: 'Stock',
            icon: <ShoppingCart className="h-5 w-5 text-blue-500" />,
            items: [
                {
                    module: 'Company_Stock_Details',
                    route: 'companyStockDetail',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code),
                    url: '/stocks',
                },
                {
                    module: 'Company_Stock_Inventory',
                    route: 'companyStockInventory',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES?.STOCK.MAINTENANCE.STOCK_INVENTORY.code),
                    url: '/stocks/inventory',
                },
                {
                    module: 'GRV',
                    route: 'grv',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.PROCESSING.GOODS_RECEIVING.code),
                    url: '/processing/goods-receiving',
                },
                {
                    module: 'Markup',
                    route: 'markup',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.STOCK_INVENTORY.code),
                    url: '/stocks',
                    detailsRoute: '/stocks/markup',
                    isDirect: true,
                    customRoute: '/supplier-markup/import',
                    fileFieldName: 'file',
                    showHistory: true,
                },
            ],
        },
        {
            name: 'Outlets & Users',
            icon: <Store className="h-5 w-5 text-orange-500" />,
            items: [
                {
                    module: 'Debtors ( Stores )',
                    route: 'companyDebtor',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code),
                    url: '/debtors/maintenance',
                    isDirect: true,
                    showHistory: true,
                },
                {
                    module: 'Creditors ( Suppliers )',
                    route: 'companyCreditor',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.STOCK.MAINTENANCE.code),
                    url: '/creditors/maintenance',
                    isDirect: true,
                    showHistory: true,
                },
            ],
        },
        {
            name: 'Products & Categories',
            icon: <Box className="h-5 w-5 text-green-500" />,
            items: [
                {
                    module: 'Tax_Rates',
                    route: 'taxRates',
                    hasImportPermission: hasImportPermission(
                        SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.TAX_RATES.code,
                    ),
                    url: '/utilities/set-up/company-details',
                },
            ],
        },
        {
            name: 'Promotions & Discounts',
            icon: <Tag className="h-5 w-5 text-red-500" />,
            items: [
                {
                    module: 'Goods_Discount',
                    route: 'goodsDiscount',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.PROCESSING.GOODS_DISCOUNT.code),
                    url: '/processing/goods-discount',
                    isDirect: true,
                    customRoute: '/companyStockQtyDiscounts/import',
                    fileFieldName: 'file',
                    showHistory: true,
                },
                {
                    module: 'Promotional_Price_Wholesale',
                    route: 'promotionWholesale',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.POINT_OF_SALE.PROMOTIONS.code),
                    url: '/promotions',
                    isDirect: true,
                    customRoute: '/promotionalPriceWholesale/import',
                    fileFieldName: 'file',
                    showHistory: true,
                },
                {
                    module: 'Supplier_Deals',
                    route: 'supplierDeal',
                    hasImportPermission: hasImportPermission(SYSTEM_MODULES.PROCESSING.SUPPLIER_DEALS.code),
                    url: '/processing/supplier-deals',
                },
            ],
        },
    ];

    return (
        <div className="!bg-white p-4">
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold tracking-tight">Data Import Center</h1>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Upload and manage your data sheets for various modules
                    </p>
                </div>
            </div>

            <Separator className="my-3" />

            <Tabs defaultValue={importGroups[0].name.toLowerCase().replace(/\s+/g, '')}>
                <TabsList className="mb-3 grid w-max grid-cols-4">
                    {importGroups.map((group, idx) => (
                        <TabsTrigger key={idx} value={group.name.toLowerCase().replace(/\s+/g, '')}>
                            <div className="flex items-center gap-2">
                                {group.icon}
                                <span>{group.name}</span>
                            </div>
                        </TabsTrigger>
                    ))}
                </TabsList>

                {importGroups.map((group, gIdx) => (
                    <TabsContent key={gIdx} value={group.name.toLowerCase().replace(/\s+/g, '')}>
                        <div className="grid grid-cols-3 gap-4 md:grid-cols-4 lg:grid-cols-5">
                            {group.items.map((sheet, idx) => (
                                <Card key={idx} className="justify-between gap-0 overflow-hidden bg-gray-200 p-3">
                                    <CardHeader className="bg-muted p-2">
                                        <CardTitle>{sheet.module.replace(/_/g, ' ')}</CardTitle>
                                        <CardDescription className="text-xs">
                                            Import and manage {sheet.module.replace(/_/g, ' ').toLowerCase()} data
                                        </CardDescription>

                                        {sheet.showHistory ? (
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    if (sheet.url) {
                                                        router.push(
                                                            `${sheet.detailsRoute || sheet.url}/import-history`,
                                                        );
                                                    }
                                                }}
                                            >
                                                <History /> View History
                                            </Button>
                                        ) : null}
                                    </CardHeader>

                                    <CardContent className="bg-white p-0 py-2">
                                        <div className="flex items-center justify-center rounded-md p-2">
                                            <FileSpreadsheet className="text-muted-foreground h-10 w-10" />
                                        </div>
                                    </CardContent>

                                    <CardFooter className="mt-2 flex w-full justify-between p-0">
                                        <Button
                                            variant="outline"
                                            onClick={() => {
                                                if (sheet.url) {
                                                    router.push(sheet.url);
                                                }
                                            }}
                                        >
                                            View All
                                        </Button>

                                        <ImportModule
                                            module={sheet.module}
                                            route={sheet.route}
                                            hasPermission={sheet.hasImportPermission}
                                            noLabel
                                            {...(sheet.isDirect && { isDirect: sheet.isDirect })}
                                            {...(sheet.customRoute && { customRoute: sheet.customRoute })}
                                            {...(sheet.fileFieldName && { fileFieldName: sheet.fileFieldName })}
                                        />
                                    </CardFooter>
                                </Card>
                            ))}
                        </div>
                    </TabsContent>
                ))}
            </Tabs>
        </div>
    );
};

export default DataImportCenter;
