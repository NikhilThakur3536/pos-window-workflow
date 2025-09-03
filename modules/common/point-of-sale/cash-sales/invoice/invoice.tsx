import React from 'react';
import { CashSaleInvoiceType } from '..';

export interface CashSaleInvoiceProps {
    printData: CashSaleInvoiceType;
}

const CashSaleInvoice = ({ printData }: CashSaleInvoiceProps) => {
    const { cashSales, cartItems, paymentMethod } = printData;

    return (
        <>
            <div className="print-color-adjust-exact mb-4 flex w-full items-center justify-between bg-[#ED8D68] p-2 px-8 print:!bg-[#ED8D68] print:text-white">
                <div className="flex items-center gap-2">
                    <img src="/assets/images/logo.jpg" className="!h-8 rounded-full" />
                </div>
                <div className="text-xs text-white">&copy; All rights reserved</div>
            </div>
        </>
    );
};

export default CashSaleInvoice;
