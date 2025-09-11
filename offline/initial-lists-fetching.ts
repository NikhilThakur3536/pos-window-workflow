import { useCompanyStockDetailsOffline } from '@/api-queries/company/stock-details';
import { useGetDebtorsOffline } from '@/api-queries/debtor';
import { useGetSalesRepresentativesOffline } from '@/api-queries/sales-representatives';
import { useGetStoreDepartmentsOffline } from '@/api-queries/store-departments';
import { useGetWarehousesOffline } from '@/api-queries/warehouse';
import { useAuthUser } from '@/stores/auth-user.store';
import { useEffect } from 'react';

const useInitialListFetching = ({ isOnline }: { isOnline: boolean }) => {
    const isAuthenticated = useAuthUser((state) => state.isLoggedIn);

    // Initial Online API Queries
    const { refetch: refetchStockDetails, isLoading: isProductsLoading } = useCompanyStockDetailsOffline(isOnline);
    const { refetch: refetchDebtors, isLoading: isDebtorsLoading } = useGetDebtorsOffline(isOnline);
    const { refetch: refetchRepresentatives, isLoading: isRepresentativesLoading } =
        useGetSalesRepresentativesOffline(isOnline);
    const { refetch: refetchWarehouses, isLoading: isWarehouseLoading } = useGetWarehousesOffline(isOnline);
    const { refetch: refetchStoreDepartments, isLoading: isStoreDepartmentsLoading } =
        useGetStoreDepartmentsOffline(isOnline);

    // API Call on switching network ( from offline to online or vice-versa )
    useEffect(() => {
        if (isAuthenticated) {
            refetchStockDetails();
            refetchDebtors();
            refetchRepresentatives();
            refetchWarehouses();
            refetchStoreDepartments();
        }
    }, [isOnline, isAuthenticated]);

    // Loading States
    const isLoading =
        isWarehouseLoading ||
        isRepresentativesLoading ||
        isStoreDepartmentsLoading ||
        isDebtorsLoading ||
        isProductsLoading;

    return [isLoading];
};

export default useInitialListFetching;
