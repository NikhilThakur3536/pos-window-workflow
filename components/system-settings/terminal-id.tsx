import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Copy, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    adminLoginForTerminalSetup,
    fetchCompaniesForTerminalSetup,
    fetchTillsForTerminalSetup,
    isAlreadyRegisteredError,
    isInstallationConflictError,
    isNetworkTimeout,
    isScopeCorrectionError,
    registerTerminalInstallation,
    resetTerminalInstallation,
    terminalSetupErrorMessage,
    type AdminSession,
    type CompanyOption,
    type RecoveryTill,
} from '@/api-queries/terminal-installation';
import {
    TERMINAL_IDENTITY_MISSING_MESSAGE,
    hydrateTerminalIdentity,
    readTerminalIdentity,
    writeTerminalIdentity,
    type TerminalIdentityStatus,
} from '@/lib/terminal-identity';
import {
    createInstallationId,
    getOrCreateInstallationId,
    getSavedInstallationId,
    isTerminalRegistered,
    useTerminalConfigsState,
    type TerminalIdentity,
} from '@/stores/terminal.store';
interface GetTerminalIdProps {
    isOpen: boolean;
    onClose: () => void;
    /** Set by the admin "Change terminal" link after the old till has been reset. */
    allowChange?: boolean;
    /** Login errors that require the admin recovery flow. */
    initialMode?: 'setup' | 'recovery';
}

type SetupMode = 'setup' | 'registered' | 'recovery';
type RecoveryStep = 'idle' | 'reset' | 'register';

const RECOVERY_REASON = 'EXE reinstalled and local terminal identity was lost';

export function GetTerminalId({ isOpen, onClose, allowChange = false, initialMode = 'setup' }: GetTerminalIdProps) {
    const savedTerminalId = useTerminalConfigsState((state) => state.configuredTerminalId);
    const installationId = useTerminalConfigsState((state) => state.installationId);
    const setInstallationId = useTerminalConfigsState((state) => state.setInstallationId);

    const [mode, setMode] = useState<SetupMode>('setup');
    const [identity, setIdentity] = useState<TerminalIdentity | null>(null);
    const [identityStatus, setIdentityStatus] = useState<TerminalIdentityStatus | 'loading'>('loading');
    const [identityError, setIdentityError] = useState('');

    const [staffNumber, setStaffNumber] = useState('');
    const [password, setPassword] = useState('');
    const [domainId, setDomainId] = useState(process.env.NEXT_PUBLIC_DOMAIN_ID || '');
    const [admin, setAdmin] = useState<AdminSession | null>(null);
    const [adminReady, setAdminReady] = useState(false);
    const [companies, setCompanies] = useState<CompanyOption[]>([]);
    const [companyId, setCompanyId] = useState('');
    const [tills, setTills] = useState<RecoveryTill[]>([]);
    const [tillId, setTillId] = useState('');
    const [terminalSearch, setTerminalSearch] = useState('');
    const [isWorking, setIsWorking] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [canRetry, setCanRetry] = useState(false);
    const [retryStep, setRetryStep] = useState<RecoveryStep | 'setup'>('idle');
    const [recoveryStep, setRecoveryStep] = useState<RecoveryStep>('idle');
    const [recoveryChecks, setRecoveryChecks] = useState({ handover: false, shifts: false, sessions: false });

    const selectedTill = useMemo(() => tills.find((till) => till.id === tillId) ?? null, [tills, tillId]);
    const selectedCompany = useMemo(
        () => companies.find((company) => company.id === companyId) ?? null,
        [companies, companyId],
    );

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;

        setIdentityStatus('loading');
        setIdentityError('');
        void (async () => {
            const result = await readTerminalIdentity();
            if (cancelled) return;

            if (result.success && result.identity) {
                hydrateTerminalIdentity(result.identity);
                setIdentity(result.identity);
                setIdentityStatus('valid');
                setCompanyId(result.identity.companyId);
                setTillId(result.identity.tillId);
                setTerminalSearch(result.identity.terminalId);
                setMode(initialMode === 'recovery' ? 'recovery' : allowChange ? 'setup' : 'registered');
                if (result.restoredFromBackup) {
                    toast.success('Terminal identity restored from the local backup.');
                }
                return;
            }

            const message = result.error || TERMINAL_IDENTITY_MISSING_MESSAGE;
            setIdentityStatus(result.status === 'corrupt' ? 'corrupt' : 'missing');
            setIdentityError(message);
            setErrorMessage(message);
            setMode('recovery');
        })();

        return () => {
            cancelled = true;
        };
    }, [isOpen, initialMode, allowChange]);

    const copyTerminalId = async () => {
        await navigator.clipboard.writeText(savedTerminalId);
        toast.success('Terminal ID copied');
    };
    const copyInstallationId = async () => {
        if (!installationId) return;
        await navigator.clipboard.writeText(installationId);
        toast.success('Installation ID copied');
    };

    const closeSetup = () => {
        setPassword('');
        setStaffNumber('');
        setAdmin(null);
        setAdminReady(false);
        setErrorMessage('');
        setCanRetry(false);
        setRecoveryStep('idle');
        setRetryStep('idle');
        setRecoveryChecks({ handover: false, shifts: false, sessions: false });
        onClose();
    };

    const loadTills = async (session: AdminSession, company: string, search: string) => {
        setTills([]);
        setTillId('');
        try {
            const rows = await fetchTillsForTerminalSetup(session, company, search.trim());
            setTills(rows);
            if (rows.length === 1) {
                setTillId(rows[0].id);
                setTerminalSearch(rows[0].terminalId || search.trim());
            }
        } catch (error) {
            setErrorMessage(terminalSetupErrorMessage(error, 'Could not load tills for this company.'));
        }
    };

    const handleAdminLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!staffNumber || !password || !domainId.trim()) {
            setErrorMessage('Enter the admin credentials and domain.');
            return;
        }

        setIsWorking(true);
        setErrorMessage('');
        setCanRetry(false);
        try {
            const session = await adminLoginForTerminalSetup({
                staffNumber: Number(staffNumber),
                password,
                domainId: domainId.trim(),
                ...(process.env.NEXT_PUBLIC_APP_TYPE ? { deviceType: process.env.NEXT_PUBLIC_APP_TYPE } : {}),
            });
            setAdmin(session);
            const options = await fetchCompaniesForTerminalSetup(session);
            setCompanies(options);
            const initialCompany =
                (session.companyId && options.some((company) => company.id === session.companyId)
                    ? session.companyId
                    : options[0]?.id) || session.companyId || '';
            setCompanyId(initialCompany);
            setAdminReady(true);
            setErrorMessage('');
            if (initialCompany) {
                await loadTills(session, initialCompany, terminalSearch || identity?.terminalId || '');
            }
        } catch (error) {
            setErrorMessage(terminalSetupErrorMessage(error, 'Admin login failed.'));
        } finally {
            setIsWorking(false);
        }
    };

    const handleCompanyChange = (value: string) => {
        setCompanyId(value);
        setTillId('');
        if (admin && value) void loadTills(admin, value, terminalSearch);
    };

    const handleTerminalError = (error: unknown, fallback: string, terminal?: string) => {
        setErrorMessage(terminalSetupErrorMessage(error, fallback));
        setCanRetry(false);
        setRetryStep('idle');

        if (isNetworkTimeout(error)) {
            // The identity file was written before the request, so every retry reuses
            // the same Installation ID. No new ID is generated here.
            setCanRetry(true);
            setRetryStep(recoveryStep === 'register' ? 'register' : recoveryStep === 'reset' ? 'reset' : 'setup');
            return;
        }
        if (isAlreadyRegisteredError(error)) {
            // Recovery must start from the existing registration, never a new ID.
            if (terminal) setTerminalSearch(terminal);
            setMode('recovery');
            if (admin && companyId) void loadTills(admin, companyId, terminal || terminalSearch);
            return;
        }
        if (isInstallationConflictError(error)) {
            // Stop: this installation belongs to another till.
            setCanRetry(false);
            return;
        }
        if (isScopeCorrectionError(error)) {
            setMode('setup');
            setCanRetry(true);
            setRetryStep('setup');
        }
    };

    const persistIdentity = async (nextIdentity: TerminalIdentity) => {
        const result = await writeTerminalIdentity(nextIdentity);
        if (!result.success) {
            throw new Error(result.error || 'Could not save the terminal identity file.');
        }
        hydrateTerminalIdentity(nextIdentity);
        setIdentity(nextIdentity);
    };

    const handleRegister = async () => {
        if (!admin || !companyId || !tillId || !selectedTill) {
            setErrorMessage('Sign in as an admin, select the company and an existing till.');
            return;
        }
        const terminal = selectedTill.terminalId?.trim() || terminalSearch.trim();
        if (!terminal) {
            setErrorMessage('The selected till does not have a Terminal ID.');
            return;
        }
        if (identity && mode !== 'setup' && terminal !== identity.terminalId) {
            setErrorMessage('This EXE installation is bound to another Terminal ID. Use admin recovery to change it.');
            return;
        }

        setIsWorking(true);
        setErrorMessage('');
        setCanRetry(false);
        setRecoveryStep('idle');
        try {
            // Save before the request so a timeout/retry cannot produce a second ID.
            const installationId = identity?.installationId || getSavedInstallationId() || getOrCreateInstallationId();
            setInstallationId(installationId);
            const pendingIdentity = { companyId, tillId, terminalId: terminal, installationId };
            await persistIdentity(pendingIdentity);

            const result = await registerTerminalInstallation({ admin, companyId, terminalId: terminal, installationId });
            if (!result.success) {
                throw new Error(result.message || 'Terminal registration was not confirmed.');
            }

            const confirmedIdentity = {
                companyId: result.companyId || companyId,
                tillId: result.tillId || tillId,
                terminalId: result.terminalId || terminal,
                installationId: result.installationId || installationId,
            };
            await persistIdentity(confirmedIdentity);
            toast.success(
                result.message ||
                    (result.duplicate ? 'Terminal registration already exists.' : 'Terminal registered successfully.'),
            );
            setMode('registered');
            onClose();
        } catch (error) {
            handleTerminalError(error, 'Terminal registration failed.', terminal);
        } finally {
            setIsWorking(false);
        }
    };

    const registerRecoveredIdentity = async (recoveredIdentity: TerminalIdentity) => {
        if (!admin) throw new Error('Admin credentials expired. Sign in again.');
        setRecoveryStep('register');
        const result = await registerTerminalInstallation({
            admin,
            companyId: recoveredIdentity.companyId,
            terminalId: recoveredIdentity.terminalId,
            installationId: recoveredIdentity.installationId,
        });
        if (!result.success) {
            throw new Error(result.message || 'Recovered terminal registration was not confirmed.');
        }
        await persistIdentity(recoveredIdentity);
    };

    const handleRecovery = async () => {
        if (!admin || !companyId || !selectedTill) {
            setErrorMessage('Find the existing till before recovering this terminal.');
            return;
        }
        const terminal = selectedTill.terminalId?.trim() || terminalSearch.trim();
        const oldInstallationId = selectedTill.installationId?.trim();
        if (!terminal || !oldInstallationId) {
            setErrorMessage('The selected till must have a Terminal ID and a current Installation ID.');
            return;
        }
        if (!recoveryChecks.handover || !recoveryChecks.shifts || !recoveryChecks.sessions) {
            setErrorMessage('Confirm the handover, open-shift closure and active-session logout before resetting.');
            return;
        }

        setIsWorking(true);
        setErrorMessage('');
        setCanRetry(false);
        setRecoveryStep('reset');
        try {
            const result = await resetTerminalInstallation({
                admin,
                companyId,
                terminalId: terminal,
                installationId: oldInstallationId,
            });
            if (!result.success) {
                throw new Error(result.message || 'Terminal registration reset was not confirmed.');
            }

            // Only now may this PC generate one new Installation ID. The existing
            // Terminal ID, company and till are reused; no till or balance is created.
            const newInstallationId = createInstallationId();
            setInstallationId(newInstallationId);
            const recoveredIdentity = {
                companyId,
                tillId: selectedTill.id,
                terminalId: terminal,
                installationId: newInstallationId,
            };
            await persistIdentity(recoveredIdentity);
            await registerRecoveredIdentity(recoveredIdentity);

            toast.success(result.message || 'Terminal recovered successfully.');
            setMode('registered');
            setRecoveryChecks({ handover: false, shifts: false, sessions: false });
            onClose();
        } catch (error) {
            handleTerminalError(error, 'Terminal recovery failed.', terminal);
        } finally {
            setIsWorking(false);
        }
    };

    const handleRetry = async () => {
        if (retryStep === 'register' && identity) {
            setIsWorking(true);
            setErrorMessage('');
            setCanRetry(false);
            try {
                await registerRecoveredIdentity(identity);
                toast.success('Terminal registration completed.');
                setMode('registered');
                onClose();
            } catch (error) {
                handleTerminalError(error, 'Terminal registration failed.', identity.terminalId);
            } finally {
                setIsWorking(false);
            }
            return;
        }
        await handleRegister();
    };

    const showRegisteredView = mode === 'registered' && isTerminalRegistered() && !allowChange;
    const showMissingView = mode !== 'recovery' && identityStatus !== 'valid' && identityStatus !== 'loading';
    const terminalForRegistration = selectedTill?.terminalId?.trim() || terminalSearch.trim() || identity?.terminalId || '';

    return (
        <Dialog open={isOpen} onOpenChange={closeSetup}>
            <DialogContent className="sm:max-w-lg max-h-[min(70dvh,640px)] overflow-y-auto overscroll-contain">
                <DialogHeader>
                    <DialogTitle>{mode === 'recovery' ? 'Recover EXE Terminal' : 'EXE Terminal Setup'}</DialogTitle>
                </DialogHeader>

                {identityStatus === 'loading' ? (
                    <p className="text-muted-foreground text-sm">Loading terminal identity…</p>
                ) : showMissingView ? (
                    <div className="space-y-4">
                        <p className="text-sm font-medium">{identityError || TERMINAL_IDENTITY_MISSING_MESSAGE}</p>
                        <Button type="button" className="w-full" onClick={() => setMode('recovery')}>
                            Recover with admin credentials
                        </Button>
                    </div>
                ) : showRegisteredView ? (
                    <div className="space-y-4">
                        <p className="text-muted-foreground text-sm">
                            This installation is registered. Its Terminal ID and Installation ID are retained outside the EXE
                            across logout, uninstall/reinstall and application updates.
                        </p>
                        <div className="space-y-2">
                            <Label>Terminal ID</Label>
                            <div className="flex items-center gap-2">
                                <Input readOnly value={savedTerminalId} />
                                <Button type="button" variant="outline" onClick={copyTerminalId} aria-label="Copy Terminal ID">
                                    <Copy className="size-4" />
                                </Button>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Installation ID</Label>
                            <div className="flex items-center gap-2">
                                <Input readOnly value={installationId || 'Unavailable on this installation'} />
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={copyInstallationId}
                                    disabled={!installationId}
                                    aria-label="Copy Installation ID"
                                >
                                    <Copy className="size-4" />
                                </Button>
                            </div>
                        </div>
                        <Button type="button" variant="outline" className="w-full" onClick={() => setMode('setup')}>
                            <RefreshCw className="size-4" />
                            Reinstall / re-register this terminal
                        </Button>
                        <p className="text-muted-foreground text-xs">
                            Reinstall reuses these saved IDs. `registered: true, duplicate: true` is treated as success.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <p className="text-muted-foreground text-sm">
                            {mode === 'recovery'
                                ? 'Find the existing till with its current Terminal ID, complete the till handover prerequisites, then reset and re-register this EXE.'
                                : 'Sign in as an admin, select the company and its existing till, then register the saved Terminal ID.'}
                        </p>

                        {mode === 'recovery' && !!identityError && (
                            <p className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                                {identityError}
                            </p>
                        )}

                        {!adminReady ? (
                            <form className="space-y-3" onSubmit={handleAdminLogin}>
                                <div className="space-y-2">
                                    <Label htmlFor="terminal-setup-staff">Admin staff number</Label>
                                    <Input
                                        id="terminal-setup-staff"
                                        type="number"
                                        value={staffNumber}
                                        onChange={(event) => setStaffNumber(event.target.value)}
                                        required
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="terminal-setup-password">Password</Label>
                                    <Input
                                        id="terminal-setup-password"
                                        type="password"
                                        value={password}
                                        onChange={(event) => setPassword(event.target.value)}
                                        required
                                    />
                                </div>
                                {!process.env.NEXT_PUBLIC_DOMAIN_ID && (
                                    <div className="space-y-2">
                                        <Label htmlFor="terminal-setup-domain">Domain ID</Label>
                                        <Input
                                            id="terminal-setup-domain"
                                            value={domainId}
                                            onChange={(event) => setDomainId(event.target.value)}
                                            required
                                        />
                                    </div>
                                )}
                                <div className="space-y-2">
                                    <Label htmlFor="terminal-search">Existing Terminal ID</Label>
                                    <Input
                                        id="terminal-search"
                                        value={terminalSearch}
                                        onChange={(event) => setTerminalSearch(event.target.value)}
                                        placeholder="Enter the Terminal ID shown on the till"
                                        required={mode === 'recovery'}
                                    />
                                </div>
                                <Button type="submit" className="w-full" disabled={isWorking}>
                                    {isWorking ? 'Signing in…' : 'Sign in as admin'}
                                </Button>
                            </form>
                        ) : (
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <Label htmlFor="terminal-company">Company</Label>
                                    <Select value={companyId} onValueChange={handleCompanyChange}>
                                        <SelectTrigger id="terminal-company">
                                            <SelectValue placeholder="Select company" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {companies.map((company) => (
                                                <SelectItem key={company.id} value={company.id}>
                                                    {company.companyName || company.id}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="terminal-search">Terminal ID to find</Label>
                                    <div className="flex gap-2">
                                        <Input
                                            id="terminal-search"
                                            value={terminalSearch}
                                            onChange={(event) => setTerminalSearch(event.target.value)}
                                        />
                                        <Button
                                            type="button"
                                            variant="outline"
                                            disabled={!companyId || isWorking}
                                            onClick={() => void loadTills(admin!, companyId, terminalSearch)}
                                        >
                                            Find till
                                        </Button>
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="terminal-till">Existing till</Label>
                                    <Select value={tillId} onValueChange={setTillId}>
                                        <SelectTrigger id="terminal-till">
                                            <SelectValue placeholder={tills.length ? 'Select till' : 'No till found'} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {tills.map((till) => (
                                                <SelectItem key={till.id} value={till.id}>
                                                    {`${till.name || 'Till'} · ${till.terminalId || 'no Terminal ID'}`}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {selectedTill && mode === 'recovery' && (
                                    <div className="space-y-3 rounded-md border p-3 text-sm">
                                        <p className="font-medium">Confirm the existing registration</p>
                                        <p>Company: {selectedCompany?.companyName || companyId}</p>
                                        <p>Till: {selectedTill.name || selectedTill.tillNumber || selectedTill.id}</p>
                                        <p>Terminal ID: {selectedTill.terminalId || terminalSearch}</p>
                                        <p>Current Installation ID: {selectedTill.installationId || 'Not available'}</p>
                                        {selectedTill.installationId ? (
                                            <>
                                                <div className="space-y-2 pt-2">
                                                    <label className="flex items-start gap-2">
                                                        <Checkbox
                                                            checked={recoveryChecks.handover}
                                                            onCheckedChange={(checked) =>
                                                                setRecoveryChecks((state) => ({
                                                                    ...state,
                                                                    handover: checked === true,
                                                                }))
                                                            }
                                                        />
                                                        <span>Till handover has been completed.</span>
                                                    </label>
                                                    <label className="flex items-start gap-2">
                                                        <Checkbox
                                                            checked={recoveryChecks.shifts}
                                                            onCheckedChange={(checked) =>
                                                                setRecoveryChecks((state) => ({
                                                                    ...state,
                                                                    shifts: checked === true,
                                                                }))
                                                            }
                                                        />
                                                        <span>All open shifts are closed.</span>
                                                    </label>
                                                    <label className="flex items-start gap-2">
                                                        <Checkbox
                                                            checked={recoveryChecks.sessions}
                                                            onCheckedChange={(checked) =>
                                                                setRecoveryChecks((state) => ({
                                                                    ...state,
                                                                    sessions: checked === true,
                                                                }))
                                                            }
                                                        />
                                                        <span>All active sessions on this till are logged out.</span>
                                                    </label>
                                                </div>
                                                <p className="text-muted-foreground text-xs">
                                                    The backend will reject the reset if an open shift, active session or changed
                                                    registration still exists; those errors are shown unchanged. Reset reason:{' '}
                                                    {RECOVERY_REASON}.
                                                </p>
                                                <Button
                                                    type="button"
                                                    className="w-full"
                                                    disabled={isWorking}
                                                    onClick={() => void handleRecovery()}
                                                >
                                                    {isWorking && recoveryStep === 'reset'
                                                        ? 'Resetting…'
                                                        : isWorking
                                                          ? 'Registering…'
                                                          : 'Reset and recover terminal'}
                                                </Button>
                                            </>
                                        ) : (
                                            <>
                                                <p className="text-muted-foreground text-xs">
                                                    No other installation is holding this till. You can register this EXE directly.
                                                </p>
                                                <Button
                                                    type="button"
                                                    className="w-full"
                                                    disabled={isWorking}
                                                    onClick={() => void handleRegister()}
                                                >
                                                    {isWorking ? 'Registering…' : 'Register this EXE'}
                                                </Button>
                                            </>
                                        )}
                                    </div>
                                )}

                                {mode !== 'recovery' && (
                                    <>
                                        <p className="text-muted-foreground text-xs break-all">
                                            Installation ID: {installationId || 'Will be saved before registration'}
                                        </p>
                                        <Button
                                            type="button"
                                            className="w-full"
                                            disabled={isWorking || !selectedTill || !terminalForRegistration}
                                            onClick={() => void handleRegister()}
                                        >
                                            {isWorking
                                                ? 'Registering…'
                                                : identity
                                                  ? 'Reinstall / re-register this terminal'
                                                  : 'Register Terminal'}
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}

                        {!!errorMessage && errorMessage !== TERMINAL_IDENTITY_MISSING_MESSAGE && (
                            <div className="space-y-2 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-900">
                                <p>{errorMessage}</p>
                                {canRetry && (
                                    <Button type="button" variant="outline" onClick={() => void handleRetry()}>
                                        Retry with the same Installation ID
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
