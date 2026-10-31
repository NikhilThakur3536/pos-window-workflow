import { useEffect, useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthUser } from '@/stores/auth-user.store';
import { useTillSessionState } from '@/stores/till-session.store';
import { getConfiguredTerminalId } from '@/stores/terminal.store';
import {
    TillSession,
    useOpenTillSession,
} from '@/api-queries/till-session';
import { useGetUserTills } from '@/api-queries/user/user-tills';
import { TillDetails } from '@/api-queries/masters/tills';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

interface OpenTillDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onOpened?: (session: TillSession) => void;
}

const TillOption = ({ till, selected }: { till: TillDetails; selected?: boolean }) => {
    const isStore = !!till.companyDebtorId;
    return (
        <div className="flex items-center justify-between">
            <span>
                {till.name} {isStore ? `(${till.companyDebtor?.name || 'Store'})` : ''}
            </span>
            {selected && <span className="text-xs text-muted-foreground">Selected</span>}
        </div>
    );
};

const OpenTillDialog = ({ open, onOpenChange, onOpened }: OpenTillDialogProps) => {
    const user = useAuthUser((state) => state.user);
    const isStoreCashier = user?.userType === 'COMPANY-DEBTOR-USER';

    const [selectedTillId, setSelectedTillId] = useState<string>('');
    const [openingFloat, setOpeningFloat] = useState<string>('');

    const { data: userTillsData, isLoading: isLoadingTills } = useGetUserTills({
        userId: user?.id,
        status: 'ACTIVE',
        limit: 500,
    });

    const assignedTills = useMemo(() => {
        const rows = userTillsData?.data?.rows || [];
        if (!isStoreCashier) return rows.map((row) => row.till);
        return rows
            .filter((row) => row.till.companyDebtorId === user?.companyDebtorId)
            .map((row) => row.till);
    }, [userTillsData, isStoreCashier, user?.companyDebtorId]);

    useEffect(() => {
        if (open && assignedTills.length === 1 && !selectedTillId) {
            setSelectedTillId(assignedTills[0].id);
        }
    }, [open, assignedTills, selectedTillId]);

    const selectedTill = assignedTills.find((till) => till.id === selectedTillId) || null;

    const { mutate: openSession, isPending } = useOpenTillSession();

    const handleOpen = () => {
        if (!selectedTill) {
            toast.error('Please select a till to open.');
            return;
        }
        const terminalId = user?.terminalId || getConfiguredTerminalId();
        if (!terminalId) {
            toast.error('Configure this device with the terminal ID assigned to the selected till before opening it.');
            return;
        }
        if (!selectedTill.terminalId || selectedTill.terminalId !== terminalId) {
            toast.error(
                'This till is assigned to a different terminal ID. Log in using the terminal ID configured for this till.',
            );
            return;
        }
        const float = openingFloat === '' ? 0 : Number(openingFloat);
        if (Number.isNaN(float) || float < 0) {
            toast.error('Opening float must be a valid non-negative amount.');
            return;
        }

        openSession(
            { data: { tillId: selectedTill.id, openingFloat: float }, terminalId },
            {
                onSuccess: (res) => {
                    if (!res?.success) {
                        toast.error(res?.message || 'Failed to open till. Please contact administrator.');
                        return;
                    }
                    const session = res?.data as TillSession | undefined;
                    if (!session) {
                        toast.error('Till was not opened. Please try again.');
                        return;
                    }
                    // Guarantee the mapped till (and its terminalId) is attached so
                    // the Terminal-Id header always equals till.terminalId for the
                    // open session's POS cash sales.
                    useTillSessionState.getState().setTillSession({
                        ...session,
                        till: session.till || selectedTill,
                    });
                    toast.success(`${selectedTill.name} opened successfully. You can now accept payments.`);
                    setOpeningFloat('');
                    onOpenChange(false);
                    onOpened?.(session);
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Failed to open till. Please contact administrator.');
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                    <DialogTitle>Open Till</DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    <Alert>
                        <AlertTitle className="text-sm font-medium">Till session required</AlertTitle>
                        <AlertDescription className="text-sm">
                            Checkouts are recorded against an opened till session. Open your till to start accepting
                            payments.
                        </AlertDescription>
                    </Alert>

                    {isLoadingTills ? (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" /> Loading your assigned tills...
                        </div>
                    ) : assignedTills.length === 0 ? (
                        <div className="text-sm text-muted-foreground">
                            No active till is assigned to your user. Please contact your administrator to assign a till.
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2">
                                <Label className="flex items-center gap-1">
                                    Till
                                    <span className="text-red-500">*</span>
                                </Label>
                                <Select value={selectedTillId} onValueChange={setSelectedTillId}>
                                    <SelectTrigger className="h-9">
                                        <SelectValue placeholder="Select till" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {assignedTills.map((till) => (
                                            <SelectItem key={till.id} value={till.id}>
                                                <TillOption till={till} selected={till.id === selectedTillId} />
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label>Opening Float</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    placeholder="0.00"
                                    value={openingFloat}
                                    onChange={(e) => setOpeningFloat(e.target.value)}
                                />
                                <p className="text-xs text-muted-foreground">
                                    Cash available in the till at the start of the session.
                                </p>
                            </div>

                            <div className="flex justify-end gap-3 pt-2">
                                <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    onClick={handleOpen}
                                    disabled={isPending || !selectedTillId}
                                    className="bg-blue-600 hover:bg-blue-700"
                                >
                                    {isPending ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Opening...
                                        </>
                                    ) : (
                                        'Open Till'
                                    )}
                                </Button>
                            </div>
                        </>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default OpenTillDialog;