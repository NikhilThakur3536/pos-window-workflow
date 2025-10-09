import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Edit, Trash2, Plus } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { axiosInstance } from '@/api-queries';
import { toast } from 'sonner';
import StockContractPriceForm from './contract-price-form';
import { useGetStockContractPrices, useDeleteStockContractPrice } from '@/api-queries/contract-prices';
import { hasPermission, ViewAccessDeniedDialog } from '@/components/permission-guards';
import { SYSTEM_MODULES, SYSTEM_PERMISSIONS } from '@/lib/constant';
import useUsersPermissions from '@/components/permission-guards/useUsersPermissions';

interface Stock {
    id: string;
    itemCode: string;
    description: string;
    barcode: string | null;
    generalCode: string | null;
    stockTypeId: string | null;
    storageLocation: string | null;
    createdAt: string;
    updatedAt: string;
    rows: String;
}

// Updated StockContractPrice interface to match API response
interface StockContractPrice {
    id: string;
    discountType: string;
    companyStockDetailId: string;
    discountPercent: string;
    latestCost: string;
    sellPriceExclusive: string;
    sellPriceInclusive: string;
    startDate: string;
    endDate: string;
    appliesAtPOS: boolean;
    companyDebtorId: string | null; // Added
    groupId: string | null; // Added
    majorDepartmentId: string | null; // Added
    minorDepartmentId: string | null; // Added
    CompanyStockDetail: Stock;
}

interface StockResponse {
    count: number;
    rows: StockContractPrice[];
}

interface ContractPricesProps {}

const fetchStocks = async (): Promise<StockResponse> => {
    const response = await axiosInstance.post('/api/company/companyStockContractPrice/all');
    return response.data;
};

const ContractPrices: React.FC<ContractPricesProps> = () => {
    const [filter, setFilter] = useState<string>('Discount per Product per Debtor');
    const [globalFilter, setGlobalFilter] = useState('');
    const [selectedItem, setSelectedItem] = useState<StockContractPrice | null>(null);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isPermissionDeniedOpen, setIsPermissionDeniedOpen] = useState(false);
    const [page, setPage] = useState(1);
    const limit = 10;

    const userGroupPermissions = useUsersPermissions();

    const {
        data: contractPriceData,
        isLoading: isLoadingPrices,
        error: priceError,
    } = useGetStockContractPrices({
        limit,
        offset: (page - 1) * limit,
        searchKey: globalFilter,
    });

    const {
        data: stockData,
        isLoading: isLoadingStocks,
        error: stockError,
    } = useQuery<StockResponse, Error>({
        queryKey: ['companyStockContractPrices'],
        queryFn: fetchStocks,
        staleTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
    });

    const deleteMutation = useDeleteStockContractPrice();

    // Map stock contract prices directly from the API response
    const stockMap = useMemo(() => {
        const map = new Map<string, Stock>();
        stockData?.rows.forEach((stock) => {
            if (stock.CompanyStockDetail) {
                map.set(stock.companyStockDetailId, stock.CompanyStockDetail);
            }
        });
        return map;
    }, [stockData]);

    const filteredData = useMemo(() => {
        const prices = contractPriceData?.rows || [];
        return prices.filter(
            (item: StockContractPrice) =>
                (filter === 'All' || item.discountType === filter) &&
                (item.companyStockDetailId?.toLowerCase().includes(globalFilter.toLowerCase()) ||
                    stockMap
                        .get(item.companyStockDetailId)
                        ?.description?.toLowerCase()
                        .includes(globalFilter.toLowerCase()) ||
                    stockMap
                        .get(item.companyStockDetailId)
                        ?.itemCode?.toLowerCase()
                        .includes(globalFilter.toLowerCase())),
        );
    }, [contractPriceData, globalFilter, filter, stockMap]);

    const handleDelete = () => {
        if (selectedItem?.id) {
            deleteMutation.mutate(selectedItem.id, {
                onSuccess: () => {
                    toast.success('Stock Contract Price deleted successfully');
                    setSelectedItem(null);
                    setIsDeleteOpen(false);
                },
                onError: (error: any) => {
                    toast.error(error?.response?.data?.message || 'Failed to delete contract price');
                },
            });
        }
    };

    const handleAddNew = () => {
        if (
            hasPermission(userGroupPermissions, SYSTEM_MODULES?.STOCK?.CONTRACT_PRICE_MAINTENANCE.code, [
                SYSTEM_PERMISSIONS.CREATE,
            ])
        ) {
            setSelectedItem(null);
            setIsFormOpen(true);
        } else {
            setIsPermissionDeniedOpen(true);
        }
    };

    const handleEdit = (item: StockContractPrice) => {
        if (
            hasPermission(userGroupPermissions, SYSTEM_MODULES?.STOCK?.CONTRACT_PRICE_MAINTENANCE.code, [
                SYSTEM_PERMISSIONS.UPDATE,
            ])
        ) {
            setSelectedItem(item);
            setIsFormOpen(true);
        } else {
            setIsPermissionDeniedOpen(true);
        }
    };

    const handleFormClose = () => {
        setIsFormOpen(false);
        setSelectedItem(null);
    };

    const totalPages = Math.ceil((contractPriceData?.count || 0) / limit);

    return (
        <div className="min-h-screen bg-gray-200">
            {(priceError || stockError) && (
                <div className="mb-4 rounded bg-red-100 p-4 text-red-700">
                    {priceError?.message || stockError?.message || 'Failed to fetch data'}
                </div>
            )}
            <div className="border-b border-gray-300 bg-white p-4">
                <div className="flex justify-between">
                    <div>
                        <label className="mr-2">Select Contract Price Filter</label>
                        <div className="flex flex-col space-y-1">
                            {[
                                'All',
                                'Discount per Product per Debtor',
                                'Discount per Department per Debtor',
                                "Discount per Product per Debtor's Group",
                                "Discount per Department per Debtor's Group",
                            ].map((option) => (
                                <label key={option} className="flex items-center">
                                    <input
                                        type="radio"
                                        value={option}
                                        name="filter"
                                        checked={filter === option}
                                        onChange={() => setFilter(option)}
                                        disabled={isLoadingPrices || isLoadingStocks || deleteMutation.isPending}
                                    />{' '}
                                    {option}
                                </label>
                            ))}
                        </div>
                    </div>
                    <div className="w-1/3">
                        <label className="mb-1 block">Search</label>
                        <Input
                            value={globalFilter}
                            onChange={(e) => setGlobalFilter(e.target.value)}
                            placeholder="Search by stock ID, item code, or description..."
                            className="w-full"
                            disabled={isLoadingPrices || isLoadingStocks || deleteMutation.isPending}
                        />
                        <Button
                            variant="outline"
                            onClick={() => setGlobalFilter('')}
                            className="mt-2 w-full"
                            disabled={isLoadingPrices || isLoadingStocks || deleteMutation.isPending}
                        >
                            Clear Filter
                        </Button>
                    </div>
                </div>
            </div>
            <div className="border-b border-gray-300 bg-white p-2">
                <table className="w-full border-collapse border border-gray-300">
                    <thead>
                        <tr className="bg-gray-100">
                            <th className="border p-2">Debtor or Group</th>
                            <th className="border p-2 text-center">Product or Department</th>
                            <th className="border p-2 text-center">Discount</th>
                            <th className="border p-2 text-center">Stock Description</th>
                            <th className="border p-2 text-center">Price (Excl)</th>
                            <th className="border p-2">Discount Type</th>
                            <th className="border p-2 text-center">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoadingPrices || isLoadingStocks ? (
                            <tr>
                                <td colSpan={7} className="p-4 text-center">
                                    Loading data...
                                </td>
                            </tr>
                        ) : filteredData.length ? (
                            filteredData.map((row: StockContractPrice) => {
                                const stock = stockMap.get(row.companyStockDetailId);
                                return (
                                    <tr key={row.id} className="cursor-pointer hover:bg-gray-50">
                                        <td className="border p-2">{row.companyDebtorId || row.groupId || '-'}</td>
                                        <td className="border p-2 text-center">
                                            {stock?.itemCode || row.majorDepartmentId || row.minorDepartmentId || '-'}
                                        </td>
                                        <td className="border p-2 text-center">{row.discountPercent || '-'}</td>
                                        <td className="border p-2 text-center">{stock?.description || '-'}</td>
                                        <td className="border p-2 text-center">{row.sellPriceExclusive || '-'}</td>
                                        <td className="border p-2">{row.discountType || '-'}</td>
                                        <td className="border p-2 text-center">
                                            <div className="flex items-center justify-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 w-8 p-0"
                                                    onClick={() => handleEdit(row)}
                                                    disabled={
                                                        isLoadingPrices || isLoadingStocks || deleteMutation.isPending
                                                    }
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                                                    onClick={() => {
                                                        setSelectedItem(row);
                                                        setIsDeleteOpen(true);
                                                    }}
                                                    disabled={
                                                        isLoadingPrices || isLoadingStocks || deleteMutation.isPending
                                                    }
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })
                        ) : (
                            <tr>
                                <td colSpan={7} className="p-4 text-center">
                                    No data found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <div className="flex items-center justify-between border-t border-gray-400 bg-gray-300 p-2">
                <div className="flex space-x-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        className="rounded p-2 hover:bg-gray-400"
                        onClick={handleAddNew}
                        disabled={isLoadingPrices || isLoadingStocks || deleteMutation.isPending}
                    >
                        <Plus className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="rounded p-2 hover:bg-gray-400"
                        onClick={() => selectedItem && handleEdit(selectedItem)}
                        disabled={!selectedItem || isLoadingPrices || isLoadingStocks || deleteMutation.isPending}
                    >
                        <Edit className="h-4 w-4" />
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        className="rounded p-2 text-red-600 hover:bg-gray-400 hover:text-red-700"
                        onClick={() => setIsDeleteOpen(true)}
                        disabled={!selectedItem || isLoadingPrices || isLoadingStocks || deleteMutation.isPending}
                    >
                        <Trash2 className="h-4 w-4" />
                    </Button>
                </div>
                <div className="flex items-center space-x-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                        disabled={page === 1 || isLoadingPrices || isLoadingStocks}
                    >
                        Previous
                    </Button>
                    <span>
                        Page {page} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))}
                        disabled={page === totalPages || isLoadingPrices || isLoadingStocks}
                    >
                        Next
                    </Button>
                </div>
            </div>
            {isDeleteOpen && selectedItem && (
                <div className="bg-opacity-40 fixed inset-0 flex items-center justify-center bg-black">
                    <div className="w-80 rounded bg-white p-6 shadow-md">
                        <p className="mb-4">Are you sure you want to delete this contract price?</p>
                        <div className="flex justify-end gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setIsDeleteOpen(false)}
                                disabled={deleteMutation.isPending}
                            >
                                Cancel
                            </Button>
                            <Button variant="destructive" onClick={handleDelete} disabled={deleteMutation.isPending}>
                                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            <ViewAccessDeniedDialog
                open={isPermissionDeniedOpen}
                onClose={() => setIsPermissionDeniedOpen(false)}
                options={{ description: "You don't have access to perform this action on contract prices." }}
            />
            <StockContractPriceForm open={isFormOpen} onClose={handleFormClose} editData={selectedItem || null} />
        </div>
    );
};

export default ContractPrices;
