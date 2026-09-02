import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Fingerprint as FingerprintIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { useEnrollFingerprint } from '@/api-queries/fingerprint';

interface EnrollFingerprintDialogProps {
    open: boolean;
    onClose: () => void;
    userId: string;
    userName: string;
}

const DEFAULT_DEVICE_NAME = 'Mantra MFS100';

const EnrollFingerprintDialog = ({ open, onClose, userId, userName }: EnrollFingerprintDialogProps) => {
    const [deviceName, setDeviceName] = useState(DEFAULT_DEVICE_NAME);
    const [scanning, setScanning] = useState(false);
    const queryClient = useQueryClient();

    const { mutate: enroll, isPending } = useEnrollFingerprint();

    useEffect(() => {
        if (open) {
            setDeviceName(DEFAULT_DEVICE_NAME);
            setScanning(false);
        }
    }, [open]);

    const handleEnroll = () => {
        setScanning(true);
        enroll(
            { userId, userName, deviceName: deviceName.trim() || DEFAULT_DEVICE_NAME },
            {
                onSuccess: async (res) => {
                    if (res?.success) {
                        toast.success('Fingerprint enrolled successfully');
                        setScanning(false);
                        await queryClient.invalidateQueries({ queryKey: ['fingerprint', 'list'] });
                        onClose();
                    } else {
                        toast.error(res?.error || 'Fingerprint enrollment failed');
                        setScanning(false);
                    }
                },
                onError: (error: any) => {
                    toast.error(error?.message || error?.response?.data?.message || 'Fingerprint enrollment failed');
                    setScanning(false);
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Enroll Fingerprint</DialogTitle>
                    <DialogDescription>
                        Scanning will capture a fingerprint sample for{' '}
                        <span className="font-medium text-foreground">{userName}</span>. Only a secure hash of the
                        template is stored - the fingerprint image is never saved.
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-2">
                    <div className="space-y-2">
                        <Label htmlFor="device-name">Scanner device name</Label>
                        <Input
                            id="device-name"
                            value={deviceName}
                            onChange={(e) => setDeviceName(e.target.value)}
                            placeholder={DEFAULT_DEVICE_NAME}
                        />
                    </div>

                    {scanning || isPending ? (
                        <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-6 text-center">
                            <FingerprintIcon className="h-10 w-10 animate-pulse text-primary" />
                            <div className="text-sm font-medium">Place your finger on the scanner...</div>
                            <div className="text-xs text-muted-foreground">Keep the finger still until the scan completes.</div>
                        </div>
                    ) : null}
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={scanning || isPending}>
                        Cancel
                    </Button>
                    <Button onClick={handleEnroll} disabled={scanning || isPending}>
                        {(scanning || isPending) && <Loader2 className="h-4 w-4 animate-spin" />}
                        {scanning ? 'Scanning...' : 'Start Scan'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default EnrollFingerprintDialog;