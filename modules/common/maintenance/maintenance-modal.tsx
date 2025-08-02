import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { DebtorMaintenanceData } from '.';

interface MaintenanceModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: DebtorMaintenanceData | null;
}

export default function MaintenanceModal({ isOpen, onClose, data }: MaintenanceModalProps) {
    if (!data) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="w-100vw">
                <DialogHeader>
                    <DialogTitle>Debtor Maintenance</DialogTitle>
                </DialogHeader>
                <div className="space-y-2">Test</div>
            </DialogContent>
        </Dialog>
    );
}
