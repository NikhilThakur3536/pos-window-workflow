import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    useUpdateCashUp,
    type CashUpDetails,
    type CashUpStatus,
    type CashUpResolution,
    CASH_UP_RESOLUTIONS,
} from '@/api-queries/till-management/cash-up';
import { toast } from 'sonner';

interface CashUpDecisionDialogProps {
    open: boolean;
    data: CashUpDetails | null;
    onClose: () => void;
}

const DECISION_STATUSES: CashUpStatus[] = ['APPROVED', 'REJECTED'];
const DECISION_RESOLUTIONS = CASH_UP_RESOLUTIONS.filter((r) => r !== 'PENDING');

const CashUpDecisionDialog = ({ open, data, onClose }: CashUpDecisionDialogProps) => {
    const updateMutation = useUpdateCashUp();

    const [status, setStatus] = useState<CashUpStatus>('APPROVED');
    const [resolution, setResolution] = useState<CashUpResolution>('ACCEPTED');
    const [notes, setNotes] = useState('');

    const handleSubmit = () => {
        if (!data) return;

        updateMutation.mutate(
            {
                id: data.id,
                status,
                resolution,
                ...(notes ? { notes } : {}),
            },
            {
                onSuccess: (res) => {
                    if (res.success) {
                        toast.success(`Cash up ${status === 'APPROVED' ? 'approved' : 'rejected'}`);
                        setStatus('APPROVED');
                        setResolution('ACCEPTED');
                        setNotes('');
                        onClose();
                    } else {
                        toast.error(res?.message || 'Update failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Review Cash Up</DialogTitle>
                    <DialogDescription>
                        {data?.till?.name || data?.till?.tillNumber || data?.tillId || ''}
                        {data?.cashUpDate ? ` · ${data.cashUpDate}` : ''}
                    </DialogDescription>
                </DialogHeader>

                <div className="space-y-4">
                    <div>
                        <Label className="text-sm font-medium">Status</Label>
                        <Select value={status} onValueChange={(value) => setStatus(value as CashUpStatus)}>
                            <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select status" />
                            </SelectTrigger>
                            <SelectContent>
                                {DECISION_STATUSES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s.toLowerCase()}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <Label className="text-sm font-medium">Resolution</Label>
                        <Select value={resolution} onValueChange={(value) => setResolution(value as CashUpResolution)}>
                            <SelectTrigger className="mt-1">
                                <SelectValue placeholder="Select resolution" />
                            </SelectTrigger>
                            <SelectContent>
                                {DECISION_RESOLUTIONS.map((r) => (
                                    <SelectItem key={r} value={r}>
                                        {r.replace('_', ' ').toLowerCase()}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <Label className="text-sm font-medium">Notes</Label>
                        <Input
                            className="mt-1"
                            placeholder="e.g. R50 shortage accepted within daily tolerance."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>
                </div>

                <DialogFooter>
                    <Button type="button" variant="outline" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button type="button" onClick={handleSubmit} disabled={updateMutation.isPending}>
                        {updateMutation.isPending ? 'Submitting...' : 'Submit Review'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default CashUpDecisionDialog;