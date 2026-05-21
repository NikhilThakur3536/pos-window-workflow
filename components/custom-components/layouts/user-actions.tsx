import React, { useState } from 'react';
import { useAuthUser } from '@/stores/auth-user.store';
import { AUTH_TOKEN_KEY } from '@/lib/constant';
import ConfirmDialog from '@/components/confirm-dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ArrowLeftRight, Laptop, LogOut } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { CompanySelection } from './company-selection';
import { Company } from '@/api-queries/company-details';
import { clearDB } from '@/offline/db';
import { GetTerminalId } from '@/components/system-settings/terminal-id';

const UserActions = () => {
    const [logoutConfirmModal, setLogoutConfirmModal] = useState(false);
    const authStore = useAuthUser();
    const userDetails = useAuthUser((state) => state.user);
    const company = useAuthUser((state) => state.company);
    const isAdmin = userDetails?.companyUserGroups?.[0]?.group?.name?.toLowerCase() === 'admin';

    const [isDialogOpen, setIsDialogOpen] = useState(false);

    const handleSelectedCompany = (company: Company) => {
        if (company) {
            authStore.setCompany(company);
            window.location.reload();
        }
    };

    function handleLogout() {
        clearDB();
        localStorage.removeItem(AUTH_TOKEN_KEY);
        authStore.logout();
        window.location.reload();
    }

    const firstLetter = userDetails?.firstName?.charAt(0)?.toUpperCase() || 'A';
    console.log('User Details:', userDetails?.firstName, userDetails?.surname || '');

    const [showTerminalId, setShowTerminalId] = useState(false);

    return (
        <>
            <Popover>
                <PopoverTrigger asChild>
                    <div className="flex cursor-pointer items-center gap-3 rounded-full border bg-white px-3 py-1.5 shadow-sm transition-all hover:bg-gray-50">
                        {/* Avatar */}
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-green-300 font-bold text-green-900">
                            {firstLetter}
                        </div>

                        {/* User + Company */}
                        <div className="flex flex-col leading-tight">
                            <span className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                                {userDetails?.firstName} {userDetails?.surname || ''}
                            </span>

                            <span className="max-w-[140px] truncate text-xs text-gray-500">
                                {company?.companyName || 'No Company'}
                            </span>
                        </div>
                    </div>
                </PopoverTrigger>

                <PopoverContent className="w-72 p-4">
                    <div className="space-y-4">
                        <div className="text-lg font-semibold">Hi {userDetails?.firstName || 'User'} 👋</div>

                        <Separator />

                        {company && (
                            <div className="space-y-1 text-sm">
                                <p>
                                    <span className="font-medium">Company:</span> {company.companyName}
                                </p>
                                <p>
                                    <span className="font-medium">CIN:</span> {company.companyIdentificationNumber}
                                </p>
                                <p>
                                    <span className="font-medium">Email:</span> {company.emailAddress}
                                </p>
                            </div>
                        )}

                        <Separator />

                        <div className="flex flex-col gap-2">
                            <Button className="w-full" variant="secondary" onClick={() => setShowTerminalId(true)}>
                                Get Terminal ID
                                <Laptop />
                            </Button>

                            {isAdmin && (
                                <Button className="w-full" onClick={() => setIsDialogOpen(true)}>
                                    Switch Company
                                    <ArrowLeftRight />
                                </Button>
                            )}

                            <Button
                                variant="destructive"
                                className="w-full"
                                onClick={() => setLogoutConfirmModal(true)}
                            >
                                Logout
                                <LogOut />
                            </Button>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>

            {showTerminalId && <GetTerminalId isOpen={showTerminalId} onClose={() => setShowTerminalId(false)} />}

            {isDialogOpen && (
                <CompanySelection
                    isOpen={isDialogOpen}
                    onClose={() => setIsDialogOpen(false)}
                    onSelectCompany={handleSelectedCompany}
                />
            )}

            {logoutConfirmModal && (
                <ConfirmDialog
                    open={logoutConfirmModal}
                    setOpen={setLogoutConfirmModal}
                    description="Are you sure you want to logout? You have to login again."
                    onConfirm={handleLogout}
                    confirmBtnTitle="Logout"
                    variant="destructive"
                />
            )}
        </>
    );
};

export default UserActions;
