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
