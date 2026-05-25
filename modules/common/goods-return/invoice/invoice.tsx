import React from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';
import { GoodsReturnInvoiceType } from '@/api-queries/goods-return';

export interface DebitNoteInvoiceProps {
    printData: GoodsReturnInvoiceType;
}

const DebitNoteInvoice = ({ printData }: DebitNoteInvoiceProps) => {
    const companyDetails = useAuthUser((state) => state?.company);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    const { goodsReturn, cartItems, accountNumber } = printData;

    return (
        <>
            <div className="print-color-adjust-exact mb-4 flex w-full items-center justify-between bg-[#ED8D68] p-2 px-8 print:!bg-[#ED8D68] print:text-white">
                <div className="flex items-center gap-2">
                    <img src="/assets/images/logo.jpg" className="!h-8 rounded-full" />
                    <span className="font-bold text-white" style={{ letterSpacing: '0.04rem' }}>
                        Infooware
                    </span>
                </div>
                <div className="text-sm text-white">&copy; All rights reserved</div>
            </div>

            <div className="flex-1 overflow-auto px-8 text-sm leading-relaxed print:px-8 print:py-4">
                <div className="mb-6 flex items-center justify-between">
                    <div>
                        <p className="font-bold">D/Note No: {goodsReturn.debitNoteNumber}</p>

                        <p> D/Note Date: {moment(goodsReturn.debitNoteDate).format('DD-MM-YYYY')}</p>

                        <p>Order No: {goodsReturn.orderNumber || 'N/A'}</p>

                        <p>Account No: {accountNumber || 'N/A'}</p>
                    </div>

                    <div className="text-center">
                        <p className="font-bold">{companyDetails?.companyName || 'N/A'}</p>
                        <p>{companyDetails?.addressLineOne || 'N/A'}</p>
                        <p>{companyDetails?.telephone || 'N/A'}</p>
                        <p>{companyDetails?.emailAddress || 'N/A'}</p>
                    </div>

                    <div className="text-right">
                        <p className="font-bold">{goodsReturn.name || 'N/A'}</p>
                        <p>{goodsReturn.address || 'N/A'}</p>
                        <p>{goodsReturn.telephone || 'N/A'}</p>
                        <p>{goodsReturn.email || 'N/A'}</p>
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
                                <td className="p-2">{item.CompanyStockDetail.itemCode || 'N/A'}</td>
                                <td className="p-2">{item.CompanyStockDetail.description || 'N/A'}</td>
                                <td className="p-2">
                                    {item.CompanyStockDetail.pricingTypes?.[0]?.priceExclusive?.toFixed(2) || '0.00'}
                                </td>
                                <td className="p-2 text-center">
                                    <div className="flex justify-between gap-1">
                                        <div className="font-bold">{item?.taxName || 'N/A'} :</div>{' '}
                                        <div>{item?.taxPercent || '0.00'}%</div>
                                    </div>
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
                                    +goodsReturn.goodsTotal +
                                    (goodsReturn.discountAmount ?? 0) +
                                    (goodsReturn.taxAmount ?? 0)
                                ).toFixed(2) ?? Number(0).toFixed(2)}
                            </span>
                        </div>
                        <div className="flex justify-between">
                            <span>Discount:</span>
                            <span>
                                {currencySymbol} {goodsReturn.discountAmount.toFixed(2) ?? Number(0).toFixed(2)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t pt-2 text-lg font-bold">
                            <span>Grand Total:</span>
                            <span>
                                {currencySymbol} {(goodsReturn.goodsTotal ?? 0).toFixed(2)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};

export default DebitNoteInvoice;
