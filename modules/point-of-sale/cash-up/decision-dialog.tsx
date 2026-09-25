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

const DECISION_RESOLUTIONS = CASH_UP_RESOLUTIONS.filter((r) => r !== 'PENDING');

const CashUpDecisionDialog = ({ open, data, onClose }: CashUpDecisionDialogProps) => {
    const updateMutation = useUpdateCashUp();

    const [resolution, setResolution] = useState<CashUpResolution>('ACCEPTED');
    const [notes, setNotes] = useState('');

    const resolvesToApproved = resolution === 'ACCEPTED';
    const resolvesToRejected = resolution === 'REJECTED';
    const resultingStatus: CashUpStatus = resolvesToApproved ? 'APPROVED' : resolvesToRejected ? 'REJECTED' : 'SUBMITTED';

    const handleSubmit = () => {
        if (!data) return;

        updateMutation.mutate(
            {
                id: data.id,
                status: resultingStatus,
                resolution,
                ...(notes ? { notes } : {}),
            },
            {
                onSuccess: (res) => {
                    if (res.success) {
                        toast.success(`Cash up ${resultingStatus === 'APPROVED' ? 'approved' : resultingStatus === 'REJECTED' ? 'rejected' : resolution.toLowerCase()} — stays under review`);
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
                        <p className="mt-1 text-xs text-muted-foreground">
                            Only an <span className="font-medium">ACCEPTED</span> resolution approves the cash-up. A{' '}
                            <span className="font-medium">RECOUNT</span> or{' '}
                            <span className="font-medium">INVESTIGATE</span> keeps it as SUBMITTED for further review.
                        </p>
                    </div>

                    <div>
                        <Label className="text-sm font-medium">Resulting Status</Label>
                        <div className="mt-1 rounded-md border bg-muted px-3 py-2 text-sm font-semibold">{resultingStatus}</div>
                        <p className="mt-1 text-xs text-muted-foreground">
                            {resolvesToApproved
                                ? 'This cash-up will be APPROVED.'
                                : resolvesToRejected
                                  ? 'This cash-up will be REJECTED.'
                                  : 'This cash-up will remain SUBMITTED.'}
                        </p>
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