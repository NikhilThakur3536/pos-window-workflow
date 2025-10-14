import { useEffect, useRef } from 'react';

interface BarcodeScannerProps {
    onScan: (code: string) => void;
    active?: boolean;
}

export default function BarcodeScanner({ onScan, active = false }: BarcodeScannerProps) {
    const barcodeRef = useRef('');
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (!active) return;

        let barcode = '';
        let timeoutId: NodeJS.Timeout;

        const handleKeyDown = (e: KeyboardEvent) => {
            e.preventDefault();
            e.stopPropagation();

            if (timeoutId) clearTimeout(timeoutId);

            if (e.key === 'Enter') {
                if (barcode) {
                    onScan(barcode.trim());
                    barcode = '';
                }
                return;
            }

            if (/^[a-zA-Z0-9-_]$/.test(e.key)) {
                barcode += e.key;
            }

            timeoutId = setTimeout(() => (barcode = ''), 300);
        };

        window.addEventListener('keydown', handleKeyDown, { capture: true });

        return () => {
            window.removeEventListener('keydown', handleKeyDown, { capture: true });
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [active]);

    return null;
}
