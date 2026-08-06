import { apiUrls, axiosInstance } from "..";
import { useMutation } from '@tanstack/react-query';

export enum DocumentType {
    CASH_SALE = 'CASH_SALE',
    DEBTOR_INVOICE = 'DEBTOR_INVOICE',
    CREDITOR_GRV = 'CREDITOR_GRV',
    DEBTOR_GRV = 'DEBTOR_GRV',
    GOODS_RECEIVING_CLAIM = 'GOODS_RECEIVING_CLAIM',
    CREDIT_NOTE = 'CREDIT_NOTE',
    DEBIT_NOTE = 'DEBIT_NOTE',
    QUOTATION = 'QUOTATION',
    SALE_ORDER = 'SALE_ORDER',
}

export interface documentPrintPayload {
    documentType: DocumentType;
    invoiceId: string;
    printType: 'ORIGINAL' | 'DUPLICATE';
}

export const documentPrintFn = async (data: documentPrintPayload) => {
    return (
        await axiosInstance({
            url: apiUrls.DocumentPrint.url,
            method: apiUrls.DocumentPrint.method,
            data,
            responseType: 'blob',
        })
    ).data;
};

export const useDocumentPrint = () => {
    return useMutation({
        mutationFn: documentPrintFn,
    });
};
