import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Printer } from 'lucide-react';
import { toast } from 'sonner';
import { LoyaltyCardDetails, useGetLoyaltyCardLabel } from '@/api-queries/loyalty/loyalty-cards';

interface LoyaltyCardLabelDialogProps {
    open: boolean;
    onClose: () => void;
    card: LoyaltyCardDetails | null;
}

/**
 * Card label preview/print. The backend returns printable HTML containing a Code128 SVG
 * (not a PDF), rendered in a sandboxed iframe so any embedded markup cannot run scripts in
 * the POS. Printing or reprinting never changes points.
 */
export default function LoyaltyCardLabelDialog({ open, onClose, card }: LoyaltyCardLabelDialogProps) {
    const iframeRef = useRef<HTMLIFrameElement | null>(null);
    const { mutate, data, isPending, reset } = useGetLoyaltyCardLabel();

    useEffect(() => {
        if (!open || !card?.id) return;
        mutate(card.id, {
            onError: (error: any) => {
                toast.error(error?.response?.data?.message || 'Unable to load card label');
            },
        });
    }, [open, card?.id]);

    useEffect(() => {
        if (!open) reset();
    }, [open]);

    const labelData = data?.data;
    const html = typeof labelData === 'string' ? labelData : labelData?.html || '';
    const svg = typeof labelData === 'object' ? labelData?.svg : undefined;
    const srcDoc =
        html ||
        (svg
            ? `<!doctype html><html><body style="margin:0;display:flex;align-items:center;justify-content:center;width:85.6mm;height:54mm;">${svg}</body></html>`
            : '');

    const handlePrint = () => {
        const frame = iframeRef.current;
        if (!frame?.contentWindow) {
            toast.error('The label preview is not ready to print');
            return;
        }
        try {
            frame.contentWindow.focus();
            frame.contentWindow.print();
        } catch {
            toast.error('Printing is not available in this client');
        }
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[560px]">
                <DialogHeader>
                    <DialogTitle>Print Card Label</DialogTitle>
                </DialogHeader>

                <div className="space-y-3">
                    <div className="text-sm text-gray-600">
                        {card?.name} {card?.cardNumber ? `• ${card.cardNumber}` : ''}
                    </div>

                    <div className="flex min-h-[220px] items-center justify-center rounded-md border bg-gray-50 p-3">
                        {isPending ? (
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <Loader2 className="h-4 w-4 animate-spin" /> Loading label…
                            </div>
                        ) : srcDoc ? (
                            <iframe
                                ref={iframeRef}
                                title="Loyalty card label preview"
                                srcDoc={srcDoc}
                                sandbox="allow-same-origin"
                                className="bg-white"
                                style={{ width: '85.6mm', height: '54mm', border: '1px dashed #cbd5e1' }}
                            />
                        ) : (
                            <p className="text-sm text-gray-500">No label was returned for this card.</p>
                        )}
                    </div>

                    <p className="text-[11px] text-gray-500">
                        Label size: 85.6 × 54 mm. The preview contains the Code128 barcode. Reprinting does not change
                        the points balance.
                    </p>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>
                        Close
                    </Button>
                    <Button onClick={handlePrint} disabled={!srcDoc || isPending}>
                        <Printer className="mr-2 h-4 w-4" />
                        Print
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
