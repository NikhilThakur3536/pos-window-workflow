// import React, { Fragment } from 'react';
// import { CashSaleInvoiceType } from '@/api-queries/point-of-sale/cash-sales';
// import { useAuthUser } from '@/stores/auth-user.store';
// import { VoidSaleInvoiceType } from '@/api-queries/point-of-sale/void-cash-sales';
// import { SuspendedSaleInvoiceType } from '@/api-queries/point-of-sale/suspended-sales';
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// export interface CashSaleInvoiceTypeProp {
//     type?: 'CASH';
//     printData: CashSaleInvoiceType;
// }

// export interface VoidSaleInvoiceTypeProp {
//     type?: 'VOID';
//     printData: VoidSaleInvoiceType;
// }

// export interface SuspendedSaleInvoiceTypeProp {
//     type?: 'SUSPENDED';
//     printData: SuspendedSaleInvoiceType;
// }

// export type InvoiceProps = CashSaleInvoiceTypeProp | VoidSaleInvoiceTypeProp | SuspendedSaleInvoiceTypeProp;

// const CashSaleInvoice = ({ printData, type = 'CASH' }: InvoiceProps) => {
//     const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

//     let customerData:
//         | CashSaleInvoiceType['cashSales']['customer']
//         | VoidSaleInvoiceType['voidSales']['customer']
//         | undefined;

//     if (type === 'CASH') {
//         customerData = (printData as CashSaleInvoiceType).cashSales.customer;
//     } else if (type === 'VOID') {
//         customerData = (printData as VoidSaleInvoiceType).voidSales.customer;
//     } else {
//         customerData = undefined;
//     }

//     const { cartItems, debtor, invoiceDate } = printData;
//     // console.log("cart items",cartItems)

//     let loyaltyDiscountAmount = 0;
//     if ((printData as CashSaleInvoiceType).cashSales) {
//         ({
//             cashSales: { loyaltyDiscountAmount = 0 },
//         } = printData as CashSaleInvoiceType);
//     }

//     const formatCurrency = (amount: number) => {
//         return `${currencySymbol} ${amount ? amount.toFixed(2) : Number(0).toFixed(2)}`;
//     };

//     const formatLine = (text: string, maxLength: number = 32) => {
//         return text.length > maxLength ? text.substring(0, maxLength - 3) + '...' : text;
//     };

//     const createDashedLine = (length: number = 32) => {
//         return '-'.repeat(length);
//     };

//     const getHeaderTitle = () => {
//         switch (type) {
//             case 'VOID':
//                 return 'VOIDED SALE';
//             case 'SUSPENDED':
//                 return 'SUSPENDED SALE';
//             default:
//                 return 'CASH SLIP';
//         }
//     };

//     const cartTotal = cartItems.reduce(
//         (acc, item) => acc + ((item.lineTotal ?? item.quantity * item.unitPrice) - (item?.discount || 0)),
//         0,
//     );

//     return (
//         <div
//             className="mx-auto flex w-[304px] items-center justify-center border-1 border-gray-200 bg-white p-4"
//             style={{
//                 fontFamily: 'Courier New, monospace',
//                 fontSize: '12px',
//                 lineHeight: '1.2',
//             }}
//         >
//             <div className="w-full">
//                 <div className="text-center">
//                     <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
//                         ***** {getHeaderTitle()} *****
//                     </div>
//                     <div style={{ fontSize: '10px' }}>{new Date(invoiceDate).toLocaleString()}</div>

//                     <div style={{ marginTop: '4px' }} className="text-center">
//                         {createDashedLine()}
//                     </div>
//                 </div>

//                 {type === 'VOID' &&
//                     (() => {
//                         const salesData = printData as VoidSaleInvoiceType;
//                         return (
//                             <>
//                                 <div style={{ fontSize: '12px' }}>
//                                     <span className="font-bold">Reason:</span> {salesData?.voidSales?.reason || 'N/A'}
//                                 </div>
//                                 <div style={{ marginTop: '4px' }} className="text-center">
//                                     {createDashedLine()}
//                                 </div>
//                             </>
//                         );
//                     })()}

//                 {debtor ? (
//                     <div style={{ marginBottom: '8px' }}>
//                         <div>Customer: {debtor.name}</div>
//                         {debtor.cellphoneNumber && <div>Phone: {debtor.cellphoneNumber}</div>}
//                         <div className="text-center">{createDashedLine()}</div>
//                     </div>
//                 ) : type === 'SUSPENDED' ? (
//                     (() => {
//                         const { suspendedSales } = printData as SuspendedSaleInvoiceType;
//                         const { customerName, customerPhoneNumber } = suspendedSales;

//                         return (
//                             <>
//                                 <div className="my-2 space-y-1">
//                                     <div>Customer: {customerName}</div>
//                                     {customerPhoneNumber && (
//                                         <div className="text-[11px]">Phone: {customerPhoneNumber}</div>
//                                     )}
//                                 </div>
//                                 <div className="mb-2 text-center">{createDashedLine()}</div>
//                             </>
//                         );
//                     })()
//                 ) : customerData && customerData.name ? (
//                     <>
//                         <div className="my-2 space-y-1">
//                             <div>Customer: {customerData.name}</div>
//                             {customerData.telNumber && (
//                                 <div className="text-[11px]">Phone: {customerData.telNumber}</div>
//                             )}
//                             {customerData.orderNumber && (
//                                 <div className="text-[11px]">Order No.: {customerData.orderNumber}</div>
//                             )}
//                             {customerData.address1 && (
//                                 <div className="text-[11px]">
//                                     Address: {customerData.address1}
//                                     {customerData.address2 ? `, ${customerData.address2}` : ''}
//                                     {customerData.address3 ? `, ${customerData.address3}` : ''}
//                                 </div>
//                             )}
//                         </div>
//                         <div className="mb-2 text-center">{createDashedLine()}</div>
//                     </>
//                 ) : null}

//                 <Table className="!w-full border-collapse">
//                     <TableHeader>
//                         <TableRow>
//                             <TableHead className="p-1 text-[10px]">#</TableHead>
//                             <TableHead className="p-1 text-[10px]">Item</TableHead>
//                             <TableHead className="p-1 text-right text-[10px]">
//                                 Excl.
//                                 <br />({currencySymbol})
//                             </TableHead>
//                             <TableHead className="p-1 text-center text-[10px]">
//                                 Tax
//                                 <br />
//                                 (%)
//                             </TableHead>
//                             <TableHead className="p-1 text-right text-[10px]">
//                                 Incl.
//                                 <br />({currencySymbol})
//                             </TableHead>
//                         </TableRow>
//                     </TableHeader>

//                     <TableBody>
//                         {cartItems.map((item, idx) => (
//                             <Fragment key={idx}>
//                                 <TableRow className="text-[10px]">
//                                     <TableCell className="p-1 align-top text-[10px] break-words whitespace-normal">
//                                         {idx + 1}
//                                     </TableCell>

//                                     <TableCell className="p-1 align-top text-[10px] break-words whitespace-normal">
//                                         {item.CompanyStockDetail.description}{' '}
//                                         {(item as CashSaleInvoiceType['cartItems'][number])?.isFree ? '(Free)' : ''}
//                                     </TableCell>

//                                     <TableCell className="p-1 text-right align-top text-[9px] break-words whitespace-normal">
//                                         {item?.selectedPricing?.priceExclusive?.toFixed(2) || '0.00'}
//                                     </TableCell>

//                                     <TableCell className="p-1 text-center align-top text-[9px] break-words whitespace-normal">
//                                         {item?.CompanyStockDetail?.subCategory?.taxRate?.description || item?.taxName || 'N/A'} <br />
//                                         {item?.CompanyStockDetail?.subCategory?.taxRate?.taxRatePercent || item?.taxPercent || '0.00'}
//                                     </TableCell>

//                                     <TableCell className="p-1 text-right align-top text-[9px] break-words whitespace-normal">
//                                         {item.unitPrice.toFixed(2) || '0.00'}
//                                         <br />x
//                                         {(item as CashSaleInvoiceType['cartItems'][number])?.isFree
//                                             ? (item as CashSaleInvoiceType['cartItems'][number])?.freeQuantity
//                                             : item.quantity}
//                                     </TableCell>
//                                 </TableRow>

//                                 <TableRow>
//                                     <TableCell
//                                         colSpan={5}
//                                         className="p-1 text-right text-[9px] break-words whitespace-normal"
//                                     >
//                                         <div className="flex justify-between">
//                                             <div>{item.lineComment && <div>Comment: {item.lineComment}</div>}</div>

//                                             <div>
//                                                 {item.discount > 0 ? (
//                                                     <>
//                                                         -{item.discount.toFixed(2)}
//                                                         <br />
//                                                     </>
//                                                 ) : null}

//                                                 {(item as CashSaleInvoiceType['cartItems'][number])?.isFree
//                                                     ? '0.00'
//                                                     : item.lineTotal?.toFixed(2)}
//                                             </div>
//                                         </div>
//                                     </TableCell>
//                                 </TableRow>
//                             </Fragment>
//                         ))}
//                     </TableBody>
//                 </Table>

//                 {type === 'CASH' ? (
//                     (() => {
//                         const { cashSales, paymentMethod, appliedDiscount } = printData as CashSaleInvoiceType;

//                         return (
//                             <>
//                                 <div style={{ marginBottom: '8px' }}>
//                                     <div
//                                         style={{
//                                             display: 'flex',
//                                             paddingTop: '6px',
//                                             justifyContent: 'space-between',
//                                             borderTop: '1px solid #000',
//                                         }}
//                                     >
//                                         <span>Subtotal:</span>
//                                         <span>
//                                             {formatCurrency(
//                                                 cashSales.tenderValue +
//                                                     (cashSales.manualDiscount || 0) +
//                                                     (cashSales.couponAmount || 0) +
//                                                     (cashSales.voucherAmount || 0) +
//                                                     +(cashSales?.promotionDiscountAmount || 0) +
//                                                     (loyaltyDiscountAmount || 0),
//                                             )}
//                                         </span>
//                                     </div>

//                                     <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//                                         <span className="flex max-w-[175px] items-start gap-2">
//                                             • Applied Discount:
//                                         </span>
//                                         <span>
//                                             -{currencySymbol}{' '}
//                                             {cashSales.manualDiscount ? cashSales.manualDiscount.toFixed(2) : `0.00`}
//                                         </span>
//                                     </div>

//                                     {cashSales.promotionDiscountAmount && +cashSales.promotionDiscountAmount > 0 ? (
//                                         <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//                                             <span className="flex max-w-[175px] items-start gap-2">
//                                                 <span>• </span>
//                                                 {cashSales?.promotionName}
//                                             </span>
//                                             <span>-{formatCurrency(+cashSales.promotionDiscountAmount)}</span>
//                                         </div>
//                                     ) : null}

//                                     {cashSales.couponAmount && cashSales.couponAmount > 0 && (
//                                         <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//                                             <span className="flex max-w-[175px] items-start gap-2">
//                                                 <span>• </span>
//                                                 {appliedDiscount?.description || 'Coupon Discount :'}
//                                             </span>
//                                             <span>-{formatCurrency(cashSales.couponAmount)}</span>
//                                         </div>
//                                     )}

//                                     {cashSales.voucherAmount && cashSales.voucherAmount > 0 && (
//                                         <div style={{ display: 'flex', justifyContent: 'space-between' }}>
//                                             <span className="flex max-w-[175px] items-start gap-2">
//                                                 <span>• </span>
//                                                 {appliedDiscount?.description || 'Voucher Discount :'}
//                                             </span>
//                                             <span>-{formatCurrency(cashSales.voucherAmount)}</span>
//                                         </div>
//                                     )}

//                                     {loyaltyDiscountAmount ? (
//                                         <div className="flex justify-between">
//                                             <span className="flex max-w-[175px] items-start gap-2">
//                                                 <span>• </span>Loyalty Discount:
//                                             </span>
//                                             <span>
//                                                 -{currencySymbol}{' '}
//                                                 {loyaltyDiscountAmount.toFixed(2) ?? Number(0).toFixed(2)}
//                                             </span>
//                                         </div>
//                                     ) : null}

//                                     <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #000' }}>
//                                         <div
//                                             style={{
//                                                 display: 'flex',
//                                                 justifyContent: 'space-between',
//                                                 fontWeight: 'bold',
//                                                 fontSize: '14px',
//                                             }}
//                                         >
//                                             <span>TOTAL:</span>
//                                             <span>{formatCurrency(cashSales.tenderValue)}</span>
//                                         </div>
//                                     </div>
//                                 </div>

//                                 <div style={{ marginBottom: '8px' }}>
//                                     <div className="text-center">{createDashedLine()}</div>
//                                     <div
//                                         style={{
//                                             display: 'flex',
//                                             justifyContent: 'space-between',
//                                             marginTop: '4px',
//                                             fontWeight: 'bold',
//                                         }}
//                                     >
//                                         <span>Payment Method:</span>
//                                         <span>{paymentMethod.description}</span>
//                                     </div>

//                                     <div
//                                         style={{
//                                             display: 'flex',
//                                             justifyContent: 'space-between',
//                                             fontWeight: 'bold',
//                                         }}
//                                     >
//                                         <span>Amount Paid:</span>
//                                         <span>{formatCurrency(cashSales.tenderValue)}</span>
//                                     </div>

//                                     {cashSales.changeDue && cashSales.changeDue > 0 && (
//                                         <div
//                                             style={{
//                                                 display: 'flex',
//                                                 justifyContent: 'space-between',
//                                                 fontWeight: 'bold',
//                                             }}
//                                         >
//                                             <span>Change Due:</span>
//                                             <span>{formatCurrency(cashSales.changeDue)}</span>
//                                         </div>
//                                     )}

//                                     {cashSales.reference && (
//                                         <div style={{ fontSize: '11.5x', marginTop: '4px' }}>
//                                             Cheque Ref: {cashSales.reference}
//                                         </div>
//                                     )}

//                                     {cashSales.cardNumber && (
//                                         <div className="flex justify-between">
//                                             <span>Card</span>
//                                             {cashSales.cardNumber.slice(0, 4).padEnd(cashSales.cardNumber.length, 'X')}
//                                         </div>
//                                     )}
//                                 </div>
//                             </>
//                         );
//                     })()
//                 ) : (
//                     <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #000' }}>
//                         <div
//                             style={{
//                                 display: 'flex',
//                                 justifyContent: 'space-between',
//                                 fontWeight: 'bold',
//                                 fontSize: '14px',
//                             }}
//                         >
//                             <span>TOTAL:</span>
//                             <span>{formatCurrency(cartTotal)}</span>
//                         </div>
//                     </div>
//                 )}

//                 <div className="text-center" style={{ fontSize: '10px', marginTop: '12px' }}>
//                     <div className="text-center" style={{ fontSize: '12px' }}>
//                         {createDashedLine()}
//                     </div>
//                     <div style={{ marginTop: '4px' }}>Thank you for your business!</div>
//                     <div style={{ marginTop: '4px' }}>© All rights reserved</div>
//                 </div>

//                 <div className="pointer-events-none mt-2 flex items-center justify-center">
//                     <img
//                         src="/assets/images/onetouch-logo.jpg"
//                         alt="Watermark"
//                         className="max-h-[150px] max-w-[150px] rounded-full object-contain"
//                     />
//                 </div>
//             </div>
//         </div>
//     );
// };

// export default CashSaleInvoice;
import React, { Fragment } from 'react';
import { CashSaleInvoiceType } from '@/api-queries/point-of-sale/cash-sales';
import { useAuthUser } from '@/stores/auth-user.store';
import { VoidSaleInvoiceType } from '@/api-queries/point-of-sale/void-cash-sales';
import { SuspendedSaleInvoiceType } from '@/api-queries/point-of-sale/suspended-sales';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export interface CashSaleInvoiceTypeProp {
    type?: 'CASH';
    printData: CashSaleInvoiceType;
    isDuplicate?: boolean;
}

export interface VoidSaleInvoiceTypeProp {
    type?: 'VOID';
    printData: VoidSaleInvoiceType;
    isDuplicate?: boolean;
}

export interface SuspendedSaleInvoiceTypeProp {
    type?: 'SUSPENDED';
    printData: SuspendedSaleInvoiceType;
    isDuplicate?: boolean;
}

export type InvoiceProps = CashSaleInvoiceTypeProp | VoidSaleInvoiceTypeProp | SuspendedSaleInvoiceTypeProp;

const CashSaleInvoice = ({ printData, type = 'CASH', isDuplicate = false }: InvoiceProps) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    let customerData:
        | CashSaleInvoiceType['cashSales']['customer']
        | VoidSaleInvoiceType['voidSales']['customer']
        | undefined;

    if (type === 'CASH') {
        customerData = (printData as CashSaleInvoiceType).cashSales.customer;
    } else if (type === 'VOID') {
        customerData = (printData as VoidSaleInvoiceType).voidSales.customer;
    } else {
        customerData = undefined;
    }

    const { cartItems, debtor, invoiceDate } = printData;

    let loyaltyDiscountAmount = 0;
    if ((printData as CashSaleInvoiceType).cashSales) {
        ({
            cashSales: { loyaltyDiscountAmount = 0 },
        } = printData as CashSaleInvoiceType);
    }

    const formatCurrency = (amount: number) => {
        return `${currencySymbol} ${amount ? amount.toFixed(2) : Number(0).toFixed(2)}`;
    };

    const formatLine = (text: string, maxLength: number = 32) => {
        return text.length > maxLength ? text.substring(0, maxLength - 3) + '...' : text;
    };

    const createDashedLine = (length: number = 32) => {
        return '-'.repeat(length);
    };

    const getHeaderTitle = () => {
        switch (type) {
            case 'VOID':
                return 'VOIDED SALE';
            case 'SUSPENDED':
                return 'SUSPENDED SALE';
            default:
                return 'CASH SLIP';
        }
    };

    const cartTotal = cartItems.reduce(
        (acc, item) => acc + ((item.lineTotal ?? item.quantity * item.unitPrice) - (item?.discount || 0)),
        0,
    );

    return (
        <div
            className="mx-auto flex w-[304px] items-center justify-center border-1 border-gray-200 bg-white p-4"
            style={{
                fontFamily: 'Courier New, monospace',
                fontSize: '12px',
                lineHeight: '1.2',
            }}
        >
            <div className="w-full">
                <div className="text-center">
                    {isDuplicate && (
                        <div
                            style={{
                                fontSize: '13px',
                                fontWeight: 'bold',
                                color: 'red',
                                marginBottom: '6px',
                            }}
                        >
                            ***** Copy of Original *****
                        </div>
                    )}

                    <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
                        ***** {getHeaderTitle()} *****
                    </div>
                    <div style={{ fontSize: '10px' }}>{new Date(invoiceDate).toLocaleString()}</div>

                    <div style={{ marginTop: '4px' }} className="text-center">
                        {createDashedLine()}
                    </div>
                </div>

                {type === 'VOID' &&
                    (() => {
                        const salesData = printData as VoidSaleInvoiceType;
                        return (
                            <>
                                <div style={{ fontSize: '12px' }}>
                                    <span className="font-bold">Reason:</span> {salesData?.voidSales?.reason || 'N/A'}
                                </div>
                                <div style={{ marginTop: '4px' }} className="text-center">
                                    {createDashedLine()}
                                </div>
                            </>
                        );
                    })()}

                {debtor ? (
                    <div style={{ marginBottom: '8px' }}>
                        <div>Customer: {debtor.name}</div>
                        {debtor.cellphoneNumber && <div>Phone: {debtor.cellphoneNumber}</div>}
                        <div className="text-center">{createDashedLine()}</div>
                    </div>
                ) : type === 'SUSPENDED' ? (
                    (() => {
                        const { suspendedSales } = printData as SuspendedSaleInvoiceType;
                        const { customerName, customerPhoneNumber } = suspendedSales;

                        return (
                            <>
                                <div className="my-2 space-y-1">
                                    <div>Customer: {customerName}</div>
                                    {customerPhoneNumber && (
                                        <div className="text-[11px]">Phone: {customerPhoneNumber}</div>
                                    )}
                                </div>
                                <div className="mb-2 text-center">{createDashedLine()}</div>
                            </>
                        );
                    })()
                ) : customerData && customerData.name ? (
                    <>
                        <div className="my-2 space-y-1">
                            <div>Customer: {customerData.name}</div>
                            {customerData.telNumber && (
                                <div className="text-[11px]">Phone: {customerData.telNumber}</div>
                            )}
                            {customerData.orderNumber && (
                                <div className="text-[11px]">Order No.: {customerData.orderNumber}</div>
                            )}
                            {customerData.address1 && (
                                <div className="text-[11px]">
                                    Address: {customerData.address1}
                                    {customerData.address2 ? `, ${customerData.address2}` : ''}
                                    {customerData.address3 ? `, ${customerData.address3}` : ''}
                                </div>
                            )}
                        </div>
                        <div className="mb-2 text-center">{createDashedLine()}</div>
                    </>
                ) : null}

                <Table className="!w-full border-collapse">
                    <TableHeader>
                        <TableRow>
                            <TableHead className="p-1 text-[10px]">#</TableHead>
                            <TableHead className="p-1 text-[10px]">Item</TableHead>
                            <TableHead className="p-1 text-right text-[10px]">
                                Excl.
                                <br />({currencySymbol})
                            </TableHead>
                            <TableHead className="p-1 text-center text-[10px]">
                                Tax
                                <br />
                                (%)
                            </TableHead>
                            <TableHead className="p-1 text-right text-[10px]">
                                Incl.
                                <br />({currencySymbol})
                            </TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>
                        {cartItems.map((item, idx) => (
                            <Fragment key={idx}>
                                <TableRow className="text-[10px]">
                                    <TableCell className="p-1 align-top text-[10px] break-words whitespace-normal">
                                        {idx + 1}
                                    </TableCell>

                                    <TableCell className="p-1 align-top text-[10px] break-words whitespace-normal">
                                        {item.CompanyStockDetail.description}{' '}
                                        {(item as CashSaleInvoiceType['cartItems'][number])?.isFree ? '(Free)' : ''}
                                    </TableCell>

                                    <TableCell className="p-1 text-right align-top text-[9px] break-words whitespace-normal">
                                        {item?.selectedPricing?.priceExclusive?.toFixed(2) || '0.00'}
                                    </TableCell>

                                    <TableCell className="p-1 text-center align-top text-[9px] break-words whitespace-normal">
                                        {item?.CompanyStockDetail?.subCategory?.taxRate?.description || item?.taxName || 'N/A'} <br />
                                        {item?.CompanyStockDetail?.subCategory?.taxRate?.taxRatePercent || item?.taxPercent || '0.00'}
                                    </TableCell>

                                    <TableCell className="p-1 text-right align-top text-[9px] break-words whitespace-normal">
                                        {item.unitPrice.toFixed(2) || '0.00'}
                                        <br />x
                                        {(item as CashSaleInvoiceType['cartItems'][number])?.isFree
                                            ? (item as CashSaleInvoiceType['cartItems'][number])?.freeQuantity
                                            : item.quantity}
                                    </TableCell>
                                </TableRow>

                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="p-1 text-right text-[9px] break-words whitespace-normal"
                                    >
                                        <div className="flex justify-between">
                                            <div>{item.lineComment && <div>Comment: {item.lineComment}</div>}</div>

                                            <div>
                                                {item.discount > 0 ? (
                                                    <>
                                                        -{item.discount.toFixed(2)}
                                                        <br />
                                                    </>
                                                ) : null}

                                                {(item as CashSaleInvoiceType['cartItems'][number])?.isFree
                                                    ? '0.00'
                                                    : item.lineTotal?.toFixed(2)}
                                            </div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            </Fragment>
                        ))}
                    </TableBody>
                </Table>

                {type === 'CASH' ? (
                    (() => {
                        const { cashSales, paymentMethod, appliedDiscount } = printData as CashSaleInvoiceType;
                        const payments = (cashSales as any)?.payments;
                        const paymentSummary = (cashSales as any)?.paymentSummary;
                        const hasSplitPayments = Array.isArray(payments) && payments.length > 0;

                        return (
                            <>
                                <div style={{ marginBottom: '8px' }}>
                                    <div
                                        style={{
                                            display: 'flex',
                                            paddingTop: '6px',
                                            justifyContent: 'space-between',
                                            borderTop: '1px solid #000',
                                        }}
                                    >
                                        <span>Subtotal:</span>
                                        <span>
                                            {formatCurrency(
                                                cashSales.tenderValue +
                                                    (cashSales.manualDiscount || 0) +
                                                    (cashSales.couponAmount || 0) +
                                                    (cashSales.voucherAmount || 0) +
                                                    +(cashSales?.promotionDiscountAmount || 0) +
                                                    (loyaltyDiscountAmount || 0),
                                            )}
                                        </span>
                                    </div>

                                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                        <span className="flex max-w-[175px] items-start gap-2">
                                            • Applied Discount:
                                        </span>
                                        <span>
                                            -{currencySymbol}{' '}
                                            {cashSales.manualDiscount ? cashSales.manualDiscount.toFixed(2) : `0.00`}
                                        </span>
                                    </div>

                                    {cashSales.promotionDiscountAmount && +cashSales.promotionDiscountAmount > 0 ? (
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span className="flex max-w-[175px] items-start gap-2">
                                                <span>• </span>
                                                {cashSales?.promotionName}
                                            </span>
                                            <span>-{formatCurrency(+cashSales.promotionDiscountAmount)}</span>
                                        </div>
                                    ) : null}

                                    {cashSales.couponAmount && cashSales.couponAmount > 0 && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span className="flex max-w-[175px] items-start gap-2">
                                                <span>• </span>
                                                {appliedDiscount?.description || 'Coupon Discount :'}
                                            </span>
                                            <span>-{formatCurrency(cashSales.couponAmount)}</span>
                                        </div>
                                    )}

                                    {cashSales.voucherAmount && cashSales.voucherAmount > 0 && (
                                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                            <span className="flex max-w-[175px] items-start gap-2">
                                                <span>• </span>
                                                {appliedDiscount?.description || 'Voucher Discount :'}
                                            </span>
                                            <span>-{formatCurrency(cashSales.voucherAmount)}</span>
                                        </div>
                                    )}

                                    {loyaltyDiscountAmount ? (
                                        <div className="flex justify-between">
                                            <span className="flex max-w-[175px] items-start gap-2">
                                                <span>• </span>Loyalty Discount:
                                            </span>
                                            <span>
                                                -{currencySymbol}{' '}
                                                {loyaltyDiscountAmount.toFixed(2) ?? Number(0).toFixed(2)}
                                            </span>
                                        </div>
                                    ) : null}

                                    <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #000' }}>
                                        <div
                                            style={{
                                                display: 'flex',
                                                justifyContent: 'space-between',
                                                fontWeight: 'bold',
                                                fontSize: '14px',
                                            }}
                                        >
                                            <span>TOTAL:</span>
                                            <span>{formatCurrency(cashSales.tenderValue)}</span>
                                        </div>
                                    </div>
                                </div>

                                <div style={{ marginBottom: '8px' }}>
                                    <div className="text-center">{createDashedLine()}</div>

                                    {hasSplitPayments ? (
                                        <>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    marginTop: '4px',
                                                    fontWeight: 'bold',
                                                }}
                                            >
                                                <span>Payment Method:</span>
                                                <span>{paymentSummary?.tenderType || paymentMethod.description}</span>
                                            </div>

                                            {payments.map((payment: any, idx: number) => (
                                                <div
                                                    key={idx}
                                                    style={{ display: 'flex', justifyContent: 'space-between' }}
                                                >
                                                    <span>{payment?.tenderType}</span>
                                                    <span>{formatCurrency(payment?.amount)}</span>
                                                </div>
                                            ))}

                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    fontWeight: 'bold',
                                                }}
                                            >
                                                <span>Amount Tendered:</span>
                                                <span>
                                                    {formatCurrency(
                                                        paymentSummary?.amountTendered ?? cashSales.tenderValue,
                                                    )}
                                                </span>
                                            </div>

                                            {paymentSummary?.changeDue != null && (
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        fontWeight: 'bold',
                                                    }}
                                                >
                                                    <span>Change Due:</span>
                                                    <span>{formatCurrency(paymentSummary.changeDue)}</span>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    marginTop: '4px',
                                                    fontWeight: 'bold',
                                                }}
                                            >
                                                <span>Payment Method:</span>
                                                <span>{paymentMethod.description}</span>
                                            </div>

                                            <div
                                                style={{
                                                    display: 'flex',
                                                    justifyContent: 'space-between',
                                                    fontWeight: 'bold',
                                                }}
                                            >
                                                <span>Amount Paid:</span>
                                                <span>{formatCurrency(cashSales.tenderValue)}</span>
                                            </div>

                                            {cashSales.changeDue != null && (
                                                <div
                                                    style={{
                                                        display: 'flex',
                                                        justifyContent: 'space-between',
                                                        fontWeight: 'bold',
                                                    }}
                                                >
                                                    <span>Change Due:</span>
                                                    <span>{formatCurrency(cashSales.changeDue)}</span>
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {cashSales.reference && (
                                        <div style={{ fontSize: '11.5x', marginTop: '4px' }}>
                                            Cheque Ref: {cashSales.reference}
                                        </div>
                                    )}

                                    {cashSales.cardNumber && (
                                        <div className="flex justify-between">
                                            <span>Card</span>
                                            {cashSales.cardNumber.slice(0, 4).padEnd(cashSales.cardNumber.length, 'X')}
                                        </div>
                                    )}
                                </div>
                            </>
                        );
                    })()
                ) : (
                    <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #000' }}>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontWeight: 'bold',
                                fontSize: '14px',
                            }}
                        >
                            <span>TOTAL:</span>
                            <span>{formatCurrency(cartTotal)}</span>
                        </div>
                    </div>
                )}

                <div className="text-center" style={{ fontSize: '10px', marginTop: '12px' }}>
                    <div className="text-center" style={{ fontSize: '12px' }}>
                        {createDashedLine()}
                    </div>
                    <div style={{ marginTop: '4px' }}>Thank you for your business!</div>
                    <div style={{ marginTop: '4px' }}>© All rights reserved</div>
                </div>

                <div className="pointer-events-none mt-2 flex items-center justify-center">
                    <img
                        src="/assets/images/onetouch-logo.jpg"
                        alt="Watermark"
                        className="max-h-[150px] max-w-[150px] rounded-full object-contain"
                    />
                </div>
            </div>
        </div>
    );
};

export default CashSaleInvoice;