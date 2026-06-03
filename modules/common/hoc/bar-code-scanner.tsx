import { useEffect } from 'react';

interface BarcodeScannerProps {
    onScan: (code: string) => void;
    active?: boolean;
}

export default function BarcodeScanner({ onScan, active = false }: BarcodeScannerProps) {
    useEffect(() => {
        if (!active) return;

        let barcode = '';
        let timeoutId: NodeJS.Timeout;

        const handleKeyDown = (e: KeyboardEvent) => {
            console.group('Barcode Scanner Event');

            console.log('Raw Event:', e);
            console.log('Key:', e.key);
            console.log('Code:', e.code);
            console.log('KeyCode:', e.keyCode);
            console.log('Which:', e.which);
            console.log('Current Barcode Before:', JSON.stringify(barcode));
            console.log('Focused Element:', document.activeElement);
            if (timeoutId) clearTimeout(timeoutId);

            if (e.key === 'Enter') {
                console.log('Enter detected');
                if (barcode) {
                    const scannedValue = barcode.trim();

                    console.log('Final Barcode:', scannedValue);
                    console.log(
                        'Final Barcode JSON:',
                        JSON.stringify(scannedValue)
                    );  
                    console.log('Length:', scannedValue.length);
                    onScan(barcode.trim());
                    barcode = '';
                }else{
                    console.log('Enter received but barcode empty');
                }   
                return;
            }

            if (/^[a-zA-Z0-9-_]$/.test(e.key)) {
                barcode += e.key;
                console.log(
                    'Barcode Updated:',
                    JSON.stringify(barcode)
                );
                console.log(
                    'Barcode Length:',
                    barcode.length
                );
            }else {
                console.log(
                    'Ignored Key:',
                    JSON.stringify(e.key)
                );
            }

            timeoutId = setTimeout(() => (barcode = ''), 300);
        };

        window.addEventListener('keydown', handleKeyDown, { capture: true });

        return () => {
            window.removeEventListener('keydown', handleKeyDown, { capture: true });
            if (timeoutId) clearTimeout(timeoutId);
        };
    }, [active,onScan]);

    return null;
}