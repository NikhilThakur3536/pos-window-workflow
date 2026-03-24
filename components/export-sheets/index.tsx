import { useNetworkStore } from '@/stores/network.store';
import React from 'react';
import { Button } from '../ui/button';
import { Download } from 'lucide-react';

const ExportSheets = ({ downloadCSV, title="" }: { downloadCSV: () => void; title?: string }) => {
    const isOnline = useNetworkStore((state) => state.online);

    return isOnline ? (
        <Button onClick={downloadCSV} variant="outline">
            <Download /> Export {title}
        </Button>
    ) : null;
};

export default ExportSheets;
