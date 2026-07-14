import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
import GRVInvoice from './invoice';
import { useRef } from 'react';
import { useReactToPrint } from 'react-to-print';
import { GoodsReceivingDetails } from '@/api-queries/goods-receiving';
import { Download, Mail, Printer } from 'lucide-react';
import GRVClaimInvoice from './invoice';

export interface GRVInvoiceDialogProps {
    onClose: () => void;
    printData: GoodsReceivingDetails;
}
const GRVInvoiceDialog = ({ onClose, printData }: GRVInvoiceDialogProps) => {
    if (!printData) return null;
        console.log("printdata",printData)

    const contentRef = useRef<HTMLDivElement>(null);
    const handlePrint = useReactToPrint({ contentRef });

    const handleDownload = useReactToPrint({ contentRef });

    return (
        <Dialog open={!!printData} onOpenChange={onClose}>
            <DialogContent className="flex h-[95vh] w-[80vw] !max-w-none flex-col !gap-0 !space-y-0 overflow-hidden bg-white p-0">
                <DialogHeader className="flex items-center justify-between border-b px-4 py-2">
                    <div className="flex items-center gap-2">
                        <Button size="sm" onClick={handleDownload}>
                            <Download /> Download PDF
                        </Button>
                        <Button size="sm" onClick={handlePrint}>
                            <Printer /> Print
                        </Button>
                        <Button size="sm" onClick={handlePrint}>
                            <Mail /> Email
                        </Button>
                    </div>
                </DialogHeader>

                <div ref={contentRef}>
                    <GRVClaimInvoice printData={printData} />
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default GRVInvoiceDialog;
// import { Button } from '@/components/ui/button';
// import { Dialog, DialogContent, DialogHeader } from '@/components/ui/dialog';
// import DynamicInvoice from '../../hoc/DynamicInvoice';
// import { useRef } from 'react';
// import { useReactToPrint } from 'react-to-print';
// import { GoodsReceivingDetails } from '@/api-queries/goods-receiving';
// import { Download, Mail, Printer } from 'lucide-react';

// export interface GRVInvoiceDialogProps {
//     onClose: () => void;
//     printData: GoodsReceivingDetails;
// }

// const GRVInvoiceDialog = ({ onClose, printData }: GRVInvoiceDialogProps) => {
//     const contentRef = useRef<HTMLDivElement>(null);

//     const handlePrint = useReactToPrint({
//         contentRef,
//         documentTitle: `GRV-${printData?.supplierInvoiceNumber || printData?.id}`,
//     });

//     const handleDownload = useReactToPrint({
//         contentRef,
//         documentTitle: `GRV-${printData?.supplierInvoiceNumber || printData?.id}`,
//         // Optional: You can add onAfterPrint logic here if needed
//     });

//     if (!printData) return null;

//     return (
//         <Dialog open={!!printData} onOpenChange={onClose}>
//             <DialogContent className="flex h-[95vh] w-[85vw] !max-w-none flex-col !gap-0 !space-y-0 overflow-hidden bg-white p-0">
//                 <DialogHeader className="flex items-center justify-between border-b px-4 py-3">
//                     <h3 className="text-lg font-semibold">Goods Receiving Note</h3>
                    
//                     <div className="flex items-center gap-2">
//                         <Button size="sm" variant="outline" onClick={handleDownload}>
//                             <Download className="mr-2 h-4 w-4" />
//                             Download PDF
//                         </Button>
//                         <Button size="sm" variant="outline" onClick={handlePrint}>
//                             <Printer className="mr-2 h-4 w-4" />
//                             Print
//                         </Button>
//                         <Button size="sm" variant="outline" onClick={() => alert("Email functionality coming soon")}>
//                             <Mail className="mr-2 h-4 w-4" />
//                             Email
//                         </Button>
//                     </div>
//                 </DialogHeader>

//                 {/* Printable Content */}
//                 <div 
//                     ref={contentRef} 
//                     className="flex-1 overflow-auto bg-white p-4"
//                 >
//                     <DynamicInvoice 
//                         printData={printData} 
//                         invoiceType="grv" 
//                     />
//                 </div>
//             </DialogContent>
//         </Dialog>
//     );
// };

// export default GRVInvoiceDialog;