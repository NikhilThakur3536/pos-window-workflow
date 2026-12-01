import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Cloud, CloudAlert, CreditCard, Eye, FileText, Mail, Phone, Printer, User } from 'lucide-react';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { useRouter } from 'next/router';
import {
    SaleOrdersDetails,
    FilterProps,
    useGetSaleOrders,
    useGetSaleOrdersOffline,
    SaleOrderInvoiceType,
    getSaleOrders,
} from '@/api-queries/point-of-sale/account-sales/sale-order';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { Input } from '@/components/ui/input';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';
import { Separator } from '@/components/ui/separator';
import AccountSalesInvoiceDialog from '../invoice/invoice-dialog';
import { useNetworkStore } from '@/stores/network.store';
import ExportSheets from '@/components/export-sheets';
import { documentPrintPayload, useDocumentPrint, DocumentType } from '@/api-queries/print';
import ConfirmDialog from '@/components/confirm-dialog';

const SEARCH_DEBOUNCE_MS = 300;

const ViewAccountSalesSaleOrder = () => {
    const isOnline = useNetworkStore((state) => state.online);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const systemMode = localStorage.getItem('systemMode');
    const router = useRouter();
    const initialFilters = {
        search: '',
    };

    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });

    const { filters, setFilters, handleFilters, clearFilters, appliedFilters, showClearButton } =
        useTableFilters<FilterProps>(initialFilters);

    // Debounced search value (300ms) used for the API query and CSV export
    const [debouncedSearch, setDebouncedSearch] = useState<string>('');

    useEffect(() => {
        const timer = setTimeout(() => {
            const nextSearch = (filters.search || '').trim();
            setDebouncedSearch((prev) => {
                if (prev !== nextSearch) {
                    // Go back to the first page whenever the search term changes
                    setPagination((p) => ({ ...p, pageIndex: 0 }));
                }
                return nextSearch;
            });
        }, SEARCH_DEBOUNCE_MS);

        return () => clearTimeout(timer);
    }, [filters.search]);

    const query = isOnline
        ? useGetSaleOrders({
              limit: pagination.pageSize,
              offset: pagination.pageIndex * pagination.pageSize,
              ...(debouncedSearch ? { search: debouncedSearch } : {}),
          })
        : useGetSaleOrdersOffline(false);

    const { data: saleOrders, isLoading } = query;
    const totalRowCount = query?.data?.data?.count || 0;

    const invoicePrint = useDocumentPrint();

    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [selectedPrintPayload, setSelectedPrintPayload] = useState<documentPrintPayload | null>(null);

    const columns: ColumnDef<SaleOrdersDetails>[] = [
        {
            accessorKey: 'invoiceNumber',
            header: (data) => <TableHeaderToggle {...data}>Sale Order Details</TableHeaderToggle>,
            cell: ({ row }) => {
                const invoiceDate = row.original.salesOrderDate;
                return (
                    <>
                        <div>{row.original.salesOrderNumber || 'N/A'}</div>
                        <div>{invoiceDate ? moment(invoiceDate).format('Do MMM, YY') : 'N/A'}</div>
                    </>
                );
            },
        },

        {
            accessorKey: 'orderNumber',
            header: (data) => <TableHeaderToggle {...data}>Order No.</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.getValue('orderNumber') || 'N/A'}</div>,
        },
        {
            accessorKey: 'SalesRepresentative',
            header: 'Representative',
            cell: ({ row }) => {
                const salesRepresentative = row?.original?.SalesRepresentative;

                return salesRepresentative ? (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <User className="!h-4 !w-4" />
                            {salesRepresentative?.name || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Mail className="!h-4 !w-4" /> {salesRepresentative?.email || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Phone className="!h-4 !w-4" /> {salesRepresentative?.cellNumber || 'N/A'}
                        </div>
                    </div>
                ) : (
                    'N/A'
                );
            },
        },
        {
            accessorKey: 'name',
            header: (data) => <TableHeaderToggle {...data}>Customer Details</TableHeaderToggle>,
            cell: ({ row }) => {
                const name = `${row.original.name}`;
                const email = `${row.original.email}`;
                const address = `${row.original.address}`;
                return (
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <User className="!h-4 !w-4" />
                            {name || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Mail className="!h-4 !w-4" /> {email || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Phone className="!h-4 !w-4" /> {address || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            accessorKey: 'accountNumber',
            header: (data) => <TableHeaderToggle {...data}>Account Number</TableHeaderToggle>,
            cell: ({ row }) => {
                const accountNo = `${row?.original?.CompanyDebtor?.accountNumber}`;
                return (
                    <div className="flex items-center gap-2">
                        <CreditCard className="!h-4 !w-4" />
                        {accountNo || 'N/A'}
                    </div>
                );
            },
        },
        {
            accessorKey: 'totalQuantity',
            header: 'Total Products',
            cell: ({ row }) => {
                const totalQuantity =
                    row.original.salesOrderItems?.reduce((acc, item) => acc + (item.quantity || 0), 0) || 0;
                return <div>{totalQuantity}</div>;
            },
        },
        ...(isOnline
            ? []
            : [
                  {
                      accessorKey: 'notSynced',
                      header: 'Sync Status',
                      cell: ({ row }: any) =>
                          row.getValue('notSynced') ? (
                              <div className="flex items-center gap-1 text-red-700">
                                  <CloudAlert /> Not Synced
                              </div>
                          ) : (
                              <div className="flex items-center gap-1 text-green-700">
                                  <Cloud /> Synced
                              </div>
                          ),
                  },
              ]),
        {
            accessorKey: 'totals',
            header: 'Sale Amount',
            cell: ({ row }) => {
                const orderItems = row.original?.salesOrderItems ?? [];
                const headerManualDiscount = Number(row.original?.manualDiscountAmount ?? 0);
                const manualDiscount =
                    headerManualDiscount > 0
                        ? headerManualDiscount
                        : orderItems.reduce((sum, item) => sum + Number(item?.manualDiscountAmount || 0), 0);
                const promotionDiscount = Number(row.original?.promotionDiscountAmount || 0);
                const taxAmount = Number(row.original?.taxAmount ?? row.original?.totalTaxAmount ?? 0);
                const taxableAmount = Number(row.original?.taxableAmount ?? row.original?.tax?.taxableAmount ?? 0);
                const goodsTotal = Number(row.original?.goodsTotal || 0);
                const isInclusive = String(row.original?.salesOrderInclusive) !== 'No';
                const subTotal = Number(row.original?.subTotal ?? (isInclusive ? goodsTotal : goodsTotal + taxAmount));
                // The backend applies manual and promotion discounts once and returns
                // the final payable. Never subtract the displayed discount rows again.
                const payable = Number(row.original?.payableAmount ?? row.original?.totalAmount ?? 0);
                const vatLabel = isInclusive ? 'VAT Inclusive' : 'VAT Exclusive';

                return (
                    <div className="space-y-1">
                        <div className="flex w-full items-center justify-between gap-2">
                            <div>Sub Total:</div>
                            <div>
                                {currencySymbol} {subTotal.toFixed(2)}
                            </div>
                        </div>
                        <div className="flex w-full items-center justify-between gap-2">
                            <div>Manual Discount:</div>
                            <div>
                                {currencySymbol} {manualDiscount.toFixed(2)}
                            </div>
                        </div>

                        {promotionDiscount ? (
                            <div className="flex w-full items-center justify-between gap-2">
                                <div className="max-w-[160px] whitespace-normal">{row.original.promotionName || 'Promotion Discount'}:</div>
                                <div>
                                    - {currencySymbol} {promotionDiscount.toFixed(2)}
                                </div>
                            </div>
                        ) : null}
                        <div className="flex w-full items-center justify-between gap-2">
                            <div>VAT:</div>
                            <div>
                                {currencySymbol} {taxAmount.toFixed(2)}
                            </div>
                        </div>
                        <div className="flex w-full items-center justify-between gap-2">
                            <div>Excl. VAT:</div>
                            <div>
                                {currencySymbol} {taxableAmount.toFixed(2)}
                            </div>
                        </div>
                        <div className="flex w-full items-center justify-between gap-2">
                            <div>Invoice type:</div>
                            <div>{vatLabel}</div>
                        </div>

                        <Separator />
                        <div className="flex w-full items-center justify-between text-[13px] font-bold">
                            <div>Total:</div>{' '}
                            <div>
                                {currencySymbol} {payable.toFixed(2)}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'view',
            header: () => <div className="text-center">View</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    {/* <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            if (row.original.pdfUrl) {
                                window.open(row.original.pdfUrl, "_blank", "noopener,noreferrer");
                            }
                        }}
                        className="h-8 w-8 p-0"
                        title="View Invoice"
                        disabled={!row.original.pdfUrl}
                    >
                        <Eye className="h-4 w-4" />
                    </Button> */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            if (systemMode === 'offline') {
                                onViewInvoice(row.original);
                            } else if (row.original.pdfUrl) {
                                window.open(row.original.pdfUrl, '_blank', 'noopener,noreferrer');
                            }
                        }}
                        className="h-8 w-8 p-0"
                        title="View Invoice"
                        disabled={systemMode !== 'offline' && !row.original.pdfUrl}
                    >
                        <Eye className="h-4 w-4" />
                    </Button>
                    <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-8 w-8 p-0 text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                                title="Print"
                            >
                                <Printer className="h-4 w-4" />
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                            {(['ORIGINAL', 'DUPLICATE'] as const).map((item) => (
                                <DropdownMenuItem
                                    key={item}
                                    onClick={async () => {
                                        setSelectedPrintPayload({
                                            documentType: DocumentType.SALE_ORDER,
                                            documentId: row?.original?.id,
                                            printType: item,
                                        });
                                        setIsConfirmOpen(true);
                                    }}
                                >
                                    {item}
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 p-1 text-xs text-green-700 hover:bg-green-50 hover:text-green-800 disabled:opacity-50"
                        title={row.original.fullyInvoiced ? 'Sale order is fully invoiced' : 'Create Invoice'}
                        disabled={!!row.original.fullyInvoiced}
                        onClick={() => {
                            if (row.original.fullyInvoiced) return;
                            router.push({
                                pathname: '/point-of-sale/account-sales',
                                query: { saleOrderId: row.original.id },
                            });
                        }}
                    >
                        <FileText className="!h-4 !w-4" />
                        Create Invoice
                    </Button>
                </div>
            ),
        },
    ];

    const [printData, setPrintData] = useState<SaleOrderInvoiceType | null>(null);

    const onViewInvoice = (data: SaleOrdersDetails) => {
        setPrintData({
            accountSales: data,
            cartItems: data.salesOrderItems,
            accountNumber: data.CompanyDebtor.accountNumber,
        });
    };

    const onClose = () => {
        setPrintData(null);
    };

    const handleConfirmPrint = async () => {
        if (!selectedPrintPayload) return;
        try {
            const blob = await invoicePrint.mutateAsync(selectedPrintPayload);
            console.log(blob, 'see blob');
            const url = URL.createObjectURL(blob);
            const iframe = document.createElement('iframe');

            iframe.style.display = 'none';
            iframe.src = url;

            document.body.appendChild(iframe);

            iframe.onload = () => {
                iframe.contentWindow?.focus();
                iframe.contentWindow?.print();
            };
        } catch (error) {
            console.error('Print error:', error);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
        // Clear immediately instead of waiting for the debounce delay
        setDebouncedSearch('');
        setPagination((p) => ({ ...p, pageIndex: 0 }));
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
        // Apply immediately (skip the debounce delay) when the user explicitly confirms
        const nextSearch = (filters.search || '').trim();
        setDebouncedSearch(nextSearch);
        setPagination((p) => ({ ...p, pageIndex: 0 }));
    };

    // Export

    async function downloadCSV() {
        getSaleOrders({
            isCsv: true,
            csvLabel: 'Sale_Orders',
            ...(debouncedSearch ? { search: debouncedSearch } : {}),
        });
    }

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 px-2">
                <div className="flex items-center justify-between"></div>

                <div className="item-center my-2 flex w-full justify-between space-y-2">
                    <div className="text-lg font-bold">Sale Order</div>

                    <div className="flex items-center gap-2">
                        <Input
                            placeholder="Search by order or sale order number"
                            value={filters.search || ''}
                            onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                            onKeyDown={handleKeyDown}
                            className="w-[320px]"
                        />

                        <FilterActionButtons
                            onApplyFilters={handleApplyFilters}
                            onClearClick={handleClearSearch}
                            showClearButton={showClearButton}
                        />

                        <ExportSheets downloadCSV={downloadCSV} />
                    </div>
                </div>

                <DataTable
                    query={query}
                    data={saleOrders?.data?.rows || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                />

                {printData && <AccountSalesInvoiceDialog printData={printData} onClose={onClose} />}

                <ConfirmDialog
                    open={isConfirmOpen}
                    setOpen={setIsConfirmOpen}
                    title={`Are you sure you want to print ${selectedPrintPayload?.printType} Document`}
                    description="This action will print the selected debit note document."
                    onConfirm={handleConfirmPrint}
                />
            </div>
        </PageLoader>
    );
};

export default ViewAccountSalesSaleOrder;