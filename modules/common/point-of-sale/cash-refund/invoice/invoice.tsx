import React, { Fragment } from 'react';
import { CashRefundInvoiceType } from '@/api-queries/point-of-sale/cash-refund';
import { useAuthUser } from '@/stores/auth-user.store';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export interface CashSaleInvoiceTypeProp {
    printData: CashRefundInvoiceType;
}

const CashSaleInvoice = ({ printData }: CashSaleInvoiceTypeProp) => {
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const { cartItems, cashRefund, paymentMethod, invoiceDate } = printData;
    const customerData = cashRefund.customer;

    const formatCurrency = (amount: number) => {
        return `${currencySymbol} ${amount ? amount.toFixed(2) : Number(0).toFixed(2)}`;
    };

    const createDashedLine = (length: number = 32) => {
        return '-'.repeat(length);
    };

    const cartTotal = cartItems.reduce((acc, item) => acc + (item.lineTotal ?? item.quantity * item.unitPrice), 0);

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
                    <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '8px' }}>
                        ***** CASH REFUND *****
                    </div>
                    <div style={{ fontSize: '10px' }}>{new Date(invoiceDate).toLocaleString()}</div>

                    <div style={{ marginTop: '4px' }} className="text-center">
                        {createDashedLine()}
                    </div>
                </div>

                {customerData && customerData.name ? (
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
                                        {item.CompanyStockDetail.description}
                                    </TableCell>

                                    <TableCell className="p-1 text-right align-top text-[9px] break-words whitespace-normal">
                                        {item?.selectedPricing?.priceExclusive?.toFixed(2) || '0.00'}
                                    </TableCell>

                                    <TableCell className="p-1 text-center align-top text-[9px] break-words whitespace-normal">
                                        {item.CompanyStockDetail?.subCategory?.taxRate.description || 'N/A'} <br />
                                        {item.CompanyStockDetail?.subCategory?.taxRate.taxRatePercent || '0.00'}
                                    </TableCell>

                                    <TableCell className="p-1 text-right align-top text-[9px] break-words whitespace-normal">
                                        {item.unitPrice.toFixed(2) || '0.00'}
                                        <br />x{item.quantity}
                                    </TableCell>
                                </TableRow>

                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="p-1 text-right text-[9px] break-words whitespace-normal"
                                    >
                                        <div className="flex justify-between">
                                            <div>{item.lineComment && <div>Comment: {item.lineComment}</div>}</div>

                                            <div>{item.lineTotal?.toFixed(2)}</div>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            </Fragment>
                        ))}
                    </TableBody>
                </Table>

                <div style={{ paddingTop: '6px', borderTop: '1px solid #000' }}>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontWeight: 'bold',
                            fontSize: '14px',
                        }}
                    >
                        <span>TOTAL:</span>
                        <span>{formatCurrency(cashRefund.tenderValue)}</span>
                    </div>
                </div>

                <div style={{ marginBottom: '8px' }}>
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

                    {cashRefund.changeDue && cashRefund.changeDue > 0 && (
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontWeight: 'bold',
                            }}
                        >
                            <span>Change Due:</span>
                            <span>{formatCurrency(cashRefund.changeDue)}</span>
                        </div>
                    )}

                    {cashRefund.reference && (
                        <div style={{ fontSize: '11.5x', marginTop: '4px' }}>Cheque Ref: {cashRefund.reference}</div>
                    )}

                    {cashRefund.cardNumber && (
                        <div className="flex justify-between">
                            <span>Card</span>
                            {cashRefund.cardNumber.slice(0, 4).padEnd(cashRefund.cardNumber.length, 'X')}
                        </div>
                    )}
                </div>

                <div style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid #000' }}>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontWeight: 'bold',
                            fontSize: '14px',
                        }}
                    >
                        <span>AMOUNT REFUNDED:</span>
                        <span>{formatCurrency(cartTotal)}</span>
                    </div>
                </div>

                <div style={{ marginTop: '4px' }} className="text-center">
                    {createDashedLine()}
                </div>

                <div
                    style={{
                        fontWeight: 'bold',
                        fontSize: '14px',
                    }}
                >
                    <div>RETURN REASON:</div>
                    <div>{cashRefund.refundReason}</div>
                </div>

                <div className="text-center" style={{ fontSize: '10px', marginTop: '12px' }}>
                    <div className="text-center" style={{ fontSize: '12px' }}>
                        {createDashedLine()}
                    </div>
                    <div style={{ marginTop: '4px' }}>Thank you for your business!</div>
                    <div style={{ marginTop: '4px' }}>© All rights reserved</div>
                </div>

                <div className="pointer-events-none mt-2 flex items-center justify-center">
                    <img
                        src="/assets/images/logo.jpg"
                        alt="Watermark"
                        className="max-h-[150px] max-w-[150px] rounded-full object-contain"
                    />
                </div>
            </div>
        </div>
    );
};

export default CashSaleInvoice;
