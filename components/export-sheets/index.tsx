import { useNetworkStore } from '@/stores/network.store';
import React from 'react';
import { Button } from '../ui/button';
import { Download } from 'lucide-react';

const ExportSheets = ({ downloadCSV }: { downloadCSV: () => void }) => {
    const isOnline = useNetworkStore((state) => state.online);

    return isOnline ? (
        <Button onClick={downloadCSV} variant="outline">
            <Download /> Export
        </Button>
    ) : null;
};

export default ExportSheets;
