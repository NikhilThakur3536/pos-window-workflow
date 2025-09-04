import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

// APIs & Types
import { useGetUserGroupPermissions, UserGroupModulesDetails } from '@/api-queries/user-groups/user-group-permissions';
import { UserGroupDetails } from '@/api-queries/user-groups';
import UserGroupSettings from '.';
import UserGroupPermissionForm from './user-group-setting-form';

interface UserGroupPermissionDialogProps {
    open: boolean;
    onClose: () => void;
    selectedUserGroup: UserGroupDetails;
    module: UserGroupModulesDetails;
}

const UserGroupPermissionDialog = ({ open, onClose, selectedUserGroup, module }: UserGroupPermissionDialogProps) => {
    const { data } = useGetUserGroupPermissions({ companyUserGroupId: selectedUserGroup?.id, moduleId: module?.id });
    const userGroupPermissions = data?.data?.rows;

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:min-w-[420px]">
                <DialogHeader>
                    <DialogTitle>
                        Permissions of {module?.name} for {selectedUserGroup?.name}
                    </DialogTitle>
                </DialogHeader>

                {userGroupPermissions && selectedUserGroup && module && (
                    <UserGroupPermissionForm
                        onClose={onClose}
                        module={module}
                        selectedUserGroup={selectedUserGroup}
                        userGroupPermissions={userGroupPermissions}
                    />
                )}
            </DialogContent>
        </Dialog>
    );
};

export default UserGroupPermissionDialog;
