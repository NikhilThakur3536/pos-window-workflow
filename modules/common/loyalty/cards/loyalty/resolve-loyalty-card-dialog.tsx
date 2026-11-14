import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Loader2, ScanLine, Search } from 'lucide-react';
import { toast } from 'sonner';
import moment from 'moment';
import {
    getUsableAssignment,
    getAssignmentHolderName,
    formatLoyaltyPoints,
    useResolveLoyaltyCard,
    type ResolvedLoyaltyCard,
} from '@/api-queries/loyalty/loyalty-cards';
import { describeMembershipRules } from '@/api-queries/loyalty/memberships';

interface ResolveLoyaltyCardDialogProps {
    open: boolean;
    onClose: () => void;
    initialValue?: string;
}

const formatDate = (value?: string | null) => (value ? moment(value).format('DD MMM YYYY') : 'No expiry');

/** Looks a card up by barcode or card number and shows everything a cashier needs. */
export default function ResolveLoyaltyCardDialog({ open, onClose, initialValue }: ResolveLoyaltyCardDialogProps) {
    const [value, setValue] = useState(initialValue || '');
    const { mutate, data, isPending, reset } = useResolveLoyaltyCard();

    useEffect(() => {
        if (!open) return;
        setValue(initialValue || '');
        reset();
    }, [open, initialValue]);

    const card: ResolvedLoyaltyCard | undefined = data?.data;
    const assignment = useMemo(() => getUsableAssignment(card), [card]);
    const membership = assignment?.membership;
    const holderName =
        getAssignmentHolderName(assignment) ||
        (assignment?.customerId ? 'Customer' : assignment?.debtorId ? 'Debtor' : '—');

    // Prefer the rule text the backend resolved for this assignment; fall back to
    // describing the membership when the assignment has no rule snapshot.
    const rulesText = useMemo(() => {
        const rules = assignment?.rules;
        if (rules && (rules.earnRule || rules.redeemRule)) {
            return [rules.earnRule, rules.redeemRule, rules.rounding].filter(Boolean).join(' ');
        }
        return describeMembershipRules(membership);
    }, [assignment?.rules, membership]);

    const handleResolve = () => {
        if (!value.trim()) return;
        // A scanned barcode and a manually typed card number go through the same endpoint;
        // try the barcode first, then fall back to the card number.
        mutate(
            { barcode: value.trim() },
            {
                onError: () => {
                    mutate(
                        { cardNumber: value.trim() },
                        {
                            onError: (error: any) =>
                                toast.error(error?.response?.data?.message || 'Loyalty card not found'),
                        },
                    );
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[600px]">
                <DialogHeader>
                    <DialogTitle>Scan / Resolve Loyalty Card</DialogTitle>
                </DialogHeader>

                <div className="flex gap-2">
                    <Input
                        autoFocus
                        placeholder="Scan barcode or enter card number"
                        value={value}
                        onChange={(event) => setValue(event.target.value)}
                        onKeyDown={(event) => {
                            if (event.key === 'Enter') handleResolve();
                        }}
                    />
                    <Button onClick={handleResolve} disabled={!value.trim() || isPending}>
                        {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
                        <span className="ml-2">Resolve</span>
                    </Button>
                </div>

                {card && (
                    <div className="space-y-3 rounded-md border p-3 text-sm">
                        <div className="flex items-start justify-between">
                            <div>
                                <div className="text-base font-semibold">{holderName}</div>
                                <div className="text-xs text-gray-500 capitalize">
                                    {assignment?.ownerType
                                        ? assignment.ownerType.toLowerCase()
                                        : assignment?.customerId
                                          ? 'Customer'
                                          : assignment?.debtorId
                                            ? 'Debtor'
                                            : 'Holder'}
                                </div>
                            </div>
                            <Badge
                                className={
                                    assignment?.usable && !assignment?.isExpired && !assignment?.isNotYetActive
                                        ? 'bg-green-100 text-green-700'
                                        : 'bg-red-100 text-red-700'
                                }
                            >
                                {assignment?.usable && !assignment?.isExpired && !assignment?.isNotYetActive
                                    ? 'Usable'
                                    : assignment?.isExpired
                                      ? 'Expired'
                                      : assignment?.isNotYetActive
                                        ? 'Not yet active'
                                        : 'Not usable'}
                            </Badge>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <span className="text-gray-500">Card: </span>
                                <span className="font-mono">{card.cardNumber}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Barcode: </span>
                                <span className="font-mono">{card.barcode}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Physical status: </span>
                                {card.status}
                            </div>
                            <div>
                                <span className="text-gray-500">Available points: </span>
                                <span className="font-semibold">{formatLoyaltyPoints(assignment?.availablePoints)}</span>
                            </div>
                            <div>
                                <span className="text-gray-500">Issued: </span>
                                {formatDate(assignment?.issueDate)}
                            </div>
                            <div>
                                <span className="text-gray-500">Expires: </span>
                                {formatDate(assignment?.expiryDate)}
                            </div>
                            <div className="col-span-2">
                                <span className="text-gray-500">Membership: </span>
                                {membership?.name} {membership?.code ? `(${membership.code})` : ''}
                            </div>
                            {rulesText && <div className="col-span-2 text-xs text-gray-600">{rulesText}</div>}
                        </div>

                        {(!assignment?.usable || assignment?.isExpired || assignment?.isNotYetActive) && (
                            <div className="rounded-md bg-red-50 p-2 text-xs text-red-700">
                                This card cannot be used for a sale. The physical card status alone is not enough: the
                                account, holder, membership and validity must also allow it.
                            </div>
                        )}

                        {!assignment && (
                            <div className="rounded-md bg-amber-50 p-2 text-xs text-amber-700">
                                This physical card has no loyalty assignment.
                            </div>
                        )}
                    </div>
                )}

                <p className="flex items-center gap-1 text-[11px] text-gray-500">
                    <ScanLine className="h-3 w-3" />A printed barcode may differ from the card number. Sales must use
                    the resolved card number.
                </p>
            </DialogContent>
        </Dialog>
    );
}
