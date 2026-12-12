import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, Search, UserPlus, X } from 'lucide-react';
import { toast } from 'sonner';
import { B2CCustomerDetails, useCreateB2CCustomer, useGetB2CCustomers } from '@/api-queries/b2c-customers';
import MandatoryField from '@/components/dynamic-form/mandatory-fields';

interface LoyaltyCustomerSelectionProps {
    /** Currently selected POS customer id, or empty for an anonymous sale. */
    value?: string;
    onChange: (customer: B2CCustomerDetails | null) => void;
    disabled?: boolean;
}

/**
 * Optional POS customer selection for a cash sale.
 *
 * An anonymous cash sale must stay possible, so this never blocks checkout. Selecting a
 * customer attaches the sale (and any loyalty card) to that customer; registering a new
 * customer only needs a name and a phone number.
 */
export default function LoyaltyCustomerSelection({ value, onChange, disabled }: LoyaltyCustomerSelectionProps) {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [selected, setSelected] = useState<B2CCustomerDetails | null>(null);
    const [registerOpen, setRegisterOpen] = useState(false);
    const [newName, setNewName] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newEmail, setNewEmail] = useState('');

    const customersQuery = useGetB2CCustomers(
        { limit: 25, offset: 0, status: 'ACTIVE', ...(appliedSearch ? { search: appliedSearch } : {}) },
        { enabled: open },
    );
    const createCustomer = useCreateB2CCustomer();

    const customers = customersQuery?.data?.data?.rows || [];

    // Keep the selected customer in sync with the parent value (for example after a reset).
    useEffect(() => {
        if (!value) {
            setSelected(null);
            return;
        }
        if (selected?.id === value) return;
        const found = customers.find((customer: B2CCustomerDetails) => customer.id === value);
        if (found) setSelected(found);
    }, [value, customers]);

    const searchResults = useMemo(() => {
        if (!appliedSearch) return customers;
        const needle = appliedSearch.toLowerCase();
        return customers.filter(
            (customer: B2CCustomerDetails) =>
                customer.name?.toLowerCase().includes(needle) || customer.phone?.toLowerCase().includes(needle),
        );
    }, [customers, appliedSearch]);

    const applySearch = () => {
        setAppliedSearch(search.trim());
        customersQuery.refetch();
    };

    const handleSelect = (customer: B2CCustomerDetails) => {
        setSelected(customer);
        onChange(customer);
        setOpen(false);
    };

    const handleClear = () => {
        setSelected(null);
        onChange(null);
    };

    const resetRegisterForm = () => {
        setNewName('');
        setNewPhone('');
        setNewEmail('');
    };

    const handleRegister = () => {
        if (!newName.trim()) return toast.error('Name is required');
        if (!newPhone.trim()) return toast.error('Phone is required');

        createCustomer.mutate(
            {
                name: newName.trim(),
                phone: newPhone.trim(),
                ...(newEmail.trim() ? { email: newEmail.trim() } : {}),
                status: 'ACTIVE',
            },
            {
                onSuccess: (data) => {
                    if (!data.success) {
                        toast.error(data.message || 'Customer registration failed');
                        return;
                    }
                    toast.success('Customer registered successfully');
                    resetRegisterForm();
                    setRegisterOpen(false);
                    if (data.data?.id) {
                        handleSelect(data.data);
                        return;
                    }
                    // The backend did not echo the new customer; search for it and let the
                    // cashier confirm rather than guessing an id.
                    setSearch(newPhone.trim());
                    setAppliedSearch(newPhone.trim());
                    customersQuery.refetch();
                },
                onError: (error: any) => toast.error(error?.response?.data?.message || 'Customer registration failed'),
            },
        );
    };

    return (
        <div className="flex items-center gap-2">
            {selected ? (
                <div className="flex items-center gap-2 rounded-md border bg-gray-50 px-2 py-1 text-sm">
                    <div className="max-w-[140px] min-w-0 leading-tight" title={`${selected.name} ${selected.phone ?? ''}`}>
                        <div className="truncate font-medium">{selected.name}</div>
                        <div className="truncate text-xs font-normal text-gray-500">{selected.phone}</div>
                    </div>
                    <Badge className="bg-green-100 text-green-700">Loyalty Customer</Badge>
                    <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-red-500 hover:text-red-700"
                        title="Clear loyalty customer"
                        onClick={handleClear}
                        disabled={disabled}
                    >
                        <X className="h-3 w-3" />
                    </Button>
                </div>
            ) : (
                <Button variant="outline" onClick={() => setOpen(true)} disabled={disabled} className="gap-2">
                    <Search className="h-4 w-4" />
                    Loyalty Customer
                </Button>
            )}

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="sm:max-w-[560px]">
                    <DialogHeader>
                        <DialogTitle>Select Loyalty Customer</DialogTitle>
                    </DialogHeader>

                    <div className="flex gap-2">
                        <Input
                            autoFocus
                            placeholder="Search by name or phone"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            onKeyDown={(event) => {
                                if (event.key === 'Enter') applySearch();
                            }}
                        />
                        <Button onClick={applySearch} disabled={customersQuery.isFetching}>
                            {customersQuery.isFetching ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <Search className="h-4 w-4" />
                            )}
                            <span className="ml-2">Search</span>
                        </Button>
                        <Button
                            variant="outline"
                            className="gap-1"
                            onClick={() => {
                                resetRegisterForm();
                                setRegisterOpen(true);
                            }}
                        >
                            <UserPlus className="h-4 w-4" />
                            New
                        </Button>
                    </div>

                    <div className="max-h-[320px] overflow-y-auto rounded-md border">
                        {customersQuery.isLoading ? (
                            <div className="flex items-center gap-2 p-4 text-sm text-gray-500">
                                <Loader2 className="h-4 w-4 animate-spin" /> Loading customers…
                            </div>
                        ) : searchResults.length ? (
                            searchResults.map((customer: B2CCustomerDetails) => (
                                <button
                                    key={customer.id}
                                    type="button"
                                    onClick={() => handleSelect(customer)}
                                    className="flex w-full items-center justify-between border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-blue-50"
                                >
                                    <div>
                                        <div className="font-medium">{customer.name}</div>
                                        <div className="text-xs text-gray-500">
                                            {customer.phone}
                                            {customer.email ? ` • ${customer.email}` : ''}
                                        </div>
                                    </div>
                                    <Badge className="bg-gray-100 text-gray-700">{customer.status}</Badge>
                                </button>
                            ))
                        ) : (
                            <div className="p-4 text-center text-sm text-gray-500">
                                No customer found. Register a new customer to continue.
                            </div>
                        )}
                    </div>

                    <p className="text-[11px] text-gray-500">
                        Customers are optional. An anonymous cash sale can still be completed without a customer.
                    </p>
                </DialogContent>
            </Dialog>

            <Dialog open={registerOpen} onOpenChange={setRegisterOpen}>
                <DialogContent className="sm:max-w-[460px]">
                    <DialogHeader>
                        <DialogTitle>Register Customer</DialogTitle>
                    </DialogHeader>

                    <div className="grid gap-3 py-2">
                        <div className="grid gap-2">
                            <Label>
                                Name <MandatoryField />
                            </Label>
                            <Input
                                placeholder="Customer name"
                                value={newName}
                                onChange={(event) => setNewName(event.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>
                                Phone <MandatoryField />
                            </Label>
                            <Input
                                placeholder="0712345678"
                                inputMode="tel"
                                value={newPhone}
                                onChange={(event) => setNewPhone(event.target.value)}
                            />
                        </div>
                        <div className="grid gap-2">
                            <Label>Email</Label>
                            <Input
                                type="email"
                                placeholder="Optional email"
                                value={newEmail}
                                onChange={(event) => setNewEmail(event.target.value)}
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => setRegisterOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleRegister} disabled={createCustomer.isPending}>
                            {createCustomer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Register
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
