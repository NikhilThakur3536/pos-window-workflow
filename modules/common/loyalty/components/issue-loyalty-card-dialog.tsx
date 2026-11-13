import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import SelectPopover from '@/components/select-popover';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';
import { Loader2 } from 'lucide-react';
import moment from 'moment-timezone';
import { toast } from 'sonner';

import { useGetB2CCustomers, B2CCustomerDetails } from '@/api-queries/b2c-customers';
import { useDebtorList } from '@/api-queries/debtor';
import { useGetMemberships, MembershipDetails, describeMembershipRules } from '@/api-queries/loyalty/memberships';
import {
    LoyaltyCardDetails,
    useGetEligibleLoyaltyCards,
    LoyaltyCardOwnerType,
} from '@/api-queries/loyalty/loyalty-cards';
import { useCreateCustomerLoyaltyCard } from '@/api-queries/loyalty/customer-cards';
import { useCreateDebtorLoyaltyCard } from '@/api-queries/loyalty/debtor-cards';
import { CompanyCreditor } from '@/types';

interface IssueLoyaltyCardDialogProps {
    open: boolean;
    onClose: () => void;
    /** When supplied, the holder type and holder are fixed (issue from a details screen). */
    ownerType?: LoyaltyCardOwnerType;
    holderId?: string;
    holderName?: string;
    onSuccess?: () => void;
}

/**
 * Issues an unissued physical card to a customer or debtor account.
 *
 * The holder, an ACTIVE membership and an eligible (unissued) card are all required. A new
 * account always starts at zero points; no points value is ever sent.
 */
export default function IssueLoyaltyCardDialog({
    open,
    onClose,
    ownerType,
    holderId,
    holderName,
    onSuccess,
}: IssueLoyaltyCardDialogProps) {
    const [holderType, setHolderType] = useState<LoyaltyCardOwnerType>(ownerType || 'CUSTOMER');
    const [selectedHolderId, setSelectedHolderId] = useState(holderId || '');
    const [membershipId, setMembershipId] = useState('');
    const [loyaltyCardId, setLoyaltyCardId] = useState('');
    const [issueDate, setIssueDate] = useState(moment().format('YYYY-MM-DDTHH:mm'));
    const [expiryDate, setExpiryDate] = useState('');

    const createCustomerCard = useCreateCustomerLoyaltyCard();
    const createDebtorCard = useCreateDebtorLoyaltyCard();
    const isPending = createCustomerCard.isPending || createDebtorCard.isPending;

    // Reset the transient selection whenever the dialog is reopened.
    useEffect(() => {
        if (!open) return;
        setHolderType(ownerType || 'CUSTOMER');
        setSelectedHolderId(holderId || '');
        setMembershipId('');
        setLoyaltyCardId('');
        setIssueDate(moment().format('YYYY-MM-DDTHH:mm'));
        setExpiryDate('');
    }, [open, ownerType, holderId]);

    const customers = useGetB2CCustomers(
        { limit: 100, search: '', status: 'ACTIVE' },
        { enabled: open && holderType === 'CUSTOMER' && !holderId },
    );
    const debtors = useDebtorList(
        { limit: 100, search: '', status: 'ACTIVE' },
        { enabled: open && holderType === 'DEBTOR' && !holderId },
    );
    const memberships = useGetMemberships({ limit: 100, status: 'ACTIVE' }, { enabled: open });
    const eligibleCards = useGetEligibleLoyaltyCards({ limit: 100, search: '' }, { enabled: open });

    const activeMemberships = useMemo(
        () => (memberships?.data?.data?.rows || []).filter((plan: MembershipDetails) => plan.status === 'ACTIVE'),
        [memberships?.data?.data?.rows],
    );
    const cardOptions = eligibleCards?.data?.data?.rows || [];

    const selectedMembership = activeMemberships.find((plan: MembershipDetails) => plan.id === membershipId);
    const selectedHolderName = holderId
        ? holderName
        : holderType === 'CUSTOMER'
          ? customers?.data?.data?.rows?.find((customer: B2CCustomerDetails) => customer.id === selectedHolderId)?.name
          : debtors?.data?.data?.rows?.find((debtor: CompanyCreditor) => debtor.id === selectedHolderId)?.name;

    const canSubmit = !!selectedHolderId && !!membershipId && !!loyaltyCardId && !!issueDate && !isPending;

    const handleSubmit = () => {
        if (!selectedHolderId) return toast.error('Select a holder');
        if (!membershipId) return toast.error('Select an active membership');
        if (!loyaltyCardId) return toast.error('Select an eligible card');

        const common = {
            membershipId,
            loyaltyCardId,
            issueDate: moment(issueDate).toISOString(),
            // Omit expiryDate for no expiry; null is only used to clear an existing one.
            ...(expiryDate ? { expiryDate: moment(expiryDate).endOf('day').toISOString() } : {}),
            status: 'ACTIVE' as const,
        };

        const mutation =
            holderType === 'CUSTOMER'
                ? createCustomerCard.mutate(
                      { ...common, customerId: selectedHolderId },
                      {
                          onSuccess: success,
                          onError: failure,
                      },
                  )
                : createDebtorCard.mutate(
                      { ...common, debtorId: selectedHolderId },
                      {
                          onSuccess: success,
                          onError: failure,
                      },
                  );

        return mutation;
    };

    const success = (data: { success: boolean; message?: string }) => {
        if (!data.success) {
            toast.error(data.message || 'Card issuance failed');
            return;
        }
        toast.success('Card issued successfully');
        onSuccess?.();
        onClose();
    };

    const failure = (error: any) => {
        toast.error(error?.response?.data?.message || 'Internal Server Error!');
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[620px]">
                <DialogHeader>
                    <DialogTitle>Issue Card</DialogTitle>
                </DialogHeader>

                <div className="grid gap-4 py-2">
                    <div className="grid gap-2">
                        <Label>
                            Holder type <MandatoryField />
                        </Label>
                        <Select
                            value={holderType}
                            onValueChange={(value) => {
                                setHolderType(value as LoyaltyCardOwnerType);
                                if (!holderId) setSelectedHolderId('');
                            }}
                            disabled={!!ownerType}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="CUSTOMER">Customer</SelectItem>
                                <SelectItem value="DEBTOR">Debtor</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Holder <MandatoryField />
                        </Label>
                        {holderId ? (
                            <div className="rounded-md border bg-gray-50 px-3 py-2 text-sm">
                                {selectedHolderName || holderName || 'Selected holder'}
                            </div>
                        ) : holderType === 'CUSTOMER' ? (
                            <SelectPopover
                                title="customer"
                                options={(customers?.data?.data?.rows || []).map((customer: B2CCustomerDetails) => ({
                                    label: `${customer.name} (${customer.phone})`,
                                    value: customer.id,
                                }))}
                                selectedValue={selectedHolderId}
                                onSelect={setSelectedHolderId}
                            />
                        ) : (
                            <SelectPopover
                                title="debtor"
                                options={(debtors?.data?.data?.rows || []).map((debtor: CompanyCreditor) => ({
                                    label: `${debtor.name}${debtor.accountNumber ? ` (${debtor.accountNumber})` : ''}`,
                                    value: debtor.id,
                                }))}
                                selectedValue={selectedHolderId}
                                onSelect={setSelectedHolderId}
                            />
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Membership <MandatoryField />
                        </Label>
                        <SelectPopover
                            title="membership"
                            options={activeMemberships.map((plan: MembershipDetails) => ({
                                label: `${plan.name} (${plan.code})`,
                                value: plan.id,
                            }))}
                            selectedValue={membershipId}
                            onSelect={setMembershipId}
                        />
                        {!activeMemberships.length && !memberships.isLoading && (
                            <p className="text-xs text-amber-600">
                                No active membership plan is available. Activate a plan before issuing a card.
                            </p>
                        )}
                        {selectedMembership && (
                            <p className="text-xs text-gray-500">{describeMembershipRules(selectedMembership)}</p>
                        )}
                    </div>

                    <div className="grid gap-2">
                        <Label>
                            Eligible card <MandatoryField />
                        </Label>
                        <SelectPopover
                            title="card"
                            options={cardOptions.map((card: LoyaltyCardDetails) => ({
                                label: `${card.name} (${card.cardNumber})`,
                                value: card.id,
                            }))}
                            selectedValue={loyaltyCardId}
                            onSelect={setLoyaltyCardId}
                        />
                        {!cardOptions.length && !eligibleCards.isLoading && (
                            <p className="text-xs text-amber-600">
                                No unissued active card is available. Create a physical card first.
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-2">
                            <Label>
                                Issue date <MandatoryField />
                            </Label>
                            <Input
                                type="datetime-local"
                                value={issueDate}
                                onChange={(event) => setIssueDate(event.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Expiry date</Label>
                            <Input
                                type="date"
                                value={expiryDate}
                                min={moment().format('YYYY-MM-DD')}
                                onChange={(event) => setExpiryDate(event.target.value)}
                            />
                            <p className="text-[11px] text-gray-500">Leave empty for no expiry.</p>
                        </div>
                    </div>

                    <p className="rounded-md bg-blue-50 p-3 text-xs text-blue-800">
                        New accounts start at zero points. Points are earned through sales and may only be corrected by
                        an authorised adjustment.
                    </p>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={isPending}>
                        Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={!canSubmit}>
                        {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Issue Card
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
