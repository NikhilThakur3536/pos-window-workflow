import { useEffect } from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import { useCompanyStockDetailsOffline } from '@/api-queries/company/stock-details';
import { useGetDebtorsOffline } from '@/api-queries/debtor';
import { useGetSalesRepresentativesOffline } from '@/api-queries/sales-representatives';
import { useGetWarehousesOffline } from '@/api-queries/warehouse';
import { useGetStoreDepartmentsOffline } from '@/api-queries/store-departments';
import { useGetTendersOffline } from '@/api-queries/point-of-sale/tenders';
import { useGetAccountSalesOffline } from '@/api-queries/point-of-sale/account-sales/account-sales';
import { useGetCashSalesOffline } from '@/api-queries/point-of-sale/cash-sales';

const useInitialListFetching = ({ isOnline, isSyncing }: { isOnline: boolean; isSyncing: boolean }) => {
    const isAuthenticated = useAuthUser((state) => state.isLoggedIn);

    // Initial Online API Queries

    // 1) Stock Details
    const { refetch: refetchStockDetails, isLoading: isProductsLoading } = useCompanyStockDetailsOffline(isOnline);

    // 2) Debtors
    const { refetch: refetchDebtors, isLoading: isDebtorsLoading } = useGetDebtorsOffline(isOnline);

    // 3) Sales Representatives
    const { refetch: refetchRepresentatives, isLoading: isRepresentativesLoading } =
        useGetSalesRepresentativesOffline(isOnline);

    // 4) Warehouses
    const { refetch: refetchWarehouses, isLoading: isWarehouseLoading } = useGetWarehousesOffline(isOnline);

    // 5) Store Departments
    const { refetch: refetchStoreDepartments, isLoading: isStoreDepartmentsLoading } =
        useGetStoreDepartmentsOffline(isOnline);

    // 6) Tenders
    const { refetch: refetchTenders, isLoading: isTendersLoading } = useGetTendersOffline(isOnline);

    // 7) Account Sales List
    const { refetch: refetchAccountSales, isLoading: isAccountSalesLoading } = useGetAccountSalesOffline(isOnline);

    // 8) Cash Sales List
    const { refetch: refetchCashSales, isLoading: isCashSalesLoading } = useGetCashSalesOffline(isOnline);

    // API Call on switching network ( from offline to online or vice-versa )
    useEffect(() => {
        if (isAuthenticated) {
            refetchStockDetails();
            refetchDebtors();
            refetchRepresentatives();
            refetchWarehouses();
            refetchStoreDepartments();
            refetchTenders();
        }
    }, [isOnline, isAuthenticated]);

    useEffect(() => {
        if (isAuthenticated && !isSyncing) {
            refetchAccountSales();
            refetchCashSales();
        }
    }, [isSyncing]);

    // Loading States
    const isLoading =
        isWarehouseLoading ||
        isRepresentativesLoading ||
        isStoreDepartmentsLoading ||
        isDebtorsLoading ||
        isProductsLoading ||
        isTendersLoading ||
        isAccountSalesLoading ||
        isCashSalesLoading;

    return [isLoading];
};

export default useInitialListFetching;
