// import { useState, useEffect } from 'react';
// import { Button } from '@/components/ui/button';
// import { Plus, Eye, Trash2, Printer, FileText, Calendar } from 'lucide-react';
// import { TableHeaderToggle } from '@/components/table';
// import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
// import { PageLoader } from '@/components/custom-components/PageLoader';
// import { DataTable } from '@/components/dynamic-table/data-table';
// import useTableFilters from '@/components/list-only-table/use-table-filters';
// import { Loader2 } from 'lucide-react';
// import { Input } from '@/components/ui/input';
// import { Label } from '@/components/ui/label';
// import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
// import { useAuthUser } from '@/stores/auth-user.store';
// import moment from 'moment';

// import {
//     useGetAllLabelTemplates,
//     useDeleteLabelTemplate,
//     usePreviewLabel,
//     usePrintLabel,
//     useUpdateLabelTemplate,
//     usePrintLabelByBarcode,
//     usePrintUpdatedLabels,
//     type PrintByBarcodePayload,
//     type PrintUpdatedLabelsPayload,
//     LabelTemplate,
//     LabelType,
//     LabelStatus,
// } from '@/api-queries/barcode';
// import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
// import LabelTemplateForm from './label-template-form';
// import BarcodeScanner from '../hoc/bar-code-scanner';
// import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';

// type ViewMode = 'list' | 'form';
// type DateFilter = 'lastday' | 'lastweek' | 'lastmonth' | 'custom';

// const LabelTemplates = () => {
//     const userGroupPermissions = useUsersPermissions();
//     const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
//     const [copies, setCopies] = useState(1);
//     const [actionLoading, setActionLoading] = useState<
//         'preview' | 'print' | 'barcode-print' | 'updated-print' | null
//     >(null);
//     const [pagination, setPagination] = useState<PaginationState>({
//         pageIndex: 0,
//         pageSize: 10,
//     });

//     const initialFilters = {
//         search: '',
//         labelType: '' as LabelType | '',
//         status: '' as LabelStatus | '',
//     };

//     const { filters, setFilters, handleFilters, clearFilters, appliedFilters, showClearButton } =
//         useTableFilters<typeof initialFilters>(initialFilters);

//     const query = useGetAllLabelTemplates(
//         {
//             labelType: appliedFilters.labelType || undefined,
//             status: appliedFilters.status || undefined,
//         },
//         true
//     );

//     const { data: templatesData, isLoading } = query;
//     const totalRowCount = templatesData?.count || 0;

//     const [viewMode, setViewMode] = useState<ViewMode>('list');

//     const deleteMutation = useDeleteLabelTemplate();
//     const previewMutation = usePreviewLabel();
//     const printMutation = usePrintLabel();
//     const updateMutation = useUpdateLabelTemplate();
//     const printByBarcodeMutation = usePrintLabelByBarcode();
//     const printUpdatedLabelsMutation = usePrintUpdatedLabels();

//     const [selectedTemplate, setSelectedTemplate] = useState<LabelTemplate | null>(null);
//     const [showForm, setShowForm] = useState(false);
//     const [previewData, setPreviewData] = useState<any>(null);

//     // Stock Modal States
//     const [stockPagination, setStockPagination] = useState<PaginationState>({
//         pageIndex: 0,
//         pageSize: 10,
//     });
//     const [isStockPageLoading, setIsStockPageLoading] = useState(false);

//     const { data: stockList, isLoading: isStockLoading } = useCompanyStockDetailsList({
//         limit: stockPagination.pageSize,
//         offset: stockPagination.pageIndex * stockPagination.pageSize + 1,
//     });

//     const stockTotalCount = stockList?.data?.count || 0;
//     const stockRows = stockList?.data?.rows || [];
//     const totalStockPages = Math.ceil(stockTotalCount / stockPagination.pageSize) || 1;

//     const [stockModalOpen, setStockModalOpen] = useState(false);
//     const [selectedStocks, setSelectedStocks] = useState<string[]>([]);
//     const [pendingAction, setPendingAction] = useState<{
//         type: 'preview' | 'print' | null;
//         template: LabelTemplate | null;
//     }>({
//         type: null,
//         template: null,
//     });

//     const [showPreviewModal, setShowPreviewModal] = useState(false);

//     // Print Updated Labels States
//     const [showUpdatedPrintModal, setShowUpdatedPrintModal] = useState(false);
//     const [selectedTemplateForUpdate, setSelectedTemplateForUpdate] = useState<string>('');
//     const [updatedCopies, setUpdatedCopies] = useState(1);
//     const [dateFilter, setDateFilter] = useState<DateFilter>('lastday');
//     const [startDate, setStartDate] = useState('');
//     const [endDate, setEndDate] = useState('');

//     // Printer Management
//     const [printers, setPrinters] = useState<any[]>([]);
//     const [selectedPrinter, setSelectedPrinter] = useState<string>("");
//     const [loadingPrinters, setLoadingPrinters] = useState(false);

//     useEffect(() => {
//         const savedPrinter = localStorage.getItem('defaultLabelPrinter');
//         if (savedPrinter) setSelectedPrinter(savedPrinter);
//     }, []);

//     const fetchPrinters = async () => {
//         setLoadingPrinters(true);
//         try {
//             if ((window as any).electron?.getPrinters) {
//                 const availablePrinters = await (window as any).electron.getPrinters();
//                 setPrinters(availablePrinters);
                
//                 const saved = localStorage.getItem('defaultLabelPrinter');
//                 if (saved && availablePrinters.some((p: any) => p.name === saved)) {
//                     setSelectedPrinter(saved);
//                 }
//             } else {
//                 console.warn("Electron getPrinters not available");
//             }
//         } catch (error) {
//             console.error("Failed to fetch printers:", error);
//         } finally {
//             setLoadingPrinters(false);
//         }
//     };

//     const handlePrinterChange = (printerName: string) => {
//         setSelectedPrinter(printerName);
//         localStorage.setItem('defaultLabelPrinter', printerName);
//     };

//     useEffect(() => {
//         fetchPrinters();
//     }, []);

//     // Date Filter Handler
//     const handleDateFilterChange = (filter: DateFilter) => {
//         setDateFilter(filter);
//         const today = moment();

//         switch (filter) {
//             case 'lastday':
//                 setStartDate(today.clone().subtract(1, 'day').format('YYYY-MM-DD'));
//                 setEndDate(today.format('YYYY-MM-DD'));
//                 break;
//             case 'lastweek':
//                 setStartDate(today.clone().subtract(1, 'week').format('YYYY-MM-DD'));
//                 setEndDate(today.format('YYYY-MM-DD'));
//                 break;
//             case 'lastmonth':
//                 setStartDate(today.clone().subtract(1, 'month').format('YYYY-MM-DD'));
//                 setEndDate(today.format('YYYY-MM-DD'));
//                 break;
//             case 'custom':
//                 break;
//         }
//     };

//     const columns: ColumnDef<LabelTemplate>[] = [
//         {
//             accessorKey: 'name',
//             header: (data) => (
//                 <TableHeaderToggle {...data}>Template Name</TableHeaderToggle>
//             ),
//             cell: ({ row }) => (
//                 <div className="font-medium">{row.original.name}</div>
//             ),
//         },
//         {
//             accessorKey: 'labelType',
//             header: (data) => (
//                 <TableHeaderToggle {...data}>Label Type</TableHeaderToggle>
//             ),
//             cell: ({ row }) => (
//                 <div className="uppercase">{row.original.labelType}</div>
//             ),
//         },
//         {
//             accessorKey: 'pricingTypeId',
//             header: 'Pricing Type',
//             cell: ({ row }) => (
//                 <div className="text-xs text-muted-foreground">
//                     {row.original.CompanyStockPricingType?.name}
//                 </div>
//             ),
//         },
//         {
//             accessorKey: 'paperSize',
//             header: 'Paper Size (mm)',
//             cell: ({ row }) => (
//                 <div>
//                     {Number(row.original.paperWidth).toFixed(0)} ×{' '}
//                     {Number(row.original.paperHeight).toFixed(0)}
//                 </div>
//             ),
//         },
//         {
//             id: 'elements',
//             header: 'Elements',
//             cell: ({ row }) => {
//                 const count = row.original.templateJson?.elements?.length || 0;
//                 return (
//                     <div className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
//                         {count} elements
//                     </div>
//                 );
//             },
//         },
//         {
//             id: 'actions',
//             header: () => <div className="text-center">Actions</div>,
//             cell: ({ row }) => {
//                 const template = row.original;
//                 return (
//                     <div className="flex items-center justify-center gap-2">
//                         <Button
//                             variant="ghost"
//                             size="sm"
//                             onClick={() => handlePreview(template)}
//                         >
//                             <Eye className="h-4 w-4" />
//                         </Button>

//                         <Button
//                             variant="ghost"
//                             size="sm"
//                             onClick={() => handlePrint(template)}
//                         >
//                             <Printer className="h-4 w-4" />
//                         </Button>

//                         <Button
//                             variant="ghost"
//                             size="sm"
//                             onClick={() => handleEdit(template)}
//                         >
//                             <FileText className="h-4 w-4" />
//                         </Button>
//                     </div>
//                 );
//             },
//         },
//     ];

//     const handlePreview = (template: LabelTemplate) => {
//         setCopies(1);
//         setPendingAction({ type: 'preview', template });
//         setStockModalOpen(true);
//     };

//     const handlePrint = (template: LabelTemplate) => {
//         setCopies(1);
//         setPendingAction({ type: 'print', template });
//         setStockModalOpen(true);
//     };

//     const printPDF = async (pdfUrl: string, isBarcodePrint = false) => {
//         try {
//             const printFrame = document.createElement('iframe');
//             printFrame.style.display = 'none';
//             printFrame.src = pdfUrl;
//             document.body.appendChild(printFrame);

//             printFrame.onload = async () => {
//                 try {
//                     if ((window as any).electron?.print) {
//                         const printOptions = {
//                             silent: true,
//                             printBackground: true,
//                             deviceName: selectedPrinter || undefined,
//                             copies: 1,
//                         };
//                         const success = await (window as any).electron.print(pdfUrl, printOptions);
//                         if (success) {
//                             console.log(`✅ Printed using: ${selectedPrinter || 'Default Printer'}`);
//                         }
//                     } else {
//                         printFrame.contentWindow?.print();
//                     }
//                 } catch (err) {
//                     console.error("Print error:", err);
//                     alert("Failed to print. Please check printer connection.");
//                 } finally {
//                     setTimeout(() => {
//                         document.body.removeChild(printFrame);
//                         URL.revokeObjectURL(pdfUrl);
//                     }, 1000);
//                 }
//             };
//         } catch (error) {
//             console.error('Print initiation failed:', error);
//         }
//     };

//     const handlePrintUpdatedLabels = async () => {
//         if (!selectedTemplateForUpdate) {
//             alert("Please select a template");
//             return;
//         }
//         if (!startDate || !endDate) {
//             alert("Please select date range");
//             return;
//         }

//         try {
//             setActionLoading('updated-print');

//             const payload: PrintUpdatedLabelsPayload = {
//                 templateId: selectedTemplateForUpdate,
//                 copies: updatedCopies,
//                 startDate,
//                 endDate,
//             };

//             const blob = await printUpdatedLabelsMutation.mutateAsync(payload);
//             const pdfUrl = URL.createObjectURL(blob);
//             await printPDF(pdfUrl);
//         } catch (error) {
//             console.error('Failed to print updated labels:', error);
//             alert("Failed to print updated labels");
//         } finally {
//             setActionLoading(null);
//             setShowUpdatedPrintModal(false);
//             setSelectedTemplateForUpdate('');
//             setUpdatedCopies(1);
//             setDateFilter('lastday');
//         }
//     };

//     const handleBarcodeScan = async (barcode: string) => {
//         if (!barcode?.trim()) return;

//         try {
//             setActionLoading('barcode-print');

//             const payload: PrintByBarcodePayload = {
//                 barcode: barcode.trim(),
//             };

//             const blob = await printByBarcodeMutation.mutateAsync(payload);
//             const pdfUrl = URL.createObjectURL(blob);
//             await printPDF(pdfUrl, true);
//         } catch (error) {
//             console.error('Failed to print label by barcode:', error);
//             alert(`Failed to print label for barcode: ${barcode}`);
//         } finally {
//             setActionLoading(null);
//         }
//     };

//     const handleConfirmStockAction = async () => {
//         if (!pendingAction.template) return;

//         const payload = {
//             templateId: pendingAction.template.id,
//             companyStockDetailIds: selectedStocks,
//         };

//         try {
//             setActionLoading(pendingAction.type);

//             if (pendingAction.type === 'preview') {
//                 const blob = await previewMutation.mutateAsync(payload);
//                 const pdfUrl = URL.createObjectURL(blob);
//                 setPreviewData(pdfUrl);
//                 setShowPreviewModal(true);
//             }

//             if (pendingAction.type === 'print') {
//                 const blob = await printMutation.mutateAsync({
//                     ...payload,
//                     copies,
//                 });
//                 const pdfUrl = URL.createObjectURL(blob);
//                 printPDF(pdfUrl);
//             }
//         } finally {
//             setActionLoading(null);
//             setStockModalOpen(false);
//             setSelectedStocks([]);
//             setCopies(1);
//             setPendingAction({ type: null, template: null });
//             setStockPagination({ pageIndex: 0, pageSize: 10 });
//         }
//     };

//     const handleEdit = (template: LabelTemplate) => {
//         setSelectedTemplate(template);
//         setShowForm(true);
//         setViewMode('form');
//     };

//     const handleDelete = (id: string) => {
//         if (window.confirm('Are you sure you want to delete this label template?')) {
//             deleteMutation.mutate({ id });
//         }
//     };

//     const handleAddNew = () => {
//         setSelectedTemplate(null);
//         setShowForm(true);
//         setViewMode('form');
//     };

//     const onFormClose = async (refresh = false) => {
//         setShowForm(false);
//         setSelectedTemplate(null);
//         setViewMode('list');

//         if (refresh) {
//             await query.refetch();
//         }
//     };

//     const closePreview = () => {
//         if (previewData) {
//             URL.revokeObjectURL(previewData);
//             setPreviewData(null);
//         }
//         setShowPreviewModal(false);
//     };

//     const handleStockPageChange = (newPageIndex: number) => {
//         if (newPageIndex < 0 || newPageIndex >= totalStockPages) return;
        
//         setIsStockPageLoading(true);
//         setStockPagination(prev => ({ ...prev, pageIndex: newPageIndex }));
        
//         setTimeout(() => {
//             setIsStockPageLoading(false);
//         }, 250);
//     };

//     return (
//         <PageLoader isLoading={isLoading}>
//             {viewMode === 'list' && (
//                 <div className="space-y-4 px-2">
//                     <div className="flex justify-between items-center">
//                         <div className="text-lg font-bold">Label Templates</div>
                        
//                         <div className="flex items-center gap-3">
//                             <div className="text-sm">Printer:</div>
//                             <select
//                                 value={selectedPrinter}
//                                 onChange={(e) => handlePrinterChange(e.target.value)}
//                                 className="border rounded px-3 py-1 text-sm"
//                                 disabled={loadingPrinters}
//                             >
//                                 <option value="">-- Select Printer --</option>
//                                 {printers.map((printer: any, index: number) => (
//                                     <option key={index} value={printer.name}>
//                                         {printer.name} {printer.isDefault ? '(Default)' : ''}
//                                     </option>
//                                 ))}
//                             </select>
//                             <Button 
//                                 variant="outline" 
//                                 size="sm"
//                                 onClick={fetchPrinters}
//                                 disabled={loadingPrinters}
//                             >
//                                 {loadingPrinters ? 'Refreshing...' : 'Refresh Printers'}
//                             </Button>
//                         </div>
//                     </div>

//                     <DataTable
//                         query={query}
//                         data={templatesData?.data || []}
//                         columns={columns}
//                         pagination={pagination}
//                         setPagination={setPagination}
//                         totalRowCount={totalRowCount}
//                     >
//                         <div className="flex justify-between items-center">
//                             <Input
//                                 className='w-44'
//                                 placeholder="Search template..."
//                                 value={filters.search || ''}
//                                 onChange={(e) =>
//                                     setFilters((prev) => ({
//                                         ...prev,
//                                         search: e.target.value,
//                                     }))
//                                 }
//                             />

//                             <div className="flex items-center gap-3">
//                                 <Button 
//                                     variant="outline" 
//                                     onClick={() => {
//                                         setShowUpdatedPrintModal(true);
//                                         handleDateFilterChange('lastday');
//                                     }}
//                                 >
//                                     <Printer className="h-4 w-4 mr-2" />
//                                     Print Updated Labels
//                                 </Button>

//                                 <Button onClick={handleAddNew}>
//                                     <Plus className="h-4 w-4" />
//                                     New Template
//                                 </Button>
//                             </div>
//                         </div>
//                     </DataTable>

//                     <BarcodeScanner 
//                         onScan={handleBarcodeScan} 
//                         active={true} 
//                     />
//                 </div>
//             )}

//             {viewMode === 'form' && (
//                 <div className="p-4">
//                     <LabelTemplateForm
//                         editingTemplate={selectedTemplate}
//                         open={true}
//                         onClose={(refresh?: boolean) => {
//                             setSelectedTemplate(null);
//                             setViewMode('list');

//                             if (refresh) {
//                                 query.refetch();
//                             }
//                         }}
//                     />
//                 </div>
//             )}

//             {/* Stock Selection Modal */}
//             {stockModalOpen && (
//                 <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//                     <div className="bg-white p-6 rounded-lg w-[480px] max-h-[85vh] flex flex-col">
//                         <h2 className="font-bold text-xl mb-4">Select Stock Items</h2>

//                         <div className="flex-1 overflow-hidden flex flex-col min-h-0">
//                             <div className="max-h-[320px] overflow-auto space-y-2 pr-2 border rounded-md p-3 bg-gray-50 relative flex-1">
//                                 {(isStockLoading || isStockPageLoading) ? (
//                                     <div className="h-full flex items-center justify-center">
//                                         <div className="flex flex-col items-center gap-3">
//                                             <Loader2 className="h-8 w-8 animate-spin text-primary" />
//                                             <p className="text-sm text-muted-foreground">Loading stock items...</p>
//                                         </div>
//                                     </div>
//                                 ) : (
//                                     stockRows.map((stock: any) => (
//                                         <label 
//                                             key={stock.id} 
//                                             className="flex gap-2 items-center p-2 hover:bg-white rounded border bg-white"
//                                         >
//                                             <input
//                                                 type="checkbox"
//                                                 checked={selectedStocks.includes(stock.id)}
//                                                 onChange={(e) => {
//                                                     if (e.target.checked) {
//                                                         setSelectedStocks((p) => [...p, stock.id]);
//                                                     } else {
//                                                         setSelectedStocks((p) =>
//                                                             p.filter((id) => id !== stock.id)
//                                                         );
//                                                     }
//                                                 }}
//                                             />
//                                             <span className="text-sm">{stock.description}</span>
//                                         </label>
//                                     ))
//                                 )}

//                                 {!isStockLoading && !isStockPageLoading && stockRows.length === 0 && (
//                                     <div className="h-full flex items-center justify-center">
//                                         <p className="text-center text-muted-foreground">
//                                             No stock items found
//                                         </p>
//                                     </div>
//                                 )}
//                             </div>

//                             <div className="flex items-center justify-between border-t pt-4 mt-4">
//                                 <div className="text-sm text-muted-foreground">
//                                     Page <span className="font-medium text-foreground">{stockPagination.pageIndex + 1}</span> of {totalStockPages}
//                                 </div>
                                
//                                 <div className="flex items-center gap-3">
//                                     <div className="text-sm text-muted-foreground">
//                                         {stockRows.length} of {stockTotalCount} items
//                                     </div>
//                                     <div className="flex gap-2">
//                                         <Button
//                                             variant="outline"
//                                             size="sm"
//                                             onClick={() => handleStockPageChange(stockPagination.pageIndex - 1)}
//                                             disabled={stockPagination.pageIndex === 0 || isStockPageLoading}
//                                         >
//                                             Previous
//                                         </Button>
//                                         <Button
//                                             variant="outline"
//                                             size="sm"
//                                             onClick={() => handleStockPageChange(stockPagination.pageIndex + 1)}
//                                             disabled={
//                                                 stockPagination.pageIndex + 1 >= totalStockPages || 
//                                                 isStockPageLoading
//                                             }
//                                         >
//                                             Next
//                                         </Button>
//                                     </div>
//                                 </div>
//                             </div>
//                         </div>

//                         {pendingAction.type === 'print' && (
//                             <div className="space-y-2 mt-4">
//                                 <label className="text-sm font-medium">
//                                     Number of Copies
//                                 </label>
//                                 <Input
//                                     type="number"
//                                     min={1}
//                                     value={copies}
//                                     onChange={(e) =>
//                                         setCopies(
//                                             Math.max(
//                                                 1,
//                                                 Number(e.target.value) || 1
//                                             )
//                                         )
//                                     }
//                                 />
//                             </div>
//                         )}

//                         <div className="flex justify-end gap-2 mt-6">
//                             <Button
//                                 variant="outline"
//                                 onClick={() => {
//                                     setStockModalOpen(false);
//                                     setSelectedStocks([]);
//                                     setStockPagination({ pageIndex: 0, pageSize: 10 });
//                                 }}
//                             >
//                                 Cancel
//                             </Button>

//                             <Button 
//                                 onClick={handleConfirmStockAction}
//                                 disabled={selectedStocks.length === 0 || actionLoading !== null}
//                             >
//                                 {actionLoading ? (
//                                     <>
//                                         <Loader2 className="h-4 w-4 mr-2 animate-spin" />
//                                         {actionLoading === 'preview'
//                                             ? 'Generating Preview...'
//                                             : 'Preparing Print...'}
//                                     </>
//                                 ) : (
//                                     `Confirm (${selectedStocks.length} selected)`
//                                 )}
//                             </Button>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* Print Updated Labels Modal */}
//             {showUpdatedPrintModal && (
//                 <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
//                     <div className="bg-white p-6 rounded-lg w-[460px] space-y-5">
//                         <h2 className="font-bold text-xl">Print Updated Labels</h2>

//                         <div className="space-y-4">
//                             <div>
//                                 <Label>Template</Label>
//                                 <Select value={selectedTemplateForUpdate} onValueChange={setSelectedTemplateForUpdate}>
//                                     <SelectTrigger>
//                                         <SelectValue placeholder="Select template" />
//                                     </SelectTrigger>
//                                     <SelectContent>
//                                         {templatesData?.data?.map((template: LabelTemplate) => (
//                                             <SelectItem key={template.id} value={template.id}>
//                                                 {template.name}
//                                             </SelectItem>
//                                         ))}
//                                     </SelectContent>
//                                 </Select>
//                             </div>

//                             <div>
//                                 <Label>Number of Copies</Label>
//                                 <Input
//                                     type="number"
//                                     min={1}
//                                     value={updatedCopies}
//                                     onChange={(e) => setUpdatedCopies(Math.max(1, Number(e.target.value) || 1))}
//                                 />
//                             </div>

//                             <div>
//                                 <Label>Date Range</Label>
//                                 <Select value={dateFilter} onValueChange={(val: DateFilter) => handleDateFilterChange(val)}>
//                                     <SelectTrigger>
//                                         <SelectValue />
//                                     </SelectTrigger>
//                                     <SelectContent>
//                                         <SelectItem value="lastday">Last Day</SelectItem>
//                                         <SelectItem value="lastweek">Last Week</SelectItem>
//                                         <SelectItem value="lastmonth">Last Month</SelectItem>
//                                         <SelectItem value="custom">Custom Range</SelectItem>
//                                     </SelectContent>
//                                 </Select>
//                             </div>

//                             {dateFilter === 'custom' && (
//                                 <div className="grid grid-cols-2 gap-3">
//                                     <div>
//                                         <Label>Start Date</Label>
//                                         <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
//                                     </div>
//                                     <div>
//                                         <Label>End Date</Label>
//                                         <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
//                                     </div>
//                                 </div>
//                             )}
//                         </div>

//                         <div className="flex justify-end gap-3 pt-4">
//                             <Button variant="outline" onClick={() => setShowUpdatedPrintModal(false)}>
//                                 Cancel
//                             </Button>
//                             <Button 
//                                 onClick={handlePrintUpdatedLabels}
//                                 disabled={!selectedTemplateForUpdate || !startDate || !endDate || actionLoading !== null}
//                             >
//                                 {actionLoading === 'updated-print' ? (
//                                     <>
//                                         <Loader2 className="h-4 w-4 mr-2 animate-spin" />
//                                         Printing...
//                                     </>
//                                 ) : (
//                                     'Print Updated Labels'
//                                 )}
//                             </Button>
//                         </div>
//                     </div>
//                 </div>
//             )}

//             {/* Preview Modal */}
//             {showPreviewModal && previewData && (
//                 <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
//                     <div className="bg-white w-full max-w-4xl h-[90vh] rounded-lg shadow-xl flex flex-col overflow-hidden">
//                         <div className="flex items-center justify-between p-4 border-b">
//                             <h2 className="font-semibold text-lg">Label Preview</h2>
//                             <div className="flex gap-2">
//                                 <Button
//                                     variant="outline"
//                                     onClick={() => printPDF(previewData)}
//                                 >
//                                     <Printer className="h-4 w-4 mr-2" />
//                                     Print
//                                 </Button>
//                                 <Button variant="outline" onClick={closePreview}>
//                                     Close
//                                 </Button>
//                             </div>
//                         </div>

//                         <div className="flex-1 p-4 bg-gray-50 overflow-auto">
//                             <iframe
//                                 src={previewData}
//                                 className="w-full h-full border rounded-lg bg-white min-h-[600px]"
//                                 title="Label Preview"
//                             />
//                         </div>
//                     </div>
//                 </div>
//             )}
//         </PageLoader>
//     );
// };

// export default LabelTemplates;
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Eye, Printer, FileText } from 'lucide-react';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import moment from 'moment';

import {
    useGetAllLabelTemplates,
    useDeleteLabelTemplate,
    usePreviewLabel,
    usePrintLabel,
    useUpdateLabelTemplate,
    usePrintLabelByBarcode,
    usePrintUpdatedLabels,
    type PrintByBarcodePayload,
    type PrintUpdatedLabelsPayload,
    LabelTemplate,
    LabelType,
    LabelStatus,
} from '@/api-queries/barcode';
import { useDebounce } from '../hooks/usedebounce';
import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';
import LabelTemplateForm from './label-template-form';
import BarcodeScanner from '../hoc/bar-code-scanner';
import { toast } from 'sonner';

type ViewMode = 'list' | 'form';
type DateFilter = 'lastday' | 'lastweek' | 'lastmonth' | 'custom';

const LabelTemplates = () => {
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const [copies, setCopies] = useState(1);
    const [actionLoading, setActionLoading] = useState<
        'preview' | 'print' | 'barcode-print' | 'updated-print' | null
    >(null);
    const [pagination, setPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });

    const initialFilters = {
        search: '',
        labelType: '' as LabelType | '',
        status: '' as LabelStatus | '',
    };

    const { filters, setFilters, handleFilters, clearFilters, appliedFilters, showClearButton } =
        useTableFilters<typeof initialFilters>(initialFilters);
        const debouncedSearchTerm = useDebounce(filters.search || '', 500);

    const query = useGetAllLabelTemplates(
        {
            search: debouncedSearchTerm || undefined,
            labelType: appliedFilters.labelType || undefined,
            status: appliedFilters.status || undefined,
        },
        true
    );

    const { data: templatesData, isLoading } = query;
    const totalRowCount = templatesData?.count || 0;

    const [viewMode, setViewMode] = useState<ViewMode>('list');

    const deleteMutation = useDeleteLabelTemplate();
    const previewMutation = usePreviewLabel();
    const printMutation = usePrintLabel();
    const updateMutation = useUpdateLabelTemplate();
    const printByBarcodeMutation = usePrintLabelByBarcode();
    const printUpdatedLabelsMutation = usePrintUpdatedLabels();

    const [selectedTemplate, setSelectedTemplate] = useState<LabelTemplate | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [previewData, setPreviewData] = useState<any>(null);

    // Stock Modal States
    const [stockPagination, setStockPagination] = useState<PaginationState>({
        pageIndex: 0,
        pageSize: 10,
    });
    const [isStockPageLoading, setIsStockPageLoading] = useState(false);

    const { data: stockList, isLoading: isStockLoading } = useCompanyStockDetailsList({
        limit: stockPagination.pageSize,
        offset: stockPagination.pageIndex * stockPagination.pageSize + 1,
    });

    const stockTotalCount = stockList?.data?.count || 0;
    const stockRows = stockList?.data?.rows || [];
    const totalStockPages = Math.ceil(stockTotalCount / stockPagination.pageSize) || 1;

    const [stockModalOpen, setStockModalOpen] = useState(false);
    const [selectedStocks, setSelectedStocks] = useState<string[]>([]);
    const [pendingAction, setPendingAction] = useState<{
        type: 'preview' | 'print' | null;
        template: LabelTemplate | null;
    }>({
        type: null,
        template: null,
    });

    const [showPreviewModal, setShowPreviewModal] = useState(false);

    // Print Updated Labels States
    const [showUpdatedPrintModal, setShowUpdatedPrintModal] = useState(false);
    const [selectedTemplateForUpdate, setSelectedTemplateForUpdate] = useState<string>('');
    const [updatedCopies, setUpdatedCopies] = useState(1);
    const [dateFilter, setDateFilter] = useState<DateFilter>('lastday');
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    // Printer Management (Updated for electronAPI)
    const [printers, setPrinters] = useState<any[]>([]);
    const [selectedPrinter, setSelectedPrinter] = useState<string>("");
    const [loadingPrinters, setLoadingPrinters] = useState(false);

    useEffect(() => {
        const savedPrinter = localStorage.getItem('defaultLabelPrinter');
        if (savedPrinter) setSelectedPrinter(savedPrinter);
    }, []);

    const fetchPrinters = async () => {
        setLoadingPrinters(true);
        try {
            //@ts-ignore
            if (window.electronAPI?.getPrinters) {
                //@ts-ignore
                const availablePrinters = await window.electronAPI.getPrinters();
                setPrinters(availablePrinters);
                
                const saved = localStorage.getItem('defaultLabelPrinter');
                if (saved && availablePrinters.some((p: any) => p.name === saved)) {
                    setSelectedPrinter(saved);
                }
            } else {
                console.warn("Electron getPrinters not available");
            }
        } catch (error) {
            console.error("Failed to fetch printers:", error);
        } finally {
            setLoadingPrinters(false);
        }
    };

    const handlePrinterChange = (printerName: string) => {
        setSelectedPrinter(printerName);
        localStorage.setItem('defaultLabelPrinter', printerName);
    };

    useEffect(() => {
        fetchPrinters();
    }, []);

    // Date Filter Handler
    const handleDateFilterChange = (filter: DateFilter) => {
        setDateFilter(filter);
        const today = moment();

        switch (filter) {
            case 'lastday':
                setStartDate(today.clone().subtract(1, 'day').format('YYYY-MM-DD'));
                setEndDate(today.format('YYYY-MM-DD'));
                break;
            case 'lastweek':
                setStartDate(today.clone().subtract(1, 'week').format('YYYY-MM-DD'));
                setEndDate(today.format('YYYY-MM-DD'));
                break;
            case 'lastmonth':
                setStartDate(today.clone().subtract(1, 'month').format('YYYY-MM-DD'));
                setEndDate(today.format('YYYY-MM-DD'));
                break;
            case 'custom':
                break;
        }
    };

    const columns: ColumnDef<LabelTemplate>[] = [
        {
            accessorKey: 'name',
            header: (data) => (
                <TableHeaderToggle {...data}>Template Name</TableHeaderToggle>
            ),
            cell: ({ row }) => (
                <div className="font-medium">{row.original.name}</div>
            ),
        },
        {
            accessorKey: 'labelType',
            header: (data) => (
                <TableHeaderToggle {...data}>Label Type</TableHeaderToggle>
            ),
            cell: ({ row }) => (
                <div className="uppercase">{row.original.labelType}</div>
            ),
        },
        {
            accessorKey: 'pricingTypeId',
            header: 'Pricing Type',
            cell: ({ row }) => (
                <div className="text-xs text-muted-foreground">
                    {row.original.CompanyStockPricingType?.name}
                </div>
            ),
        },
        {
            accessorKey: 'paperSize',
            header: 'Paper Size (mm)',
            cell: ({ row }) => (
                <div>
                    {Number(row.original.paperWidth).toFixed(0)} ×{' '}
                    {Number(row.original.paperHeight).toFixed(0)}
                </div>
            ),
        },
        {
            id: 'elements',
            header: 'Elements',
            cell: ({ row }) => {
                const count = row.original.templateJson?.elements?.length || 0;
                return (
                    <div className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-700">
                        {count} elements
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: () => <div className="text-center">Actions</div>,
            cell: ({ row }) => {
                const template = row.original;
                return (
                    <div className="flex items-center justify-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handlePreview(template)}>
                            <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handlePrint(template)}>
                            <Printer className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => handleEdit(template)}>
                            <FileText className="h-4 w-4" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    const handlePreview = (template: LabelTemplate) => {
        setCopies(1);
        setPendingAction({ type: 'preview', template });
        setStockModalOpen(true);
    };

    const handlePrint = (template: LabelTemplate) => {
        setCopies(1);
        setPendingAction({ type: 'print', template });
        setStockModalOpen(true);
    };

    // const printPDF = async (pdfUrl: string) => {
    //     try {
    //         //@ts-ignore
    //         if (window.electronAPI?.print) {
    //             const printOptions = {
    //                 silent: true,
    //                 printBackground: true,
    //                 deviceName: selectedPrinter || undefined,
    //                 copies: 1,
    //             };
    //             //@ts-ignore
    //             const success = await window.electronAPI.print(pdfUrl, printOptions);
                
    //             if (success) {
    //                 console.log(`✅ Printed using: ${selectedPrinter || 'Default Printer'}`);
    //             } else {
    //                 alert("Print failed. Please check printer connection.");
    //             }
    //         } else {
    //             // Fallback for browser / if API not available
    //             const printFrame = document.createElement('iframe');
    //             printFrame.style.display = 'none';
    //             printFrame.src = pdfUrl;
    //             document.body.appendChild(printFrame);

    //             printFrame.onload = () => {
    //                 printFrame.contentWindow?.print();
    //                 setTimeout(() => {
    //                     document.body.removeChild(printFrame);
    //                     URL.revokeObjectURL(pdfUrl);
    //                 }, 1000);
    //             };
    //         }
    //     } catch (error) {
    //         console.error('Print initiation failed:', error);
    //         alert("Failed to print. Please check printer connection.");
    //     }
    // };

    // const handlePrintUpdatedLabels = async () => {
    //     if (!selectedTemplateForUpdate) {
    //         alert("Please select a template");
    //         return;
    //     }
    //     if (!startDate || !endDate) {
    //         alert("Please select date range");
    //         return;
    //     }

    //     try {
    //         setActionLoading('updated-print');

    //         const payload: PrintUpdatedLabelsPayload = {
    //             templateId: selectedTemplateForUpdate,
    //             copies: updatedCopies,
    //             startDate,
    //             endDate,
    //         };

    //         // const blob = await printUpdatedLabelsMutation.mutateAsync(payload);
    //         const blob = await printUpdatedLabelsMutation.mutateAsync(payload, {
    //         onError: (error: any) => {
    //             throw error; // Let our outer catch handle it
    //         }
    //     });
    //         const pdfUrl = URL.createObjectURL(blob);
    //         await printPDF(pdfUrl);
    //     } catch (error) {
    //         console.error('Failed to print updated labels:', error);
    //         // alert("  Failed to print updated labels");
    //         if (error?.response?.status === 400 ||
    //             error?.message?.includes("Request failed with status code 400")) {
    //             alert("No updates available for the selected criteria.");
    //         } else {
    //             alert("Failed to print updated labels");
    //         }
    //     } finally {
    //         setActionLoading(null);
    //         setShowUpdatedPrintModal(false);
    //         setSelectedTemplateForUpdate('');
    //         setUpdatedCopies(1);
    //         setDateFilter('lastday');
    //     }
    // };
//     const handlePrintUpdatedLabels = async () => {
//     if (!selectedTemplateForUpdate) {
//         alert("Please select a template");
//         return;
//     }
//     if (!startDate || !endDate) {
//         alert("Please select date range");
//         return;
//     }

//     setActionLoading('updated-print');

//     const payload: PrintUpdatedLabelsPayload = {
//         templateId: selectedTemplateForUpdate,
//         copies: updatedCopies,
//         startDate,
//         endDate,
//     };

//     printUpdatedLabelsMutation.mutate(payload, {
//         onSuccess: (blob) => {
//             if (blob.type.includes("application/json")) {
//         const text = blob.text();
//         const data = JSON.parse(text);

//         if (!data.success) {
//             toast.error(data.error || "No updated labels found");
//             return;
//         }
//     }
//             const pdfUrl = URL.createObjectURL(blob);
//             printPDF(pdfUrl);
//         },
//         onError: (error: any) => {
//             console.error('Print Updated Labels Error:', error);

//             const errorMsg = error?.response?.data?.error || 
//                            error?.response?.data?.message || 
//                            error?.message || '';

//             if (errorMsg.includes("No updated labels found") || error?.response?.status === 400) {
//                 alert("No updates available for the selected criteria.");
//             } else {
//                 alert("Failed to print updated labels. Please try again.");
//             }
//         },
//         onSettled: () => {
//             setActionLoading(null);
//             setShowUpdatedPrintModal(false);
//             setSelectedTemplateForUpdate('');
//             setUpdatedCopies(1);
//             setDateFilter('lastday');
//         }
//     });
// };

// const printPDF = async (pdfUrl: string, isUpdatedPrint = false) => {
//     try {
//         //@ts-ignore
//         if (window.electronAPI?.print) {
//             const printOptions = {
//                 silent: true,
//                 printBackground: true,
//                 deviceName: selectedPrinter || undefined,
//                 copies: 1,
//             };
//             //@ts-ignore
//             const success = await window.electronAPI.print(pdfUrl, printOptions);
            
//             if (!success) {
//                 alert("Print failed. Please check printer connection.");
//             }
//             return;
//         }

//         // Browser fallback (Web)
//         const printFrame = document.createElement('iframe');
//         printFrame.style.display = 'none';
//         printFrame.style.position = 'absolute';
//         printFrame.style.left = '-9999px';
//         printFrame.src = pdfUrl;
        
//         document.body.appendChild(printFrame);

//         // More reliable onload with timeout fallback
//         const handlePrint = () => {
//             try {
//                 printFrame.contentWindow?.focus();
//                 printFrame.contentWindow?.print();
//             } catch (e) {
//                 console.error("Print command failed", e);
//             }
//         };

//         printFrame.onload = () => {
//             setTimeout(handlePrint, 800);
            
//             setTimeout(() => {
//                 document.body.removeChild(printFrame);
//                 URL.revokeObjectURL(pdfUrl);
//             }, 3000);
//         };

//         setTimeout(() => {
//             if (printFrame.parentNode) {
//                 handlePrint();
//                 setTimeout(() => {
//                     if (printFrame.parentNode) {
//                         document.body.removeChild(printFrame);
//                         URL.revokeObjectURL(pdfUrl);
//                     }
//                 }, 1000);
//             }
//         }, 2500);

//     } catch (error) {
//         console.error('Print initiation failed:', error);
//         alert("Failed to print. Please check printer connection.");
//     }
// };

// const printPDF = async (blob: Blob, copies: number = 1) => {
//     try {
//         // Electron
//         //@ts-ignore
//         if (window.electronAPI?.printPdf) {
//             const arrayBuffer = await blob.arrayBuffer();
//             //@ts-ignore
//             const success = await window.electronAPI.printPdf({
//                 buffer: Array.from(new Uint8Array(arrayBuffer)),
//                 deviceName: selectedPrinter || undefined,
//                 copies,
//                 silent: true,
//             });

//             if (!success) {
//                 toast.error("Print failed. Check printer connection.");
//             } else {
//                 toast.success("Print job sent successfully!");
//             }
//             return;
//         }

//         console.log('🌐 Using Browser Fallback');

//         const url = URL.createObjectURL(blob);

//         const newTab = window.open(url, '_blank');
        
//         if (newTab) {
//             setTimeout(() => {
//                 toast.info("PDF opened in new tab. Use Ctrl+P to print or save.", {
//                     duration: 6000
//                 });
//             }, 500);
//         } else {
//             const iframe = document.createElement('iframe');
//             iframe.style.display = 'none';
//             iframe.src = url;
//             document.body.appendChild(iframe);

//             toast.warning("Popup blocked. PDF loaded in background. Check your browser.");
//         }

//         setTimeout(() => URL.revokeObjectURL(url), 60000);

//     } catch (error) {
//         console.error('Print error:', error);
//         toast.error("Failed to process print job");
//     }
// };
//working one
// const printPDF = async (pdfUrl: string, copies: number = 1) => {
//     try {
//         // Electron
//         //@ts-ignore
//         if (window.electronAPI?.printPdfFromUrl) {
//             //@ts-ignore
//             const success = await window.electronAPI.printPdfFromUrl({
//                 url: pdfUrl,
//                 deviceName: selectedPrinter || undefined,
//                 copies,
//                 silent: true,
//             });

//             if (!success) {
//                 toast.error("Print failed. Check printer connection.");
//             } else {
//                 toast.success("Print job sent successfully!");
//             }

//             return;
//         }

//         // Browser fallback
//         console.log("🌐 Using Browser Fallback");

//         const newTab = window.open(pdfUrl, "_blank");

//         if (newTab) {
//             toast.info(
//                 "PDF opened in new tab. Use Ctrl+P to print.",
//                 {
//                     duration: 6000,
//                 }
//             );
//         } else {
//             toast.warning(
//                 "Popup blocked. Please allow popups to print."
//             );
//         }

//     } catch (error) {
//         console.error("Print error:", error);
//         toast.error("Failed to process print job");
//     }
// };
const printPDF = async (input: string | Blob, copies: number = 1) => {
    try {
        //@ts-ignore
        if (window.electronAPI?.printPdf) {
            let payload: any;

            if (typeof input === 'string') {
                // Case 1: URL (S3 link)
                payload = {
                    url: input,
                    deviceName: selectedPrinter || undefined,
                    copies,
                    silent: true,
                };
            } else {
                // Case 2: Blob
                const arrayBuffer = await input.arrayBuffer();
                payload = {
                    buffer: Array.from(new Uint8Array(arrayBuffer)),
                    deviceName: selectedPrinter || undefined,
                    copies,
                    silent: true,
                };
            }
            //@ts-ignore
            const success = await window.electronAPI.printPdf(payload);

            if (success) {
                toast.success("Print job sent successfully!");
            } else {
                toast.error("Print failed. Check printer connection.");
            }
            return;
        }

        // Browser fallback
        console.log("🌐 Using Browser Fallback");
        const url = typeof input === 'string' 
            ? input 
            : URL.createObjectURL(input);

        const newTab = window.open(url, "_blank");

        if (newTab) {
            toast.info("PDF opened in new tab. Use Ctrl+P to print.", { duration: 6000 });
        } else {
            toast.warning("Popup blocked. Please allow popups.");
        }

        if (typeof input !== 'string') {
            setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
    } catch (error) {
        console.error("Print error:", error);
        toast.error("Failed to process print job");
    }
};

// const printPDF = async (blob: Blob, copies: number = 1) => {
//     try {
//         //@ts-ignore
//         if (!window.electronAPI?.printPdf) {
//             // Browser fallback
//             const url = URL.createObjectURL(blob);
//             const iframe = document.createElement('iframe');
//             iframe.style.display = 'none';
//             iframe.src = url;
//             document.body.appendChild(iframe);
//             return;
//         }

//         const arrayBuffer = await blob.arrayBuffer();
//         //@ts-ignore
//         const success = await window.electronAPI.printPdf({
//             buffer: Array.from(new Uint8Array(arrayBuffer)),
//             deviceName: selectedPrinter || undefined,
//             copies,
//             silent: true,
//         });

//         if (!success) {
//             toast.error("Print failed. Check printer connection.");
//         }
//     } catch (error) {
//         console.error(error);
//         toast.error("Failed to send print job");
//     }
// };


// const handlePrintUpdatedLabels = async () => {
//     if (!selectedTemplateForUpdate) {
//         toast.error("Please select a template");
//         return;
//     }

//     if (!startDate || !endDate) {
//         toast.error("Please select date range");
//         return;
//     }

//     setActionLoading("updated-print");

//     const payload: PrintUpdatedLabelsPayload = {
//         templateId: selectedTemplateForUpdate,
//         copies: updatedCopies,
//         startDate,
//         endDate,
//     };

//     printUpdatedLabelsMutation.mutate(payload, {
//         onSuccess: async (blob: Blob) => {
//             try {
//                 // Backend returned JSON instead of PDF
//                 if (blob.type.includes("application/json")) {
//                     const text = await blob.text();
//                     const data = JSON.parse(text);

//                     if (!data.success) {
//                         toast.error(data.error || "No updated labels found");
//                         return;
//                     }
//                 }

//                 // Otherwise, assume it's a PDF
//                 const pdfUrl = URL.createObjectURL(blob);
//                 printPDF(blob,updatedCopies);
//             } catch (err) {
//                 console.error("Failed to process response:", err);
//                 toast.error("Unexpected response from server.");
//             }
//         },

//         onError: (error: any) => {
//             console.error("Print Updated Labels Error:", error);

//             const errorMsg =
//                 error?.response?.data?.error ||
//                 error?.response?.data?.message ||
//                 error?.message ||
//                 "";

//             if (
//                 errorMsg.includes("No updated labels found") ||
//                 error?.response?.status === 400
//             ) {
//                 toast.error("No updates available for the selected criteria.");
//             } else {
//                 toast.error("Failed to print updated labels. Please try again.");
//             }
//         },

//         onSettled: () => {
//             setActionLoading(null);
//             setShowUpdatedPrintModal(false);
//             setSelectedTemplateForUpdate("");
//             setUpdatedCopies(1);
//             setDateFilter("lastday");
//         },
//     });
// };
const handlePrintUpdatedLabels = async () => {
    if (!selectedTemplateForUpdate) {
        toast.error("Please select a template");
        return;
    }

    if (!startDate || !endDate) {
        toast.error("Please select date range");
        return;
    }

    setActionLoading("updated-print");

    const payload: PrintUpdatedLabelsPayload = {
        templateId: selectedTemplateForUpdate,
        copies: updatedCopies,
        startDate,
        endDate,
    };

    printUpdatedLabelsMutation.mutate(payload, {
        onSuccess: async (data) => {
            try {
                if (!data.success) {
                    toast.error(data.error || "No updated labels found");
                    return;
                }

                if (!data.pdfUrl) {
                    toast.error("PDF URL not received from server.");
                    return;
                }

                await printPDF(data.pdfUrl, updatedCopies);

            } catch (err) {
                console.error("Failed to process response:", err);
                toast.error("Unexpected response from server.");
            }
        },

        onError: (error: any) => {
            console.error("Print Updated Labels Error:", error);

            const errorMsg =
                error?.response?.data?.error ||
                error?.response?.data?.message ||
                error?.message ||
                "";

            if (
                errorMsg.includes("No updated labels found") ||
                error?.response?.status === 400
            ) {
                toast.error("No updates available for the selected criteria.");
            } else {
                toast.error("Failed to print updated labels. Please try again.");
            }
        },

        onSettled: () => {
            setActionLoading(null);
            setShowUpdatedPrintModal(false);
            setSelectedTemplateForUpdate("");
            setUpdatedCopies(1);
            setDateFilter("lastday");
        },
    });
};

    const handleBarcodeScan = async (barcode: string) => {
        if (!barcode?.trim()) return;

        try {
            setActionLoading('barcode-print');

            const payload: PrintByBarcodePayload = {
                barcode: barcode.trim(),
            };

            const blob = await printByBarcodeMutation.mutateAsync(payload);
            const pdfUrl = URL.createObjectURL(blob);
            await printPDF(blob);
        } catch (error) {
            console.error('Failed to print label by barcode:', error);
            alert(`Failed to print label for barcode: ${barcode}`);
        } finally {
            setActionLoading(null);
        }
    };

    const handleConfirmStockAction = async () => {
        if (!pendingAction.template) return;

        const payload = {
            templateId: pendingAction.template.id,
            companyStockDetailIds: selectedStocks,
        };

        try {
            setActionLoading(pendingAction.type);

            if (pendingAction.type === 'preview') {
                const blob = await previewMutation.mutateAsync(payload);
                const pdfUrl = URL.createObjectURL(blob);
                setPreviewData(pdfUrl);
                setShowPreviewModal(true);
            }

            if (pendingAction.type === 'print') {
                const blob = await printMutation.mutateAsync({
                    ...payload,
                    copies,
                });
                const pdfUrl = URL.createObjectURL(blob);
                printPDF(blob,copies);
            }
        } finally {
            setActionLoading(null);
            setStockModalOpen(false);
            setSelectedStocks([]);
            setCopies(1);
            setPendingAction({ type: null, template: null });
            setStockPagination({ pageIndex: 0, pageSize: 10 });
        }
    };

    const handleEdit = (template: LabelTemplate) => {
        setSelectedTemplate(template);
        setShowForm(true);
        setViewMode('form');
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Are you sure you want to delete this label template?')) {
            deleteMutation.mutate({ id });
        }
    };

    const handleAddNew = () => {
        setSelectedTemplate(null);
        setShowForm(true);
        setViewMode('form');
    };

    const onFormClose = async (refresh = false) => {
        setShowForm(false);
        setSelectedTemplate(null);
        setViewMode('list');

        if (refresh) {
            await query.refetch();
        }
    };

    const closePreview = () => {
        if (previewData) {
            URL.revokeObjectURL(previewData);
            setPreviewData(null);
        }
        setShowPreviewModal(false);
    };

    const handleStockPageChange = (newPageIndex: number) => {
        if (newPageIndex < 0 || newPageIndex >= totalStockPages) return;
        
        setIsStockPageLoading(true);
        setStockPagination(prev => ({ ...prev, pageIndex: newPageIndex }));
        
        setTimeout(() => {
            setIsStockPageLoading(false);
        }, 250);
    };

    return (
        <PageLoader isLoading={isLoading}>
            {viewMode === 'list' && (
                <div className="space-y-4 px-2">
                    <div className="flex justify-between items-center">
                        <div className="text-lg font-bold">Label Templates</div>
                        
                        <div className="flex items-center gap-3">
                            <div className="text-sm">Printer:</div>
                            <select
                                value={selectedPrinter}
                                onChange={(e) => handlePrinterChange(e.target.value)}
                                className="border rounded px-3 py-1 text-sm"
                                disabled={loadingPrinters}
                            >
                                <option value="">-- Select Printer --</option>
                                {printers.map((printer: any, index: number) => (
                                    <option key={index} value={printer.name}>
                                        {printer.name} {printer.isDefault ? '(Default)' : ''}
                                    </option>
                                ))}
                            </select>
                            <Button 
                                variant="outline" 
                                size="sm"
                                onClick={fetchPrinters}
                                disabled={loadingPrinters}
                            >
                                {loadingPrinters ? 'Refreshing...' : 'Refresh Printers'}
                            </Button>
                        </div>
                    </div>

                    <DataTable
                        query={query}
                        data={templatesData?.data || []}
                        columns={columns}
                        pagination={pagination}
                        setPagination={setPagination}
                        totalRowCount={totalRowCount}
                    >
                        <div className="flex justify-between items-center">
                            <Input
                                className='w-44'
                                placeholder="Search template..."
                                value={filters.search || ''}
                                onChange={(e) =>
                                    setFilters((prev) => ({
                                        ...prev,
                                        search: e.target.value,
                                    }))
                                }
                                // onKeyDown={(e) => {
                                //     if (e.key === 'Enter') {
                                //         handleFilters?.();        // ← This is often needed
                                //     }
                                // }}
                            />

                            <div className="flex items-center gap-3">
                                <Button 
                                    variant="outline" 
                                    onClick={() => {
                                        setShowUpdatedPrintModal(true);
                                        handleDateFilterChange('lastday');
                                    }}
                                >
                                    <Printer className="h-4 w-4 mr-2" />
                                    Print Updated Labels
                                </Button>

                                <Button onClick={handleAddNew}>
                                    <Plus className="h-4 w-4" />
                                    New Template
                                </Button>
                            </div>
                        </div>
                    </DataTable>

                    <BarcodeScanner 
                        onScan={handleBarcodeScan} 
                        active={true} 
                    />
                </div>
            )}

            {viewMode === 'form' && (
                <div className="p-4">
                    <LabelTemplateForm
                        editingTemplate={selectedTemplate}
                        open={true}
                        onClose={(refresh?: boolean) => {
                            setSelectedTemplate(null);
                            setViewMode('list');

                            if (refresh) {
                                query.refetch();
                            }
                        }}
                    />
                </div>
            )}

            {/* Stock Selection Modal - unchanged */}
            {stockModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-[480px] max-h-[85vh] flex flex-col">
                        <h2 className="font-bold text-xl mb-4">Select Stock Items</h2>

                        <div className="flex-1 overflow-hidden flex flex-col min-h-0">
                            <div className="max-h-[320px] overflow-auto space-y-2 pr-2 border rounded-md p-3 bg-gray-50 relative flex-1">
                                {(isStockLoading || isStockPageLoading) ? (
                                    <div className="h-full flex items-center justify-center">
                                        <div className="flex flex-col items-center gap-3">
                                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                            <p className="text-sm text-muted-foreground">Loading stock items...</p>
                                        </div>
                                    </div>
                                ) : (
                                    stockRows.map((stock: any) => (
                                        <label 
                                            key={stock.id} 
                                            className="flex gap-2 items-center p-2 hover:bg-white rounded border bg-white"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={selectedStocks.includes(stock.id)}
                                                onChange={(e) => {
                                                    if (e.target.checked) {
                                                        setSelectedStocks((p) => [...p, stock.id]);
                                                    } else {
                                                        setSelectedStocks((p) =>
                                                            p.filter((id) => id !== stock.id)
                                                        );
                                                    }
                                                }}
                                            />
                                            <span className="text-sm">{stock.description}</span>
                                        </label>
                                    ))
                                )}

                                {!isStockLoading && !isStockPageLoading && stockRows.length === 0 && (
                                    <div className="h-full flex items-center justify-center">
                                        <p className="text-center text-muted-foreground">
                                            No stock items found
                                        </p>
                                    </div>
                                )}
                            </div>

                            <div className="flex items-center justify-between border-t pt-4 mt-4">
                                <div className="text-sm text-muted-foreground">
                                    Page <span className="font-medium text-foreground">{stockPagination.pageIndex + 1}</span> of {totalStockPages}
                                </div>
                                
                                <div className="flex items-center gap-3">
                                    <div className="text-sm text-muted-foreground">
                                        {stockRows.length} of {stockTotalCount} items
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleStockPageChange(stockPagination.pageIndex - 1)}
                                            disabled={stockPagination.pageIndex === 0 || isStockPageLoading}
                                        >
                                            Previous
                                        </Button>
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={() => handleStockPageChange(stockPagination.pageIndex + 1)}
                                            disabled={
                                                stockPagination.pageIndex + 1 >= totalStockPages || 
                                                isStockPageLoading
                                            }
                                        >
                                            Next
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {pendingAction.type === 'print' && (
                            <div className="space-y-2 mt-4">
                                <label className="text-sm font-medium">
                                    Number of Copies
                                </label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={copies}
                                    onChange={(e) =>
                                        setCopies(
                                            Math.max(
                                                1,
                                                Number(e.target.value) || 1
                                            )
                                        )
                                    }
                                />
                            </div>
                        )}

                        <div className="flex justify-end gap-2 mt-6">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setStockModalOpen(false);
                                    setSelectedStocks([]);
                                    setStockPagination({ pageIndex: 0, pageSize: 10 });
                                }}
                            >
                                Cancel
                            </Button>

                            <Button 
                                onClick={handleConfirmStockAction}
                                disabled={selectedStocks.length === 0 || actionLoading !== null}
                            >
                                {actionLoading ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        {actionLoading === 'preview'
                                            ? 'Generating Preview...'
                                            : 'Preparing Print...'}
                                    </>
                                ) : (
                                    `Confirm (${selectedStocks.length} selected)`
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {/* Print Updated Labels Modal */}
            {showUpdatedPrintModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                    <div className="bg-white p-6 rounded-lg w-[460px] space-y-5">
                        <h2 className="font-bold text-xl">Print Updated Labels</h2>

                        <div className="space-y-4">
                            <div>
                                <Label>Template</Label>
                                <Select value={selectedTemplateForUpdate} onValueChange={setSelectedTemplateForUpdate}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select template" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {templatesData?.data?.map((template: LabelTemplate) => (
                                            <SelectItem key={template.id} value={template.id}>
                                                {template.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label>Number of Copies</Label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={updatedCopies}
                                    onChange={(e) => setUpdatedCopies(Math.max(1, Number(e.target.value) || 1))}
                                />
                            </div>

                            <div>
                                <Label>Date Range</Label>
                                <Select value={dateFilter} onValueChange={(val: DateFilter) => handleDateFilterChange(val)}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="lastday">Last Day</SelectItem>
                                        <SelectItem value="lastweek">Last Week</SelectItem>
                                        <SelectItem value="lastmonth">Last Month</SelectItem>
                                        <SelectItem value="custom">Custom Range</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            {dateFilter === 'custom' && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <Label>Start Date</Label>
                                        <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                                    </div>
                                    <div>
                                        <Label>End Date</Label>
                                        <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <Button variant="outline" onClick={() => setShowUpdatedPrintModal(false)}>
                                Cancel
                            </Button>
                            <Button 
                                onClick={handlePrintUpdatedLabels}
                                disabled={!selectedTemplateForUpdate || !startDate || !endDate || actionLoading !== null}
                            >
                                {actionLoading === 'updated-print' ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Printing...
                                    </>
                                ) : (
                                    'Print Updated Labels'
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}

            {showPreviewModal && previewData && (
                <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
                    <div className="bg-white w-full max-w-4xl h-[90vh] rounded-lg shadow-xl flex flex-col overflow-hidden">
                        <div className="flex items-center justify-between p-4 border-b">
                            <h2 className="font-semibold text-lg">Label Preview</h2>
                            <div className="flex gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => printPDF(previewData)}
                                >
                                    <Printer className="h-4 w-4 mr-2" />
                                    Print
                                </Button>
                                <Button variant="outline" onClick={closePreview}>
                                    Close
                                </Button>
                            </div>
                        </div>

                        <div className="flex-1 p-4 bg-gray-50 overflow-auto">
                            <iframe
                                src={previewData}
                                className="w-full h-full border rounded-lg bg-white min-h-[600px]"
                                title="Label Preview"
                            />
                        </div>
                    </div>
                </div>
            )}
        </PageLoader>
    );
};

export default LabelTemplates;