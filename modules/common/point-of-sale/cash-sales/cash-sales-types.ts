import { StockDetails } from '@/api-queries/company/stock-details';
import { CompanyCreditor } from '@/types';
import { CartItem as CashSalesCartItem } from '.';

export interface CartItem extends StockDetails {
    companyStockDetailId: string;
    companyStockPricingTypeId?: string;
    quantity: number;
    selectedSerialNumber?: string;
    unitPrice: number;
    lineDiscount: number;
    lineTotal: number;
    comment?: string;
    lineComment?: string;
}

export interface SerialNumber {
    serial: string;
    description: string;
}

export interface CustomerDetailsFormData {
    orderNumber: string;
    name: string;
    address1: string;
    address2: string;
    address3: string;
    telNumber: string;
    vatNumber: string;
    email: string;
}

export interface RepresentativeDataType {
    id: string;
    repCode: string;
    name: String;
}

export interface CustomerData {
    name: string;
    phone: string;
}

export type SuspendedSales = CustomerData & {
    id: string;
    cartItems: CashSalesCartItem[];
    selectedDebtor?: CompanyCreditor;
    selectedRep?: RepresentativeDataType;
};

// Account Sales

export interface StoreDepartmentType {
    value: string;
    label: string;
}

export interface WorkspaceType {
    code: string;
    name: string;
}
