// claim-invoice.tsx
import React from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import moment from 'moment';

export interface ClaimInvoiceItem {
    itemCode: string;
    description: string;
    quantity: number;
    unitCost: number;
    unitClaimExclusive: number;
    taxPercent: number;
    taxName?: string;
}

export interface ClaimInvoiceData {
    id?: string;
    claimNumber?: string;
    claimDate: string;
    claimReason?: string;
    sourceType?: string;
    sourceDocumentId?: string;
    supplierInvoiceNumber?: string;
    goodsReceivingOrderId?: string;
    notes?: string;
    items: ClaimInvoiceItem[];
    totalClaimExclusive: number;
    totalClaimInclusive: number;
    creditorName?: string;
    createdAt?: string;
}

export interface ClaimInvoiceProps {
    printData: ClaimInvoiceData;
}

const ClaimInvoice = ({ printData }: ClaimInvoiceProps) => {
    const companyDetails = useAuthUser((state) => state?.company);
    const currencySymbol = useAuthUser((state) => state.currency?.symbol) || 'R';

    const totalTax = (printData.totalClaimInclusive ?? 0) - (printData.totalClaimExclusive ?? 0);

    return (
        <div className="mx-auto w-[300px] bg-white p-4 font-mono text-[11px] leading-snug text-black print:w-full">
            {/* Header */}
            <div className="text-center">
                <p className="font-bold uppercase">
                    ***** {companyDetails?.companyName || 'N/A'} *****
                </p>
                <p>{companyDetails?.addressLineOne || 'N/A'}</p>
                <p>Tel: {companyDetails?.telephone || 'N/A'}</p>
                <p>Tax No: {companyDetails?.vatNumber || companyDetails?.taxNumber || 'N/A'}</p>
                <p>{moment(printData.createdAt || printData.claimDate).format('DD/MM/YYYY, hh:mm:ss a')}</p>
            </div>

            <div className="my-2 border-t border-dashed border-black" />

            {/* Claim Info */}
            <div>
                <p>Claim No: {printData.claimNumber || printData.id || 'N/A'}</p>
                <p>Claim Date: {moment(printData.claimDate).format('DD/MM/YYYY')}</p>
                <p>Claim Reason: {printData.claimReason || 'N/A'}</p>
                <p>Source Type: {printData.sourceType || 'N/A'}</p>
                <p>GR Order: {printData.goodsReceivingOrderId || 'N/A'}</p>
                <p>Supplier Invoice: {printData.supplierInvoiceNumber || 'N/A'}</p>
                <p>Supplier: {printData.creditorName || 'N/A'}</p>
            </div>

            <div className="my-2 border-t border-dashed border-black" />

            {/* Items */}
            <div className="flex justify-between font-bold">
                <span className="w-4">#</span>
                <span className="flex-1">Item</span>
                <span className="w-12 text-right">Excl.</span>
                <span className="w-14 text-right">Tax</span>
                <span className="w-12 text-right">Incl.</span>
            </div>

            {printData.items?.map((item, idx) => {
                const lineExclusive = (item.quantity ?? 0) * (item.unitClaimExclusive ?? 0);
                const lineInclusive = lineExclusive * (1 + (item.taxPercent ?? 0) / 100);

                return (
                    <div key={idx} className="mt-1">
                        <div className="flex justify-between">
                            <span className="w-4">{idx + 1}</span>
                            <span className="flex-1 pr-1">
                                {item.itemCode} {item.description}
                            </span>
                        </div>
                        <div className="flex justify-between pl-4">
                            <span className="flex-1">
                                {item.taxName || 'Vat'}: {item.taxPercent ?? 0}%
                            </span>
                            <span className="w-12 text-right">{lineExclusive.toFixed(2)}</span>
                            <span className="w-14 text-right"></span>
                            <span className="w-12 text-right">{lineInclusive.toFixed(2)}</span>
                        </div>
                        <div className="pl-4 text-gray-600">x{item.quantity}</div>
                    </div>
                );
            })}

            <div className="my-2 border-t border-dashed border-black" />

            {/* Totals */}
            <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{currencySymbol} {(printData.totalClaimExclusive ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
                <span>Tax:</span>
                <span>{currencySymbol} {totalTax.toFixed(2)}</span>
            </div>
            <div className="mt-1 flex justify-between border-t border-black pt-1 text-sm font-bold">
                <span>TOTAL:</span>
                <span>{currencySymbol} {(printData.totalClaimInclusive ?? 0).toFixed(2)}</span>
            </div>

            {printData.notes && (
                <>
                    <div className="my-2 border-t border-dashed border-black" />
                    <p>Notes: {printData.notes}</p>
                </>
            )}

            <div className="my-2 border-t border-dashed border-black" />

            <div className="text-center">
                <p>Thank you for your business!</p>
                <p>&copy; All rights reserved</p>
            </div>
        </div>
    );
};

export default ClaimInvoice;