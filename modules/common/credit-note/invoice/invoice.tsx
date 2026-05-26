import React from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';
import { CreditNoteInvoiceType } from '@/api-queries/credit-note';

export interface CreditNoteInvoiceProps {
    printData: CreditNoteInvoiceType;
}

const CreditNoteInvoice = ({ printData }: CreditNoteInvoiceProps) => {
    const companyDetails = useAuthUser((state) => state?.company);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const { creditNote, cartItems, accountNumber } = printData;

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
                        <p className="font-bold">C/Note No: {creditNote.creditNoteNumber}</p>

                        <p> C/Note Date: {moment(creditNote.creditNoteDate).format('DD-MM-YYYY')}</p>

                        <p>Order No: {creditNote.orderNumber || 'N/A'}</p>

                        <p>Account No: {accountNumber || 'N/A'}</p>
                    </div>

                    <div className="text-center">
                        <p className="font-bold">{companyDetails?.companyName || 'N/A'}</p>
                        <p>{companyDetails?.addressLineOne || 'N/A'}</p>
                        <p>{companyDetails?.telephone || 'N/A'}</p>
                        <p>{companyDetails?.emailAddress || 'N/A'}</p>
                    </div>

                    <div className="text-right">
                        <p className="font-bold">{creditNote.name || 'N/A'}</p>
                        <p>{creditNote.address || 'N/A'}</p>
                        <p>{creditNote.telephone || 'N/A'}</p>
                        <p>{creditNote.email || 'N/A'}</p>
                    </div>
                </div>

                <table className="w-full border-collapse text-xs">
                    <thead>
                        <tr className="border-b bg-gray-100">
                            <th className="p-2 text-left">Item Code</th>
                            <th className="p-2 text-left">Description</th>
                            <th className="p-2 text-right">
                                Price Excl. <br />
                                (in {currencySymbol})
                            </th>
                            <th className="p-2 text-right">Tax</th>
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
                                <td className="p-2">{item.CompanyStockDetail.itemCode || 'N/A'}</td>
                                <td className="p-2">{item.CompanyStockDetail.description || 'N/A'}</td>
                                <td className="p-2 text-right">
                                    {item.CompanyStockDetail.pricingTypes?.[0]?.priceExclusive || '0.00'}
                                </td>
                                <td className="p-2 text-right">
                                    {item?.CompanyStockDetail?.subCategory?.taxRate?.description ||  item?.taxName|| 'N/A'}
                                    <br />
                                    {item?.CompanyStockDetail?.subCategory?.taxRate?.taxRatePercent || item?.taxPercent || '0.00'}%
                                </td>
                                <td className="p-2 text-right">{item.unitPrice?.toFixed(2) ?? '0.00'}</td>
                                <td className="p-2 text-right">{item.quantity ?? '1'}</td>
                                <td className="p-2 text-right">{item.discount?.toFixed(2) ?? '0.00'}</td>
                                <td className="p-2 text-right">{item.lineTotal?.toFixed(2) ?? '0.00'}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <div className="mt-6 flex justify-end">
                    <div className="w-64 space-y-1 text-sm">
                        <div className="flex justify-between">
                            <span>Goods Total:</span>
                            <span>
                                {currencySymbol}{' '}
                                {(
                                    +creditNote.goodsTotal +
                                    (creditNote.discountAmount ?? 0) +
                                    (creditNote.taxAmount ?? 0)
                                ).toFixed(2) ?? Number(0).toFixed(2)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span>Discount:</span>
                            <span>
                                {currencySymbol} {creditNote.discountAmount.toFixed(2) ?? Number(0).toFixed(2)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t pt-2 text-lg font-bold">
                            <span>Grand Total:</span>
                            <span>
                                {currencySymbol} {(creditNote.goodsTotal ?? 0).toFixed(2)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default CreditNoteInvoice;
