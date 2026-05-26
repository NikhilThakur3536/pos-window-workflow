import React from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import { AnyInvoiceType } from '@/api-queries/point-of-sale/account-sales/types';
import moment from 'moment';
import { AccountSaleInvoiceType } from '@/api-queries/point-of-sale/account-sales/account-sales';

export interface AccountSalesInvoiceProps {
    printData: AnyInvoiceType;
}

const AccountSalesInvoice = ({ printData }: AccountSalesInvoiceProps) => {
    const companyDetails = useAuthUser((state) => state?.company);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const { accountSales, cartItems, accountNumber } = printData;

    const {
        accountSales: { loyaltyDiscountAmount = 0 },
    } = printData as AccountSaleInvoiceType;

    const getTypeValue = (type: 'DATE' | 'NUMBER' = 'NUMBER') =>
        'quotationNumber' in accountSales
            ? type === 'DATE'
                ? accountSales.quotationDate
                : accountSales.quotationNumber
            : 'salesOrderNumber' in accountSales
              ? type === 'DATE'
                  ? accountSales.salesOrderDate
                  : accountSales.salesOrderNumber
              : type === 'DATE'
                ? accountSales.invoiceDate
                : accountSales.invoiceNumber;

    const getTypeLabel = () =>
        'quotationNumber' in accountSales
            ? 'Quotations'
            : 'salesOrderNumber' in accountSales
              ? 'Sale Order'
              : 'Invoice';

    return (
        <>
            <div className="print-color-adjust-exact mb-4 flex w-full items-center justify-between bg-[#ED8D68] p-2 px-8 print:!bg-[#ED8D68] print:text-white">
                <div className="flex items-center gap-2">
                    <img src="/assets/images/onetouch-logo.jpg" className="!h-8 rounded-full" />
                    <span className="font-bold text-white" style={{ letterSpacing: '0.04rem' }}>
                        OneTouch
                    </span>
                </div>
                <div className="text-sm text-white">&copy; All rights reserved</div>
            </div>

            <div className="flex-1 overflow-auto px-8 text-sm leading-relaxed print:px-8 print:py-4">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <p className="font-bold">
                            {getTypeLabel()} No: {getTypeValue()}
                        </p>

                        <p>
                            {' '}
                            {getTypeLabel()} Date: {moment(getTypeValue('DATE')).format('DD-MM-YYYY')}
                        </p>

                        <p>Order No: {accountSales.orderNumber || 'N/A'}</p>

                        <p>Account No: {accountNumber || 'N/A'}</p>
                    </div>

                    <div className="text-center">
                        <p className="font-bold">{companyDetails?.companyName || 'N/A'}</p>
                        <p>{companyDetails?.addressLineOne || 'N/A'}</p>
                        <p>{companyDetails?.telephone || 'N/A'}</p>
                        <p>{companyDetails?.emailAddress || 'N/A'}</p>
                    </div>

                    <div className="text-right">
                        <p className="font-bold">{accountSales.name || 'N/A'}</p>
                        <p>{accountSales.address || 'N/A'}</p>
                        <p>{accountSales.telephone || 'N/A'}</p>
                        <p>{accountSales.email || 'N/A'}</p>
                    </div>
                </div>

                <table className="w-full border-collapse text-xs">
                    <thead>
                        <tr className="border-b bg-gray-100">
                            <th className="p-2 text-left">Item Code</th>
                            <th className="p-2 text-left">Description</th>
                            <th className="p-2 text-left">
                                Price Excl. <br />
                                (in {currencySymbol})
                            </th>
                            <th className="p-2 text-center">Tax</th>
                            <th className="p-2 text-right">
                                Unit Price <br />
                                (in {currencySymbol})
                            </th>
                            <th className="p-2 text-right">Qty</th>
                            <th className="p-2 text-right">
                                Discount <br />
                                (in {currencySymbol})
                            </th>
                            <th className="p-2 text-right">
                                Line Total <br />
                                (in {currencySymbol})
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {cartItems.map((item, idx) => (
                            <tr key={idx} className="border-b">
                                <td className="p-2">{item.CompanyStockDetail?.itemCode || 'N/A'}</td>
                                <td className="p-2">
                                    {item.CompanyStockDetail.description || 'N/A'} {item?.isFree ? '(Free)' : ''}
                                </td>
                                <td className="p-2 text-left">
                                    {item.selectedPricing?.priceExclusive?.toFixed(2) || '0.00'}
                                </td>
                                <td className="p-2 text-center">
                                    {item?.CompanyStockDetail?.subCategory?.taxRate?.description || item?.taxName || 'N/A'}
                                    <br />
                                    {item?.CompanyStockDetail?.subCategory?.taxRate?.taxRatePercent || item?.taxPercent || '0.00'}%
                                </td>
                                <td className="p-2 text-right">{item.unitPrice?.toFixed(2) ?? '0.00'}</td>
                                <td className="p-2 text-right">
                                    {(item.isFree ? item.freeQuantity : item.quantity) || '1'}
                                </td>
                                <td className="p-2 text-right">{item.discount?.toFixed(2) ?? '0.00'}</td>
                                <td className="p-2 text-right">
                                    {item?.isFree ? '0.00' : (item.lineTotal?.toFixed(2) ?? '0.00')}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="mt-6 flex justify-end">
                    <div className="w-64 space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span className="font-semibold">Goods Total:</span>
                            <span>
                                {currencySymbol}{' '}
                                {(
                                    +accountSales.goodsTotal +
                                    (accountSales.discountAmount ?? 0) +
                                    +(accountSales.promotionDiscountAmount ?? 0) +
                                    +loyaltyDiscountAmount
                                ).toFixed(2) ?? Number(0).toFixed(2)}
                            </span>
                        </div>

                        {accountSales.discountAmount ||
                        (!accountSales.promotionDiscountAmount && !loyaltyDiscountAmount) ? (
                            <div className="flex justify-between">
                                <span className="font-semibold">Discount:</span>
                                <span>
                                    - {currencySymbol} {accountSales.discountAmount.toFixed(2) ?? Number(0).toFixed(2)}
                                </span>
                            </div>
                        ) : null}

                        {accountSales.promotionDiscountAmount ? (
                            <div className="flex justify-between">
                                <span className="font-semibold">{accountSales?.promotionName}</span>
                                <span className="whitespace-nowrap">
                                    - {currencySymbol}{' '}
                                    {accountSales.promotionDiscountAmount.toFixed(2) ?? Number(0).toFixed(2)}
                                </span>
                            </div>
                        ) : null}

                        {loyaltyDiscountAmount ? (
                            <div className="flex justify-between">
                                <span className="font-semibold">Loyalty Discount:</span>
                                <span className="w-max">
                                    - {currencySymbol} {loyaltyDiscountAmount.toFixed(2) ?? Number(0).toFixed(2)}
                                </span>
                            </div>
                        ) : null}

                        <div className="flex justify-between border-t pt-2 text-lg font-bold">
                            <span>Grand Total:</span>
                            <span>
                                {currencySymbol} {(accountSales.goodsTotal ?? 0).toFixed(2)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default AccountSalesInvoice;
