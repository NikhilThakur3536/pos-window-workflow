import moment from 'moment-timezone';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// APIs & Types
import {
    UserTillDetails,
    UserTillCreateSchema,
    userTillCreateSchema,
} from '@/api-queries/user/user-tills';
import { zodResolverCoerced as zodResolver } from '@/utils/zod-coerced';
import { toast } from 'sonner';
import {
    createTillAssignment,
    CreateTillAssignmentInput,
    TillDetails,
    useGetEligibleTillUsers,
    useGetTills,
} from '@/api-queries/masters/tills';
import { AxiosError } from 'axios';
import { apiUrls } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface UserTillFormProps {
    open: boolean;
    onClose: () => void;
    editData: UserTillDetails | null;
    userId: string;
    userType: string;
    companyDebtorId?: string;
    canManageAssignments: boolean;
}

const UserTillForm = ({
    open,
    editData,
    onClose,
    userId,
    userType,
    companyDebtorId,
    canManageAssignments,
}: UserTillFormProps) => {
    const tillsList = useGetTills({ scope: 'ALL' })?.data?.data?.rows;

    const isStoreCashier = userType === 'COMPANY-DEBTOR-USER';

    // Store cashiers may only be assigned a store till mapped to their own
    // companyDebtorId. Company/other cashiers may only be assigned company tills.
    const assignableTills = (tillsList || []).filter((till: TillDetails) =>
        isStoreCashier ? till.companyDebtorId === companyDebtorId : !till.companyDebtorId,
    );

    const queryClient = useQueryClient();
    const [reason, setReason] = useState('');
    const [confirmOpen, setConfirmOpen] = useState(false);

    const isEditing = !!editData;

    // Assignment and reassignment both go through tillAssign/create. The API never
    // accepts a userId/tillId change through tillAssign/update, and calling create
    // with the same till/user pair is safe: the backend returns the existing active
    // assignment instead of creating a duplicate.
    const form = useForm<UserTillCreateSchema>({
        resolver: zodResolver(userTillCreateSchema),
        defaultValues: {
            tillId: editData?.tillId || '',
            userId,
            timezone: moment.tz.guess(),
        },
    });

    const { handleSubmit, control, formState, watch } = form;
    const selectedTillId = watch('tillId');
    const eligibleQuery = useGetEligibleTillUsers({ tillId: selectedTillId, limit: 25, offset: 0 });
    const selectedTill = assignableTills.find((till: TillDetails) => till.id === selectedTillId);
    const selectedUser = eligibleQuery.data?.data.rows.find((eligibleUser) => eligibleUser.id === userId);
    const tillAssignments = selectedTill?.assignments || [];
    const canChangeAssignment = tillAssignments.length
        ? selectedTill?.actions?.canReassign
        : selectedTill?.actions?.canAssign;
    const needsConfirmation = tillAssignments.length > 0 || !!selectedUser?.requiresReassignment;
    const hasOpenShift = selectedTill?.availability === 'IN_USE' || (selectedTill?.openShifts?.length || 0) > 0;
    const assignmentMutation = useMutation({
        mutationFn: createTillAssignment,
        onSuccess: async (response) => {
            if (!response.success) {
                toast.error(response.message || 'Till assignment failed.');
                return;
            }
            toast.success(isEditing ? 'Till assignment updated.' : 'Till assigned successfully.');
            await Promise.all([
                queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userTills)] }),
                queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.masters.tills)] }),
                queryClient.invalidateQueries({ queryKey: ['eligible-till-users'] }),
            ]);
            form.reset();
            setReason('');
            setConfirmOpen(false);
            onClose();
        },
        onError: async (error) => {
            const axiosError = error as AxiosError<{ message?: string; code?: string }>;
            const message = axiosError.response?.data?.message || 'Till assignment failed.';
            const code = axiosError.response?.data?.code;
            if (code === 'TILL_ASSIGNMENT_CHANGED') {
                await Promise.all([
                    queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userTills)] }),
                    queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.masters.tills)] }),
                    queryClient.invalidateQueries({ queryKey: ['eligible-till-users'] }),
                ]);
                toast.error(message, { description: 'Assignments were refreshed. Review and confirm again.' });
                setConfirmOpen(false);
                void eligibleQuery.refetch();
                return;
            }
            if (code === 'TILL_IN_USE') {
                toast.error(message, { description: 'Cash-up and cashier handover must finish first.' });
                return;
            }
            if (code === 'TILL_ASSIGNMENT_CONFLICT') {
                toast.error(message, { description: 'Resolve the conflicting assignments explicitly first.' });
                return;
            }
            if (code === 'TILL_ROSTER_ACTIVE') {
                toast.error(message, { description: 'Update the standing assignment in Staff Roster first.' });
                return;
            }
            toast.error(message);
        },
    });

    function onSubmit(values: UserTillCreateSchema) {
        if (!canManageAssignments || !canChangeAssignment) {
            toast.error('The current permissions do not allow this till assignment change.');
            return;
        }
        if (!selectedTill || !selectedUser) {
            toast.error('This cashier is not available for the selected till.');
            return;
        }
        if (!selectedUser.canAssign) {
            toast.error(selectedUser.reason || 'This cashier cannot be assigned to the selected till.');
            return;
        }
        if (!reason.trim()) {
            toast.error('Enter a reason for this assignment.');
            return;
        }
        if (tillAssignments.length > 1 || (selectedUser.assignments?.length || 0) > 1) {
            toast.error('Conflicting assignments must be resolved explicitly before reassigning.');
            return;
        }
        if ((selectedTill.assignmentCount || tillAssignments.length) > 0 && !tillAssignments[0]?.id) {
            toast.error('The current till assignment could not be verified. Refresh and confirm again.');
            return;
        }
        if (
            (selectedUser.assignments?.length || selectedUser.requiresReassignment) &&
            !selectedUser.expectedUserAssignmentId
        ) {
            toast.error('The current cashier assignment could not be verified. Refresh and confirm again.');
            void eligibleQuery.refetch();
            return;
        }
        if (hasOpenShift) {
            toast.error('Cash-up and cashier handover must finish before reassignment.');
            return;
        }
        if (needsConfirmation) {
            setConfirmOpen(true);
            return;
        }
        saveAssignment(values);
    }

    function saveAssignment(values: UserTillCreateSchema) {
        const payload: CreateTillAssignmentInput = {
            tillId: values.tillId,
            userId,
            expectedAssignmentId: tillAssignments.length === 1 ? tillAssignments[0].id : null,
            expectedUserAssignmentId: selectedUser?.expectedUserAssignmentId ?? null,
            reason: reason.trim(),
        };
        assignmentMutation.mutate(payload);
    }

    function onOpenChange() {
        form.reset();
        setReason('');
        setConfirmOpen(false);
        onClose();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[540px]">
                <DialogHeader>
                    <DialogTitle>{isEditing ? 'Reassign Till' : 'Assign New Till'}</DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="flex-1">
                            <FormField
                                control={control}
                                name="tillId"
                                render={({ field }) => (
                                    <FormItem className="flex-grow">
                                        <FormControl>
                                            <Select onValueChange={field.onChange} value={field.value}>
                                                <SelectTrigger className="border-input !h-10 rounded-md border bg-white px-2 py-1">
                                                    <SelectValue placeholder="Assign a till" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {assignableTills.map((data: TillDetails) => (
                                                        <SelectItem key={data.id} value={data.id}>
                                                            {data.name} ({data.tillNumber})
                                                        </SelectItem>
                                                    ))}
                                    {assignableTills.length === 0 && (
                                        <div className="px-2 py-2 text-xs text-muted-foreground">
                                            {isStoreCashier
                                                ? 'No store till exists for this cashier\'s store.'
                                                : 'No company till exists.'}
                                        </div>
                                    )}
                                </SelectContent>
                            </Select>
                        </FormControl>
                        <FormMessage className="!-mt-2 !text-xs" />
                    </FormItem>
                )}
            />
            {isEditing && (
                <p className="text-xs text-muted-foreground">
                    Reassigning moves this cashier to the selected till. The current assignment is only replaced
                    once the new till has no open cashier session.
                </p>
            )}
            {selectedUser?.reason && (
                <p className={`text-xs ${selectedUser.canAssign ? 'text-muted-foreground' : 'text-destructive'}`}>
                    {selectedUser.reason}
                </p>
            )}
            <div className="space-y-2">
                <Label htmlFor="profile-till-assignment-reason">Reason (required)</Label>
                <Textarea
                    id="profile-till-assignment-reason"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    maxLength={500}
                    placeholder="Why is this cashier being assigned?"
                />
            </div>
        </div>

        <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
                Cancel
            </Button>
            <Button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700"
                disabled={
                    assignmentMutation.isPending ||
                    formState.isSubmitting ||
                    !canManageAssignments ||
                    !canChangeAssignment ||
                    !selectedUser?.canAssign ||
                    hasOpenShift
                }
            >
                {assignmentMutation.isPending
                    ? 'Saving...'
                    : isEditing
                      ? 'Reassign Till'
                      : 'Assign Till'}
            </Button>
        </div>
    </form>

                </Form>
                <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                    <DialogContent className="sm:max-w-[480px]">
                        <DialogHeader>
                            <DialogTitle>Confirm assignment replacement</DialogTitle>
                        </DialogHeader>
                        <p className="text-sm">
                            {selectedTill && tillAssignments[0]?.user
                                ? `${selectedTill.name} is assigned to ${tillAssignments[0].user.firstName || ''} ${tillAssignments[0].user.surname || ''}. `
                                : ''}
                            {selectedUser?.assignments?.[0]?.till?.name
                                ? `${selectedUser.firstName} ${selectedUser.surname} is currently assigned to ${selectedUser.assignments[0].till.name}. `
                                : ''}
                            Replace these assignments?
                        </p>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setConfirmOpen(false)}>
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={assignmentMutation.isPending || hasOpenShift}
                                onClick={() => saveAssignment(form.getValues())}
                            >
                                Confirm Replacement
                            </Button>
                        </div>
                    </DialogContent>
                </Dialog>
            </DialogContent>
        </Dialog>
    );
};

export default UserTillForm;
