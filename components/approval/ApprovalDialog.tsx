'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { z } from 'zod';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { useApproveApproval, type AuthMethod } from '@/api-queries/security';
import type { ApprovalAction } from '@/hooks/use-approval-required';
import { toast } from 'sonner';
import { Fingerprint, Loader2 } from 'lucide-react';

const approvalFormSchema = z
    .object({
        authenticationMethod: z.enum(['PASSWORD', 'FINGERPRINT']),
        staffNumber: z.string().optional(),
        password: z.string().optional(),
        templateReference: z.string().optional(),
        deviceId: z.string().optional(),
    })
    .superRefine((data, ctx) => {
        if (data.authenticationMethod === 'PASSWORD') {
            if (!data.staffNumber || !data.staffNumber.trim()) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['staffNumber'], message: 'Staff number is required' });
            }
            if (!data.password || !data.password.trim()) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['password'], message: 'Password is required' });
            }
        } else {
            if (!data.templateReference || !data.templateReference.trim()) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['templateReference'],
                    message: 'Biometric scan is required',
                });
            }
            if (!data.deviceId || !data.deviceId.trim()) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['deviceId'], message: 'Device id is required' });
            }
        }
    });

type ApprovalFormValues = z.infer<typeof approvalFormSchema>;

// ADDED: stable default reference (created once, not on every render)
const DEFAULT_ALLOWED_METHODS: AuthMethod[] = ['PASSWORD', 'FINGERPRINT'];

export interface ApprovalDialogProps {
    open: boolean;
    onClose: () => void;
    approvalRequestId?: string;
    approvals?: ApprovalAction[];
    allowedMethods?: AuthMethod[];
    actionLabel?: string;
    approverGroupName?: string;
    scopeLabel?: string;
    onApproved?: (approvalToken: string, tokens?: Record<string, string>, approvalExpiresAt?: string) => void;
}

const ApprovalDialog = ({
    open,
    onClose,
    approvalRequestId,
    approvals,
    allowedMethods = DEFAULT_ALLOWED_METHODS, // CHANGED: was an inline array literal
    actionLabel,
    approverGroupName,
    scopeLabel,
    onApproved,
}: ApprovalDialogProps) => {
    const [method, setMethod] = useState<AuthMethod>('PASSWORD');
    const [fingerprintStatus, setFingerprintStatus] = useState<'idle' | 'scanning' | 'scanned' | 'error'>('idle');
    const [fingerprintError, setFingerprintError] = useState<string | null>(null);

    const approveMutation = useApproveApproval();

    // ADDED: string key so the effect only re-runs when the methods actually change
    const allowedMethodsKey = allowedMethods.join(',');

    useEffect(() => {
        if (open) {
            const available = allowedMethods && allowedMethods.length ? allowedMethods : (['PASSWORD', 'FINGERPRINT'] as AuthMethod[]);
            setMethod(available[0] === 'FINGERPRINT' ? 'FINGERPRINT' : 'PASSWORD');
            form.reset({ authenticationMethod: available[0] === 'FINGERPRINT' ? 'FINGERPRINT' : 'PASSWORD' });
            setFingerprintStatus('idle');
            setFingerprintError(null);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, allowedMethodsKey]); // CHANGED: was [open, allowedMethods]

    const form = useForm<ApprovalFormValues>({
        resolver: zodResolver(approvalFormSchema),
        defaultValues: {
            authenticationMethod: 'PASSWORD',
            staffNumber: '',
            password: '',
            templateReference: '',
            deviceId: '',
        },
    });

    const handleMethodChange = (value: AuthMethod) => {
        setMethod(value);
        form.setValue('authenticationMethod', value);
        setFingerprintStatus('idle');
        setFingerprintError(null);
        form.setValue('templateReference', '');
        form.setValue('deviceId', '');
    };

    const handleFingerprintScan = async () => {
        const electronAPI = (window as any).electronAPI;

        if (!electronAPI?.fingerprintLogin) {
            toast.error('Fingerprint scanner is only available in the desktop app.');
            return;
        }

        setFingerprintStatus('scanning');
        setFingerprintError(null);

        try {
            const deviceId = electronAPI.getDeviceId ? await electronAPI.getDeviceId() : undefined;

            const result = await electronAPI.fingerprintLogin({
                domainId: undefined,
                deviceId,
                terminalId: localStorage.getItem('terminalId') || undefined,
            });

            if (result.success) {
                const templateRef = result.data?.templateReference || result.data?.user?.fingerprintTemplateReference || '';
                const devId = deviceId || result.data?.deviceId || '';

                form.setValue('templateReference', templateRef);
                form.setValue('deviceId', devId);
                setFingerprintStatus('scanned');
                toast.success('Fingerprint captured successfully');
            } else {
                setFingerprintStatus('error');
                setFingerprintError(result.error || 'Fingerprint not recognized');
                toast.error(result.error || 'Fingerprint not recognized');
            }
        } catch (err: any) {
            setFingerprintStatus('error');
            setFingerprintError(err?.message || 'Fingerprint scan failed');
            toast.error(err?.message || 'Fingerprint scan failed');
        }
    };

    const onSubmit = async (values: ApprovalFormValues) => {
        const targets: ApprovalAction[] =
            approvals && approvals.length
                ? approvals
                : approvalRequestId
                  ? [{ actionCode: '', approvalRequestId }]
                  : [];
        if (!targets.length) return;

        const authPayload =
            values.authenticationMethod === 'PASSWORD'
                ? {
                    authenticationMethod: values.authenticationMethod,
                    staffNumber: values.staffNumber,
                    password: values.password,
                }
                : {
                    authenticationMethod: values.authenticationMethod,
                    templateReference: values.templateReference,
                    deviceId: values.deviceId,
                };

        try {
            const tokens: Record<string, string> = {};
            const expiries: Record<string, string> = {};
            for (const target of targets) {
                const data = await approveMutation.mutateAsync({
                    approvalId: target.approvalRequestId,
                    ...authPayload,
                });
                if (data.success && data.data?.approvalToken) {
                    tokens[target.actionCode || `APPROVAL_${Object.keys(tokens).length + 1}`] =
                        data.data.approvalToken;
                    if (data.data.expiresAt) {
                        expiries[target.actionCode || `APPROVAL_${Object.keys(tokens).length}`] =
                            data.data.expiresAt;
                    }
                } else {
                    toast.error(data.message || 'Approval failed');
                    return;
                }
            }

            toast.success('Approval granted');
            const firstToken = Object.values(tokens)[0] || '';
            const firstExpiry = Object.values(expiries)[0] || undefined;
            if (onApproved) onApproved(firstToken, tokens, firstExpiry);
            form.reset();
            onClose();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || 'Internal Server Error!');
        }
    };

    const passwordAllowed = allowedMethods.includes('PASSWORD');
    const fingerprintAllowed = allowedMethods.includes('FINGERPRINT');

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[480px]">
                <DialogHeader>
                    <DialogTitle>Supervisor Approval Required</DialogTitle>
                    <DialogDescription>
                        {actionLabel ? `${actionLabel} requires supervisor approval.` : 'This action requires supervisor approval.'}
                        {(approverGroupName || scopeLabel) && (
                            <div className="mt-1 text-xs text-muted-foreground">
                                {approverGroupName && <div>Approver Group: {approverGroupName}</div>}
                                {scopeLabel && <div>Scope: {scopeLabel}</div>}
                            </div>
                        )}
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                        {passwordAllowed && fingerprintAllowed ? (
                            <div className="flex items-start gap-4">
                                <Label className="min-w-[160px] text-sm font-medium">Authentication Method</Label>
                                <div className="flex-1">
                                    <FormField
                                        control={form.control}
                                        name="authenticationMethod"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormControl>
                                                    <Select value={field.value} onValueChange={handleMethodChange}>
                                                        <SelectTrigger className="w-full">
                                                            <SelectValue placeholder="Select method" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectItem value="PASSWORD">Password</SelectItem>
                                                            <SelectItem value="FINGERPRINT">Fingerprint</SelectItem>
                                                        </SelectContent>
                                                    </Select>
                                                </FormControl>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>
                        ) : null}

                        {method === 'PASSWORD' ? (
                            <>
                                <div className="flex items-start gap-4">
                                    <Label className="min-w-[160px] text-sm font-medium">
                                        Staff Number <MandatoryField />
                                    </Label>
                                    <div className="flex-1">
                                        <FormField
                                            control={form.control}
                                            name="staffNumber"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormControl>
                                                        <Input placeholder="eg : SUP001" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="!-mt-1 !text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <Label className="min-w-[160px] text-sm font-medium">
                                        Password <MandatoryField />
                                    </Label>
                                    <div className="flex-1">
                                        <FormField
                                            control={form.control}
                                            name="password"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormControl>
                                                        <Input type="password" placeholder="Supervisor password" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="!-mt-1 !text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className="space-y-4">
                                <div className="flex items-start gap-4">
                                    <Label className="min-w-[160px] text-sm font-medium">
                                        Fingerprint <MandatoryField />
                                    </Label>
                                    <div className="flex-1 space-y-2">
                                        <Button
                                            type="button"
                                            variant={fingerprintStatus === 'scanned' ? 'default' : 'outline'}
                                            className={`w-full ${fingerprintStatus === 'scanned' ? 'bg-green-600 hover:bg-green-700' : ''}`}
                                            onClick={handleFingerprintScan}
                                            disabled={fingerprintStatus === 'scanning'}
                                        >
                                            {fingerprintStatus === 'scanning' ? (
                                                <>
                                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                    Place finger on reader...
                                                </>
                                            ) : fingerprintStatus === 'scanned' ? (
                                                <>
                                                    <Fingerprint className="mr-2 h-4 w-4" />
                                                    Fingerprint captured
                                                </>
                                            ) : (
                                                <>
                                                    <Fingerprint className="mr-2 h-4 w-4" />
                                                    Scan Fingerprint
                                                </>
                                            )}
                                        </Button>
                                        {fingerprintError && (
                                            <p className="text-xs text-red-500">{fingerprintError}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={approveMutation.isPending || (method === 'FINGERPRINT' && fingerprintStatus !== 'scanned')}
                            >
                                {approveMutation.isPending ? 'Approving...' : 'Approve'}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default ApprovalDialog;