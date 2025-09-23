import z from 'zod';
import { accountSaleCreateSchema, AccountSaleCreateSchema } from './account-sales';
import { quotationCreateSchema, QuotationCreateSchema } from './quotations';
import { saleOrderCreateSchema, SaleOrderCreateSchema } from './sale-order';

export type AccountSalesType = 'INVOICE' | 'SALE_ORDER' | 'QUOTATION';

export const accountSaleSchemaMap = {
    INVOICE: accountSaleCreateSchema,
    SALE_ORDER: saleOrderCreateSchema,
    QUOTATION: quotationCreateSchema,
} as const;

export type AccountSaleSchemaByType<T extends keyof typeof accountSaleSchemaMap> = z.infer<
    (typeof accountSaleSchemaMap)[T]
>;

export type AnyAccountSale = AccountSaleCreateSchema | SaleOrderCreateSchema | QuotationCreateSchema;

export const accountSaleFieldMap = {
    INVOICE: {
        NUMBER: 'invoiceNumber',
        DATE: 'invoiceDate',
        MEMO: 'invoiceMemo',
        INCLUSIVE: 'invoiceInclusive',
    },
    SALE_ORDER: {
        NUMBER: 'saleOrderNumber',
        DATE: 'saleOrderDate',
        MEMO: 'saleOrderMemo',
        INCLUSIVE: 'saleOrderInclusive',
    },
    QUOTATION: {
        NUMBER: 'quotationNumber',
        DATE: 'quotationDate',
        MEMO: 'quotationMemo',
        INCLUSIVE: 'quotationInclusive',
    },
} as const;
