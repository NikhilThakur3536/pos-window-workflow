import { useState, useMemo, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ListOnlyTable } from '@/components/list-only-table';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import {
    CouponsDataType,
    VouchersDataType,
    COUPONS_DATA,
    VOUCHERS_DATA,
    CouponVoucherBase,
} from '../../../../../dummy-data/product-details-dummy-data';
import FilterActionButtons from '@/components/custom-components/filter-action-buttons';

interface CouponVoucherSelectionProps {
    isOpen: boolean;
    onClose: () => void;
    onSelectCoupon: (coupon: CouponsDataType | VouchersDataType) => void;
    cartTotal: number;
}

export function CouponVoucherSelection({ isOpen, onClose, onSelectCoupon, cartTotal }: CouponVoucherSelectionProps) {
    const [selectedItemInModal, setSelectedItemInModal] = useState<CouponsDataType | VouchersDataType | null>(null);
    const [selectionType, setSelectionType] = useState<'coupon' | 'voucher'>('coupon');
    const [searchQuery, setSearchQuery] = useState('');
    const [appliedSearchQuery, setAppliedSearchQuery] = useState('');

    const currentData = useMemo(() => {
        return selectionType === 'coupon' ? COUPONS_DATA : VOUCHERS_DATA;
    }, [selectionType]);

    const itemColumns = useMemo(
        () => [
            { key: 'code', label: 'Code', className: 'w-[100px]' },
            { key: 'description', label: 'Description', className: 'flex-1' },
            {
                key: 'discountValue',
                label: 'Value',
                className: 'w-[120px] text-right',
                render: (row: CouponVoucherBase) => {
                    if (row.discountType === 'percentage') {
                        return `${row.discountValue}%`;
                    }
                    return `$${row.discountValue.toFixed(2)}`;
                },
            },
            {
                key: 'minCartAmount',
                label: 'Min Cart',
                className: 'w-[100px] text-right hidden md:table-cell',
                render: (row: CouponVoucherBase) => (row.minCartAmount ? `$${row.minCartAmount.toFixed(2)}` : 'N/A'),
            },
            {
                key: 'maxDiscount',
                label: 'Max Disc.',
                className: 'w-[100px] text-right hidden md:table-cell',
                render: (row: CouponVoucherBase) => (row.maxDiscount ? `$${row.maxDiscount.toFixed(2)}` : 'N/A'),
            },
        ],
        [],
    );

    const filteredItems = useMemo(() => {
        const query = appliedSearchQuery.toLowerCase().trim();
        if (!query) return currentData;
        return currentData.filter(
            (item) => item.code.toLowerCase().includes(query) || item.description.toLowerCase().includes(query),
        );
    }, [appliedSearchQuery, currentData]);

    const handleSearch = () => {
        setAppliedSearchQuery(searchQuery);
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') handleSearch();
    };

    const handleClearSearch = () => {
        setSearchQuery('');
        setAppliedSearchQuery('');
    };

    useEffect(() => {
        if (isOpen) {
            handleClearSearch();
            setSelectedItemInModal(null);
        }
    }, [isOpen]);

    const handleSelectAndClose = useCallback(() => {
        if (selectedItemInModal) {
            onSelectCoupon(selectedItemInModal);
            onClose();
        }
    }, [selectedItemInModal, onSelectCoupon, onClose]);

    const searchPlaceholder = useMemo(() => {
        return selectionType === 'coupon'
            ? 'Search coupons by code or description'
            : 'Search vouchers by code or description';
    }, [selectionType]);

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col gap-2 overflow-hidden p-0">
                <DialogHeader className="mb-4 p-4 pb-0">
                    <DialogTitle>Select {selectionType === 'coupon' ? 'Coupon' : 'Voucher'}</DialogTitle>
                    <div className="mt-2 flex items-center justify-between gap-2">
                        <RadioGroup
                            value={selectionType}
                            onValueChange={(value: 'coupon' | 'voucher') => {
                                setSelectionType(value);
                                handleClearSearch();
                            }}
                            className="flex gap-4"
                        >
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="coupon" id="coupon" />
                                <Label htmlFor="coupon">Coupons</Label>
                            </div>
                            <div className="flex items-center space-x-2">
                                <RadioGroupItem value="voucher" id="voucher" />
                                <Label htmlFor="voucher">Gift Vouchers</Label>
                            </div>
                        </RadioGroup>
                        <div className="flex items-center gap-2">
                            <Input
                                placeholder={searchPlaceholder}
                                value={searchQuery || ''}
                                onChange={(e) => setSearchQuery(String(e.target.value))}
                                onKeyDown={handleKeyDown}
                                className="w-[30vw] p-1"
                            />
                            <FilterActionButtons
                                onApplyFilters={handleSearch}
                                onClearClick={handleClearSearch}
                                showClearButton={!!searchQuery}
                            />
                        </div>
                    </div>
                </DialogHeader>
                <div className="flex-1 overflow-hidden px-4">
                    <div className="h-full overflow-y-auto">
                        <ListOnlyTable
                            columns={itemColumns}
                            data={filteredItems}
                            onRowClick={setSelectedItemInModal}
                            selectedRowKey={selectedItemInModal?.code}
                            rowKeyExtractor={(row) => row.code}
                        />
                    </div>
                </div>
                <DialogFooter className="flex justify-between p-4 pt-0">
                    <Button variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button onClick={handleSelectAndClose} disabled={!selectedItemInModal}>
                        Select {selectionType === 'coupon' ? 'Coupon' : 'Voucher'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
