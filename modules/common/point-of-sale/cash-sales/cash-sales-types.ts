import { DebtorMaintenanceData } from '../../debtors/maintenance';

export interface Product {
    code: string;
    description: string;
    barcode: string;
    supplierCode: string;
    onhand: number;
    retailPrice: number;
    hasSerialNumber: boolean;
    itemOnHold?: boolean;
}

export interface CartItem extends Product {
    quantity: number;
    selectedSerialNumber?: string;
    lineDiscount: number;
    lineTotal: number;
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
    cartItems: CartItem[];
    selectedDebtor?: DebtorMaintenanceData;
    selectedRep?: RepresentativeDataType;
};

// Account Sales

export interface PriceLevelDataType {
    id: string;
    code: string;
    name: String;
}

export interface StoreDepartmentType {
    value: string;
    label: string;
}

export interface WorkspaceType {
    code: string;
    name: string;
}

export interface WarehouseType {
    code: string;
    name: string;
}
