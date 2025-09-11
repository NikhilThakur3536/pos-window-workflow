import { useCompanyStockDetailsOffline } from '@/api-queries/company/stock-details';
import { useGetDebtorsOffline } from '@/api-queries/debtor';
import { useGetTendersOffline } from '@/api-queries/point-of-sale/tenders';
import { useGetSalesRepresentativesOffline } from '@/api-queries/sales-representatives';
import { useGetStoreDepartmentsOffline } from '@/api-queries/store-departments';
import { useGetWarehousesOffline } from '@/api-queries/warehouse';
import { useAuthUser } from '@/stores/auth-user.store';
import { useEffect } from 'react';

const useInitialListFetching = ({ isOnline }: { isOnline: boolean }) => {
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

    // 5) Tenders
    const { refetch: refetchTenders, isLoading: isTendersLoading } = useGetTendersOffline(isOnline);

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

    // Loading States
    const isLoading =
        isWarehouseLoading ||
        isRepresentativesLoading ||
        isStoreDepartmentsLoading ||
        isDebtorsLoading ||
        isProductsLoading ||
        isTendersLoading;

    return [isLoading];
};

export default useInitialListFetching;
