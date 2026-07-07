// import React from 'react';
// import { useAuthUser } from '@/stores/auth-user.store';
// import { GoodsReceivingDetails } from '@/api-queries/goods-receiving';
// import moment from 'moment';

// export interface GRVInvoiceProps {
//     printData: GoodsReceivingDetails;
// }

// const GRVInvoice = ({ printData }: GRVInvoiceProps) => {
//     const isCompanyDebtor = useAuthUser((state) => state.user?.userType) === 'COMPANY-DEBTOR-USER';
//     const companyDetails = useAuthUser((state) => state?.company);
//     const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
//     const cartItems =
//         printData[isCompanyDebtor ? 'DebtorGoodsReceivingOrderItems' : 'CreditorGoodsReceivingOrderItems'];

//     return (
//         <>
//             <div className="print-color-adjust-exact mb-4 flex w-full items-center justify-between bg-[#ED8D68] p-2 px-8 print:!bg-[#ED8D68] print:text-white">
//                 <div className="flex items-center gap-2">
//                     <img src="/assets/images/logo.jpg" className="!h-8 rounded-full" />
//                     <span className="font-bold text-white" style={{ letterSpacing: '0.04rem' }}>
//                         Infooware
//                     </span>
//                 </div>
//                 <div className="text-sm text-white">&copy; All rights reserved</div>
//             </div>

//             <div className="flex-1 overflow-auto px-8 text-sm leading-relaxed print:px-8 print:py-4">
//                 <div className="mb-6 flex items-center justify-between">
//                     <div>
//                         <p className="font-bold">GRV No: {printData.supplierInvoiceNumber || 'N/A'}</p>
//                         <p>Order No: {printData.orderNumber || 'N/A'}</p>
//                         <p>Date: {printData.grvDate ? moment(printData.grvDate).format('DD-MM-YYYY') : 'N/A'}</p>
//                         <p>Account No: {printData.name || 'N/A'}</p>
//                     </div>

//                     <div className="text-center">
//                         <p className="font-bold">{companyDetails?.companyName || 'N/A'}</p>
//                         <p>{companyDetails?.addressLineOne || 'N/A'}</p>
//                         <p>{companyDetails?.telephone || 'N/A'}</p>
//                         <p>{companyDetails?.emailAddress || 'N/A'}</p>
//                     </div>

//                     <div className="text-right">
//                         <p className="font-bold">{printData.name || 'N/A'}</p>
//                         <p>{printData.address || 'N/A'}</p>
//                         <p>{printData.telephone || 'N/A'}</p>
//                         <p>{printData.email || 'N/A'}</p>
//                     </div>
//                 </div>

//                 <table className="w-full border-collapse text-xs">
//                     <thead>
//                         <tr className="border-b bg-gray-100">
//                             <th className="p-2 text-left">Item Code</th>
//                             <th className="p-2 text-left">Description</th>
//                             <th className="p-2 text-left">
//                                 Price Excl. <br />
//                                 (in {currencySymbol})
//                             </th>
//                             <th className="p-2 text-center">Tax</th>
//                             <th className="p-2 text-right">
//                                 Price Incl. <br />
//                                 (in {currencySymbol})
//                             </th>
//                             <th className="p-2 text-right">
//                                 Unit Price <br />
//                                 (in {currencySymbol})
//                             </th>
//                             <th className="p-2 text-right">Qty</th>
//                             <th className="p-2 text-right">Free Stock</th>
//                             <th className="p-2 text-right">
//                                 Discount <br />
//                                 (in {currencySymbol})
//                             </th>
//                             <th className="p-2 text-right">
//                                 Line Total <br />
//                                 (in {currencySymbol})
//                             </th>
//                         </tr>
//                     </thead>
//                     <tbody>
//                         {cartItems.map((item, idx) => {
//                             const totalItems = item.quantity + item.freeStock;

//                             const taxRatePercent = item?.CompanyStockDetail?.subCategory?.taxRate?.taxRatePercent;
//                             const priceInclusive = item.isPriceLocked
//                                 ? item.unitPrice
//                                 : (item.unitPrice * totalItems) / item.quantity;

//                             const priceExclusive = (priceInclusive * 100) / ((taxRatePercent || 0) + 100);

//                             return (
//                                 <tr key={idx} className="border-b">
//                                     <td className="p-2">{item.CompanyStockDetail.itemCode || 'N/A'}</td>
//                                     <td className="p-2">{item.CompanyStockDetail.description || 'N/A'}</td>
//                                     <td className="p-2">{priceExclusive?.toFixed(2) || '0.00'}</td>
//                                     <td className="p-2 text-center">
//                                         <div className="flex justify-between gap-1">
//                                             <div className="font-bold">{item?.taxName || 'N/A'} :</div>{' '}
//                                             <div>{item?.taxPercent || '0.00'}%</div>
//                                         </div>
//                                     </td>
//                                     <td className="p-2 text-right">{priceInclusive?.toFixed(2) || '0.00'}</td>
//                                     <td className="p-2 text-right">{item.unitPrice?.toFixed(2) ?? '0.00'}</td>
//                                     <td className="p-2 text-right">{item.quantity ?? '1'}</td>
//                                     <td className="p-2 text-right">{item.freeStock ?? '0'}</td>
//                                     <td className="p-2 text-right">{item.discount?.toFixed(2) ?? '0.00'}</td>
//                                     <td className="p-2 text-right">{item.lineTotal?.toFixed(2) ?? '0.00'}</td>
//                                 </tr>
//                             );
//                         })}
//                     </tbody>
//                 </table>

//                 <div className="mt-6 flex justify-end">
//                     <div className="w-64 space-y-1 text-sm">
//                         <div className="flex justify-between">
//                             <span>Goods Total:</span>
//                             <span>
//                                 {currencySymbol}{' '}
//                                 {(
//                                     +printData.goodsTotal +
//                                     (printData.discountAmount ?? 0) +
//                                     (printData.taxAmount ?? 0)
//                                 ).toFixed(2) ?? Number(0).toFixed(2)}
//                             </span>
//                         </div>
//                         <div className="flex justify-between">
//                             <span>Discount:</span>
//                             <span>
//                                 {currencySymbol} {printData.discountAmount.toFixed(2) ?? Number(0).toFixed(2)}
//                             </span>
//                         </div>
//                         <div className="flex justify-between border-t pt-2 text-lg font-bold">
//                             <span>Grand Total:</span>
//                             <span>
//                                 {currencySymbol} {(printData.goodsTotal ?? 0).toFixed(2)}
//                             </span>
//                         </div>
//                     </div>
//                 </div>
//             </div>
//         </>
//     );
// };

// export default GRVInvoice;

import React from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import { GoodsReceivingDetails } from '@/api-queries/goods-receiving';
import moment from 'moment';

export interface GRVInvoiceProps {
    printData: GoodsReceivingDetails;
}

const GRVInvoice = ({ printData }: GRVInvoiceProps) => {
    const isCompanyDebtor = useAuthUser((state) => state.user?.userType) === 'COMPANY-DEBTOR-USER';
    const companyDetails = useAuthUser((state) => state?.company);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';
    console.log("company details",companyDetails)
    const cartItems = printData[isCompanyDebtor ? 'DebtorGoodsReceivingOrderItems' : 'CreditorGoodsReceivingOrderItems'] || [];

    // Calculate totals
    const subtotal = cartItems.reduce((sum, item) => sum + (item.lineTotal || 0), 0);
    const totalQty = cartItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
    const totalItems = cartItems.length;

    return (
        <div className="max-w-[950px] mx-auto border border-black bg-white text-[11px] font-sans print:shadow-none">
            {/* Header */}
            <div className="text-center font-bold text-[14px] py-1.5 border-b border-black bg-white">
                GOODS RECEIVED VOUCHER
            </div>

            {/* Company & Contact Info */}
            <table className="w-full border-collapse">
                <tbody>
                    <tr>
                        <td className="w-1/2 border border-black p-2 align-top">
                            <div className="font-bold">
                                {companyDetails?.companyName || 'VELASKAR COSMETICS PTY LTD T/A NEWLOOK COSMETICS'}
                            </div>
                            <div>{companyDetails?.addressLineOne || 'NO7. BENBOW AVENUE'}</div>
                            <div>{companyDetails?.addressLineTwo || 'EPPING 1'}</div>
                            <div>{companyDetails?.city || 'EPPING'}</div>
                            <div>{companyDetails?.country || 'CAPE TOWN'}</div>
                        </td>
                        <td className="w-1/2 border border-black p-2 align-top">
                            <table className="w-full border-collapse text-[11px]">
                                <tbody>
                                    <tr>
                                        <td className="font-bold w-[45%]">Telephone</td>
                                        <td>{companyDetails?.telephone || '0215343576'}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-bold">Fax</td>
                                        <td>{companyDetails?.faxNumber || '0215344861'}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-bold">E Mail</td>
                                        <td>{companyDetails?.emailAddress || 'newlook@telkomsa.net'}</td>
                                    </tr>
                                    <tr>
                                        <td className="font-bold">Vat Registration No</td>
                                        <td>{companyDetails?.vatNumber || '4410209177'}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </td>
                    </tr>
                </tbody>
            </table>

            {/* Supplier & GRV Info */}
            <table className="w-full border-collapse mt-1">
                <tbody>
                    <tr>
                        <td className="w-1/2 border border-black p-2 align-top font-bold">Supplier</td>
                        <td className="w-1/2 border border-black p-2 align-top">
                            <div className="font-bold">Account No</div>
                            <div className="mt-1 font-bold">
                                Rec. Date <span className="font-normal">
                                    {printData.grvDate ? moment(printData.grvDate).format('DD/MM/YYYY') : '25/06/2026'}
                                </span>
                            </div>
                        </td>
                    </tr>
                </tbody>
            </table>

            {/* GRV Metadata */}
            <table className="w-full border-collapse mt-1">
                <thead>
                    <tr className="bg-[#ddd] font-bold">
                        <th className="border border-black p-1">Order Number</th>
                        <th className="border border-black p-1">Representative</th>
                        <th className="border border-black p-1">GRV Number</th>
                        <th className="border border-black p-1" colSpan={2}>Page</th>
                    </tr>
                </thead>
                <tbody>
                    <tr>
                        <td className="border border-black p-1">{printData.orderNumber || '1'}</td>
                        <td className="border border-black p-1"></td>
                        <td className="border border-black p-1">{printData.supplierInvoiceNumber || 'INV864146'}</td>
                        <td className="border border-black p-1 text-center" colSpan={2}>1 of 1</td>
                    </tr>
                </tbody>
            </table>

            {/* Deliver To */}
            <div className="p-1 font-bold border-b border-black">
                Deliver To: {printData.deliveryLocation || 'FISH HOEK'}
            </div>

            {/* Items Table */}
            <table className="w-full border-collapse text-[11px]">
                <thead>
                    <tr className="bg-[#eee] font-bold">
                        <th className="border border-black p-1 text-left">Item Code</th>
                        <th className="border border-black p-1 text-left">Description</th>
                        <th className="border border-black p-1 text-right">Quantity</th>
                        <th className="border border-black p-1 text-right">Unit Price</th>
                        <th className="border border-black p-1 text-right">Disc %</th>
                        <th className="border border-black p-1 text-right">Vat %</th>
                        <th className="border border-black p-1 text-right">Line Total</th>
                    </tr>
                </thead>
                <tbody>
                    {cartItems.map((item, idx) => {
                        const taxRate = item?.CompanyStockDetail?.subCategory?.taxRate?.taxRatePercent || 15;
                        const lineTotal = item.lineTotal || 0;
                        const unitPrice = item.unitPrice || 0;

                        return (
                            <tr key={idx} className="border-b border-black">
                                <td className="border border-black p-1">{item.CompanyStockDetail?.itemCode || 'N/A'}</td>
                                <td className="border border-black p-1">{item.CompanyStockDetail?.description || 'N/A'}</td>
                                <td className="border border-black p-1 text-right">{item.quantity?.toFixed(2) || '0.00'}</td>
                                <td className="border border-black p-1 text-right">{unitPrice.toFixed(2)}</td>
                                <td className="border border-black p-1 text-right">0.00%</td>
                                <td className="border border-black p-1 text-right">{taxRate}.00%</td>
                                <td className="border border-black p-1 text-right">{lineTotal.toFixed(2)}</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>

            {/* Totals */}
            <table className="w-full border-collapse mt-2 text-[11px]">
                <tbody>
                    <tr>
                        <td className="border border-black p-1 w-1/2">Number of Items</td>
                        <td className="border border-black p-1 text-right w-1/2">{totalItems}</td>
                    </tr>
                    <tr>
                        <td className="border border-black p-1">Subtotal (Exclusive)</td>
                        <td className="border border-black p-1 text-right">
                            {subtotal.toFixed(2)}
                        </td>
                    </tr>
                    <tr>
                        <td className="border border-black p-1">Discount</td>
                        <td className="border border-black p-1 text-right">
                            {(printData.discountAmount || 0).toFixed(2)}
                        </td>
                    </tr>
                    <tr>
                        <td className="border border-black p-1">Vat</td>
                        <td className="border border-black p-1 text-right">
                            {(printData.taxAmount || 0).toFixed(2)}
                        </td>
                    </tr>
                    <tr className="font-bold">
                        <td className="border border-black p-1">Total</td>
                        <td className="border border-black p-1 text-right">
                            {(printData.goodsTotal || subtotal).toFixed(2)}
                        </td>
                    </tr>
                </tbody>
            </table>

            {/* Footer */}
            <div className="mt-2 text-[10px] p-1">
                Created: {moment().format('DD/MM/YYYY HH:mm:ss')}
            </div>

            {/* Optional Claim Note if needed */}
            {printData.totalClaim !== undefined && (
                <div className="text-center font-bold border-t border-dashed border-black py-2 mt-4">
                    TOTAL CLAIM: {(printData.totalClaim || 0).toFixed(2)} incl.
                </div>
            )}
        </div>
    );
};

export default GRVInvoice;