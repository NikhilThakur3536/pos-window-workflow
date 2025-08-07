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
