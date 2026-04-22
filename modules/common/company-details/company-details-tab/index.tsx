import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Edit, Trash2, Plus, Mail, Phone, MapPin, User, List, QrCode, Ruler } from 'lucide-react';
import CompanyDetailForm from './company-detail-form';
import { TableHeaderToggle } from '@/components/table';
import { type ColumnDef } from '@tanstack/react-table';
import { PageLoader } from '@/components/custom-components/PageLoader';
import { DataTable } from '@/components/dynamic-table/data-table';
import { useGetCompanies, Company, useRemoveCompany, FilterProps } from '@/api-queries/company-details';
import DeleteConfirmation from '@/components/custom-components/DeleteConfirmation';
import { toast } from 'sonner';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import useTableFilters from '@/components/list-only-table/use-table-filters';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';
import { Input } from '@/components/ui/input';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';

const CompaniesList = () => {
    const userGroupPermissions = useUsersPermissions();
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);

    const [selectedItem, setSelectedItem] = useState<Company | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);

    const initialFilters = {
        search: '',
    };

    const {
        filters,
        setFilters,
        handleFilters,
        clearFilters,
        appliedFilters,
        showClearButton,
        pagination,
        setPagination,
    } = useTableFilters<FilterProps>(initialFilters, 5);

    const query = useGetCompanies({
        limit: pagination.pageSize,
        offset: pagination.pageIndex * pagination.pageSize,
        ...(appliedFilters?.search ? { search: appliedFilters?.search } : {}),
    });
    const { data: companies, isLoading } = query;
    const totalRowCount = query?.data?.count || 0;

    const columns: ColumnDef<Company>[] = [
        {
            accessorKey: 'companyIdentificationNumber',
            header: (data) => <TableHeaderToggle {...data}>UID</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.companyIdentificationNumber}</div>,
        },
        {
            accessorKey: 'companyName',
            header: (data) => <TableHeaderToggle {...data}>Name</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.companyName}</div>,
        },
        {
            accessorKey: 'companyRegistrationNumber',
            header: (data) => <TableHeaderToggle {...data}>Reg. No.</TableHeaderToggle>,
            cell: ({ row }) => <div>{row.original.companyRegistrationNumber}</div>,
        },
        {
            accessorKey: 'emailAddress',
            header: (data) => <TableHeaderToggle {...data}>Contact Details</TableHeaderToggle>,
            cell: ({ row }) => {
                const contact = row?.original;

                return (
                    <div className="max-w-[300px] space-y-1">
                        <div className="flex items-center gap-2">
                            <MapPin className="!h-4 !w-4 shrink-0" />{' '}
                            <div className="text-wrap">
                                {contact?.addressLineOne
                                    ? `${contact?.addressLineOne} ${
                                          contact?.addressLineTwo ? `, ${contact?.addressLineTwo}` : ''
                                      } ${contact?.addressLineThree ? `, ${contact?.addressLineThree}` : ''}  ${
                                          contact?.addressLineFour ? `, ${contact?.addressLineFour}` : ''
                                      }`
                                    : 'N/A'}{' '}
                                {contact?.postalCode ? `, ${contact?.postalCode}` : ''}
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Mail className="!h-4 !w-4 shrink-0" /> {contact?.emailAddress || 'N/A'}
                        </div>
                        <div className="flex items-center gap-2">
                            <Phone className="!h-4 !w-4 shrink-0" /> {contact?.telephone || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        // {
        //     accessorKey: 'storeContactName',
        //     header: (data) => <TableHeaderToggle {...data}>Store Details</TableHeaderToggle>,
        //     cell: ({ row }) => {
        //         const storeDetails = row?.original;

        //         return (
        //             <div className="space-y-1">
        //                 <div className="flex items-center gap-2">
        //                     <User className="!h-4 !w-4" /> {storeDetails?.storeContactName || 'N/A'}
        //                 </div>
        //                 <div className="flex items-center gap-2">
        //                     <List className="!h-4 !w-4" /> {storeDetails?.storeCategory || 'N/A'}
        //                 </div>
        //                 <div className="flex items-center gap-2">
        //                     <QrCode className="!h-4 !w-4" /> {storeDetails?.storeId || 'N/A'}
        //                 </div>
        //                 <div className="flex items-center gap-2">
        //                     <MapPin className="!h-4 !w-4" /> {storeDetails?.storeRegion || 'N/A'}
        //                 </div>
        //                 <div className="flex items-center gap-2">
        //                     <Ruler className="!h-4 !w-4" /> {storeDetails?.storeSize || 'N/A'}
        //                 </div>
        //             </div>
        //         );
        //     },
        // },
        {
            accessorKey: 'bankAccountNumber',
            header: (data) => <TableHeaderToggle {...data}>Account Number</TableHeaderToggle>,
            cell: ({ row }) => {
                const bankDetails = row?.original;

                return (
                    <div className="space-y-1">
                        <div>
                            <b>Acc. No.: </b>
                            {bankDetails?.bankAccountNumber || 'N/A'}
                        </div>
                        <div>
                            <b>Bank Name: </b>
                            {bankDetails?.bankName || 'N/A'}
                        </div>
                        <div>
                            <b>Branch Code: </b>
                            {bankDetails?.bankBranchCode || 'N/A'}
                        </div>
                        <div>
                            <b>Type: </b>
                            {bankDetails?.bankAccountType || 'N/A'}
                        </div>
                    </div>
                );
            },
        },
        {
            id: 'actions',
            header: ({ column }) => <div className="text-center">Actions</div>,
            cell: ({ row }) => (
                <div className="flex items-center justify-center gap-1">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.COMPANY_DETAILS.code,
                                    [SYSTEM_PERMISSIONS.UPDATE],
                                )
                            ) {
                                e.stopPropagation();
                                onEditData(row.original);
                            } else {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                        }}
                        className="h-8 w-8 p-0"
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                            if (
                                hasPermission(
                                    userGroupPermissions,
                                    SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.COMPANY_DETAILS.code,
                                    [SYSTEM_PERMISSIONS.DELETE],
                                )
                            ) {
                                e.preventDefault();
                                setSelectedItem(row.original);
                                setIsDeleteOpen(true);
                            } else {
                                setIsPermissionDeniedOpen(true);
                                return;
                            }
                        }}
                        className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
            ),
        },
    ];

    const [open, setOpen] = useState(false);
    const [editData, setEditData] = useState<Company | null>(null);

    const onAddData = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(true);
    };

    const onEditData = (data: Company) => {
        setEditData(data);
        setSelectedItem(null);
        setOpen(true);
    };

    const onClose = () => {
        setEditData(null);
        setSelectedItem(null);
        setOpen(false);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleApplyFilters();
    };

    const handleClearSearch = () => {
        clearFilters();
    };

    const handleApplyFilters = () => {
        handleFilters(filters);
    };

    const { mutate: removeCompanyDetails } = useRemoveCompany();

    const handleDelete = () => {
        if (selectedItem?.id)
            removeCompanyDetails(selectedItem?.id, {
                onSuccess: () => {
                    setSelectedItem(null);
                    toast.success('Company deleted successfully');
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response.data.message || 'Internal Server Error!');
                },
            });
    };

    const onClosePermissionDenied = () => {
        setIsPermissionDeniedOpen(false);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-2">
                <DataTable
                    query={query}
                    data={companies?.data || []}
                    columns={columns}
                    pagination={pagination}
                    setPagination={setPagination}
                    totalRowCount={totalRowCount}
                >
                    <div className="flex items-center justify-between">
                        <div className="flex w-full items-center gap-2">
                            <Input
                                placeholder="Search by company name or id..."
                                value={filters.search || ''}
                                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                                onKeyDown={handleKeyDown}
                                className="!max-w-sm"
                            />
                            <FilterActionButtons
                                onApplyFilters={handleApplyFilters}
                                onClearClick={handleClearSearch}
                                showClearButton={showClearButton}
                            />
                        </div>
                        <Button
                            onClick={() => {
                                if (
                                    hasPermission(
                                        userGroupPermissions,
                                        SYSTEM_MODULES.UTILITIES.SETUP.COMPANY_DETAILS.COMPANY_DETAILS.code,
                                        [SYSTEM_PERMISSIONS.CREATE],
                                    )
                                ) {
                                    onAddData();
                                } else {
                                    setIsPermissionDeniedOpen(true);
                                    return;
                                }
                            }}
                            className="flex items-center gap-2"
                        >
                            <Plus className="h-4 w-4" />
                            Add Company
                        </Button>
                    </div>
                </DataTable>

                <CompanyDetailForm open={open} onClose={onClose} editData={editData} key={editData?.id || null} />

                <DeleteConfirmation
                    open={isDeleteOpen}
                    onClose={() => setIsDeleteOpen(false)}
                    title={`Are you sure you want to delete ${selectedItem?.companyName}`}
                    onConfirm={handleDelete}
                />
            </div>

            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={onClosePermissionDenied}
                options={{ description: "You don't have access to add/update the companies." }}
            />
        </PageLoader>
    );
};

export default CompaniesList;
