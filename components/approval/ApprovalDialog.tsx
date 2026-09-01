'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { useApproveApproval, type AuthMethod } from '@/api-queries/security';
import { toast } from 'sonner';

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
                    message: 'Biometric template reference is required',
                });
            }
            if (!data.deviceId || !data.deviceId.trim()) {
                ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['deviceId'], message: 'Device id is required' });
            }
        }
    });

type ApprovalFormValues = z.infer<typeof approvalFormSchema>;

export interface ApprovalDialogProps {
    open: boolean;
    onClose: () => void;
    approvalRequestId?: string;
    allowedMethods?: AuthMethod[];
    actionLabel?: string;
    onApproved?: (approvalToken: string) => void;
}

const ApprovalDialog = ({
    open,
    onClose,
    approvalRequestId,
    allowedMethods = ['PASSWORD', 'FINGERPRINT'],
    actionLabel,
    onApproved,
}: ApprovalDialogProps) => {
    const [method, setMethod] = useState<AuthMethod>('PASSWORD');

    const approveMutation = useApproveApproval();

    useEffect(() => {
        if (open) {
            const available = allowedMethods && allowedMethods.length ? allowedMethods : (['PASSWORD', 'FINGERPRINT'] as AuthMethod[]);
            setMethod(available[0] === 'FINGERPRINT' ? 'FINGERPRINT' : 'PASSWORD');
            form.reset({ authenticationMethod: available[0] === 'FINGERPRINT' ? 'FINGERPRINT' : 'PASSWORD' });
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, allowedMethods]);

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
    };

    const onSubmit = (values: ApprovalFormValues) => {
        if (!approvalRequestId) return;
        approveMutation.mutate(
            {
                approvalId: approvalRequestId,
                authenticationMethod: values.authenticationMethod,
                ...(values.authenticationMethod === 'PASSWORD'
                    ? { staffNumber: values.staffNumber, password: values.password }
                    : { templateReference: values.templateReference, deviceId: values.deviceId }),
            },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Approval granted');
                        const token = data.data?.approvalToken;
                        if (token && onApproved) onApproved(token);
                        form.reset();
                        onClose();
                    } else {
                        toast.error(data.message || 'Approval failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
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
                            <>
                                <div className="flex items-start gap-4">
                                    <Label className="min-w-[160px] text-sm font-medium">
                                        Template Reference <MandatoryField />
                                    </Label>
                                    <div className="flex-1">
                                        <FormField
                                            control={form.control}
                                            name="templateReference"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormControl>
                                                        <Input placeholder="Registered biometric device reference" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="!-mt-1 !text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>

                                <div className="flex items-start gap-4">
                                    <Label className="min-w-[160px] text-sm font-medium">
                                        Device ID <MandatoryField />
                                    </Label>
                                    <div className="flex-1">
                                        <FormField
                                            control={form.control}
                                            name="deviceId"
                                            render={({ field }) => (
                                                <FormItem>
                                                    <FormControl>
                                                        <Input placeholder="Device id" {...field} />
                                                    </FormControl>
                                                    <FormMessage className="!-mt-1 !text-xs" />
                                                </FormItem>
                                            )}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                className="bg-blue-600 hover:bg-blue-700"
                                disabled={approveMutation.isPending}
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
