import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import { CashSaleInvoiceType } from '@/api-queries/point-of-sale/cash-sales';
import CashSaleInvoice from './invoice';
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { VoidSaleInvoiceType } from '@/api-queries/point-of-sale/void-cash-sales';

export interface CashSaleInvoiceDialogProps {
    onClose: () => void;
    printData: CashSaleInvoiceType | VoidSaleInvoiceType;
    type?: 'CASH' | 'VOID' | 'SUSPENDED';
}

const CashSaleInvoiceDialog = ({ onClose, printData, type = 'CASH' }: CashSaleInvoiceDialogProps) => {
    if (!printData) return null;
    const contentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({ contentRef });

    const handleDownload = useReactToPrint({ contentRef });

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

                <div ref={contentRef} className="!my-4 overflow-y-auto py-1">
                    <CashSaleInvoice printData={printData} type={type} />
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default CashSaleInvoiceDialog;
