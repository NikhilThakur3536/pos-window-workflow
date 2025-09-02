import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import Image from 'next/image';
import { AccountSaleInvoiceType } from '.';
import AccountSalesInvoice from './invoice';
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';

export interface AccountSalesInvoiceDialogProps {
    onClose: () => void;
    printData: AccountSaleInvoiceType;
}

const AccountSalesInvoiceDialog = ({ onClose, printData }: AccountSalesInvoiceDialogProps) => {
    if (!printData) return null;
    const contentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({ contentRef });

    const handleDownload = () => {
        console.log('printData', printData);
    };

    return (
        <Dialog open={!!printData} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col !gap-0 !space-y-0 overflow-hidden bg-white p-0">
                <DialogHeader className="flex items-center justify-between border-b px-4 py-2">
                    <div className="flex items-center gap-2">
                        <Button size="sm" onClick={handleDownload}>
                            Download PDF
                        </Button>
                        <Button size="sm" onClick={handlePrint}>
                            Print
                        </Button>
                    </div>
                </DialogHeader>

                <div ref={contentRef}>
                    <AccountSalesInvoice printData={printData} />
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default AccountSalesInvoiceDialog;
