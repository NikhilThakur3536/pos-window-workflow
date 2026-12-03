import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuthUser } from '@/stores/auth-user.store';
import { useTillSessionState } from '@/stores/till-session.store';
import { TillSession, useOpenTillSession } from '@/api-queries/till-session';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import { apiUrls } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import { getApiErrorMessage, getTerminalErrorMessage, NO_TILL_ASSIGNED_MESSAGE } from '@/utils/terminal-errors';

interface OpenTillDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onOpened?: (session: TillSession) => void;
}

// The backend session/open contract fixes this float. The field below is kept for UI
// parity; the value sent to the backend is always this backend-authoritative amount.
const OPENING_FLOAT = 100;

// Ticket 356: the backend refuses to open a till that still has an open shift owned by
// another login (for example, the same till already open in the EXE). Logging out does
// not close that shift; it must be cashed up and handed over first.
function isTillOwnedByAnotherLogin(message: string): boolean {
    const text = message.toLowerCase();
    return text.includes('owned by another login') || text.includes('complete its handover');
}

const OpenTillDialog = ({ open, onOpenChange, onOpened }: OpenTillDialogProps) => {
    const user = useAuthUser((state) => state.user);
    const [openingFloat, setOpeningFloat] = useState<string>('');
    const eligibleTills = user?.eligibleTills || [];
    // The backend chooses the till. The first eligible till is the only option.
    const selectedTill = eligibleTills[0] || null;

    const queryClient = useQueryClient();
    const { mutate: openSession, isPending } = useOpenTillSession();
    // A failed open is kept on screen (not only a toast) so the cashier can read it.
    const [openError, setOpenError] = useState<string | null>(null);
    const [refreshing, setRefreshing] = useState(false);
    const isOwnershipConflict = !!openError && isTillOwnedByAnotherLogin(openError);

    useEffect(() => {
        if (open) setOpenError(null);
    }, [open]);

    // Re-reads the till session and shift so checkout gating uses the server's state.
    const refreshTillAndShiftStatus = async () => {
        setRefreshing(true);
        try {
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userTills.session.active)] }),
                queryClient.invalidateQueries({ queryKey: ['shift', 'current'] }),
            ]);
        } finally {
            setRefreshing(false);
        }
    };

    const handleOpenFailed = (message: string) => {
        // Never treat the opening float as accepted: no session is stored, the float
        // entry is cleared, and the dialog stays open so checkout remains blocked.
        useTillSessionState.getState().clearTillSession();
        setOpeningFloat('');
        setOpenError(message);
        toast.error(message);
        void refreshTillAndShiftStatus();
    };

    const handleOpen = () => {
        if (!selectedTill) {
            toast.error(NO_TILL_ASSIGNED_MESSAGE);
            return;
        }
        const terminalId = user?.terminalId;
        if (!terminalId) {
            toast.error(
                'No terminal is bound to this login. Sign in again after completing terminal setup or assignment.',
            );
            return;
        }

        setOpenError(null);
        openSession(
            {
                data: {
                    tillId: selectedTill.id,
                    openingFloat: OPENING_FLOAT,
                },
                terminalId,
            },
            {
                onSuccess: (res) => {
                    if (!res?.success) {
                        handleOpenFailed(
                            typeof res?.message === 'string' && res.message.trim()
                                ? res.message.trim()
                                : 'Failed to open till. Please contact administrator.',
                        );
                        return;
                    }
                    const session = res?.data as TillSession | undefined;
                    if (!session) {
                        toast.error('Till was not opened. Please try again.');
                        return;
                    }
                    useTillSessionState.getState().setTillSession(session);
                    toast.success(`${selectedTill.name} opened successfully. You can now accept payments.`);
                    setOpeningFloat('');
                    onOpenChange(false);
                    onOpened?.(session);
                },
                onError: (error) => {
                    handleOpenFailed(getApiErrorMessage(error, 'Failed to open till. Please contact administrator.'));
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

                    {openError && (
                        <Alert variant="destructive">
                            <AlertTitle className="text-sm font-medium">
                                {isOwnershipConflict ? 'Till is open under another login' : 'Till was not opened'}
                            </AlertTitle>
                            <AlertDescription className="space-y-2 text-sm">
                                <p>{openError}</p>
                                {isOwnershipConflict && (
                                    <>
                                        <p>
                                            Checkout stays blocked and the opening float was not recorded. Signing
                                            out does not close that shift. Sign in on the login that owns it (for
                                            example the EXE), complete its cash-up and handover in My Shift / Cash-Up,
                                            then refresh here before opening this till.
                                        </p>
                                        <div className="flex flex-wrap gap-2 pt-1">
                                            <Button asChild type="button" size="sm" variant="outline">
                                                <Link href="/point-of-sale/my-shift">Go to My Shift / Cash-Up</Link>
                                            </Button>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="outline"
                                                onClick={() => void refreshTillAndShiftStatus()}
                                                disabled={refreshing}
                                            >
                                                {refreshing ? 'Refreshing...' : 'Refresh till status'}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </AlertDescription>
                        </Alert>
                    )}

                    {!selectedTill ? (
                        <div className="text-muted-foreground text-sm">
                            {eligibleTills.length > 1
                                ? getTerminalErrorMessage('TERMINAL_ASSIGNMENT_AMBIGUOUS')
                                : getTerminalErrorMessage('TERMINAL_NOT_ASSIGNED')}
                        </div>
                    ) : (
                        <>
                            <div className="space-y-1">
                                <Label>Assigned till</Label>
                                <p className="text-sm font-medium">{selectedTill.name || selectedTill.id}</p>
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
                                <p className="text-muted-foreground text-xs">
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
                                    disabled={isPending || !selectedTill}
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
