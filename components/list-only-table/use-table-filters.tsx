import { useState } from 'react';

interface Pagination {
    pageIndex: number;
    pageSize: number;
}

const useTableFilters = <T extends Record<string, any>>(initialFilters: T, defaultPageSize: number = 10) => {
    const [filters, setFilters] = useState<T>(initialFilters);
    const [appliedFilters, setAppliedFilters] = useState<T>(initialFilters);
    const [showClearButton, setShowClearButton] = useState(false);
    const [pagination, setPagination] = useState<Pagination>({
        pageIndex: 0,
        pageSize: defaultPageSize,
    });

    function handleFilters(updatedFilters: T) {
        setShowClearButton(true);
        setAppliedFilters(updatedFilters);
        setPagination((prev) => ({
            pageIndex: 0,
            pageSize: prev.pageSize,
        }));
    }

    function clearFilters() {
        setShowClearButton(false);
        setFilters(initialFilters);
        setAppliedFilters(initialFilters);
        setPagination((prev) => ({
            pageIndex: 0,
            pageSize: prev.pageSize,
        }));
    }

    return {
        filters,
        setFilters,
        appliedFilters,
        handleFilters,
        clearFilters,
        showClearButton,
        pagination,
        setPagination,
    };
};

export default useTableFilters;
