import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Eye, Trash2, Printer, FileText } from 'lucide-react';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef, type PaginationState } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import { Input } from '@/components/ui/input';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';
import { Separator } from '@/components/ui/separator';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';

import {
    useGetAllLabelTemplates,
    useDeleteLabelTemplate,
    usePreviewLabel,
    usePrintLabel,
    LabelTemplate,
    LabelType,
    LabelStatus,
} from '@/api-queries/barcode';

import { useCompanyStockDetailsList } from '@/api-queries/company/stock-details';

import LabelTemplateForm from './label-template-form';

type ViewMode = 'list' | 'form';

const LabelTemplates = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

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

    const query = useGetAllLabelTemplates(
        {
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

    const [selectedTemplate, setSelectedTemplate] = useState<LabelTemplate | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [previewData, setPreviewData] = useState<any>(null);

    const { data: stockList } = useCompanyStockDetailsList({
        limit: 10,
        offset: 1,
    });

    const [stockModalOpen, setStockModalOpen] = useState(false);
    const [selectedStocks, setSelectedStocks] = useState<string[]>([]);
    const [pendingAction, setPendingAction] = useState<{
        type: 'preview' | 'print' | null;
        template: LabelTemplate | null;
    }>({ type: null, template: null });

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
                    {row.original.pricingTypeId}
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
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePreview(template)}
                        >
                            <Eye className="h-4 w-4" />
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handlePrint(template)}
                        >
                            <Printer className="h-4 w-4" />
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(template)}
                        >
                            <FileText className="h-4 w-4" />
                        </Button>

                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(template.id)}
                            className="text-destructive"
                        >
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                );
            },
        },
    ];

    const handlePreview = (template: LabelTemplate) => {
        setPendingAction({ type: 'preview', template });
        setStockModalOpen(true);
    };

    const handlePrint = (template: LabelTemplate) => {
        setPendingAction({ type: 'print', template });
        setStockModalOpen(true);
    };

    const handleConfirmStockAction = async () => {
        if (!pendingAction.template) return;

        const payload = {
            templateId: pendingAction.template.id,
            companyStockDetailIds: selectedStocks,
        };

        if (pendingAction.type === 'preview') {
            const result = await previewMutation.mutateAsync(payload);
            setPreviewData(result);
        }

        if (pendingAction.type === 'print') {
            printMutation.mutate({
                ...payload,
                copies: 1,
            });
        }

        setStockModalOpen(false);
        setSelectedStocks([]);
        setPendingAction({ type: null, template: null });
    };

    const handleEdit = (template: LabelTemplate) => {
        setSelectedTemplate(template);
        setShowForm(true);
    };

    const handleDelete = (id: string) => {
        if (window.confirm('Are you sure you want to delete this label template?')) {
            deleteMutation.mutate({ id });
        }
    };

    const handleAddNew = () => {
        setSelectedTemplate(null);
        setShowForm(true);
    };

    const onFormClose = () => {
        setShowForm(false);
        setSelectedTemplate(null);
    };

    return (
        <PageLoader isLoading={isLoading}>
            {viewMode === 'list' && (
                <div className="space-y-4 px-2">
                    <div className="flex justify-between items-center">
                        <div className="text-lg font-bold">Label Templates</div>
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
                                placeholder="Search template..."
                                value={filters.search || ''}
                                onChange={(e) =>
                                    setFilters((prev) => ({
                                        ...prev,
                                        search: e.target.value,
                                    }))
                                }
                            />

                            <Button onClick={() => setViewMode('form')}>
                                <Plus className="h-4 w-4" />
                                New Template
                            </Button>
                        </div>
                    </DataTable>
                </div>
            )}

            {viewMode === 'form' && (
                <div className="p-4">
                    <LabelTemplateForm
                        editingTemplate={selectedTemplate}
                        open={true}
                        onClose={() => {
                            setSelectedTemplate(null);
                            setViewMode('list');
                        }}
                    />
                </div>
            )}

            {stockModalOpen && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
                    <div className="bg-white p-4 rounded w-[420px] space-y-3">
                        <h2 className="font-bold">Select Stock</h2>

                        <div className="max-h-[250px] overflow-auto space-y-2">
                            {stockList?.data?.rows.map((stock: any) => (
                                <label key={stock.id} className="flex gap-2 items-center">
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
                                    {stock.description}
                                </label>
                            ))}
                        </div>

                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setStockModalOpen(false);
                                    setSelectedStocks([]);
                                }}
                            >
                                Cancel
                            </Button>

                            <Button onClick={handleConfirmStockAction}>
                                Confirm
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </PageLoader>
    );
};

export default LabelTemplates;