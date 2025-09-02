import moment from 'moment-timezone';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Form, FormItem, FormField, FormControl, FormLabel } from '@/components/ui/form';

// APIs & Types
import {
    UserGroupPermissionCreateSchema,
    UserGroupPermissionUpdateSchema,
    userGroupPermissionCreateSchema,
    userGroupPermissionUpdateSchema,
    useCreateUserGroupPermission,
    useUpdateUserGroupPermission,
    useGetUserGroupPermissions,
    UserGroupModulesDetails,
} from '@/api-queries/user-groups/user-group-permissions';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { useAuthUser } from '@/stores/auth-user.store';
import { UserGroupDetails } from '@/api-queries/user-groups';
import { SYSTEM_PERMISSIONS } from '@/lib/constant';
import { Eye, Pencil, Shield, Trash2, Check } from 'lucide-react';
import clsx from 'clsx';
import { Card } from '@/components/ui/card';
import { JSX } from 'react';

interface UserGroupPermissionFormProps {
    open: boolean;
    onClose: () => void;
    selectedUserGroup: UserGroupDetails;
    module: UserGroupModulesDetails;
}

const UserGroupPermissionForm = ({ open, onClose, selectedUserGroup, module }: UserGroupPermissionFormProps) => {
    const createItemData = useCreateUserGroupPermission();
    const updateItemData = useUpdateUserGroupPermission();
    const companyId = useAuthUser((state) => state?.user?.companyId);
    const domainId = useAuthUser((state) => state?.user?.domainId);

    const { data } = useGetUserGroupPermissions({ companyUserGroupId: selectedUserGroup?.id, moduleId: module?.id });
    const userGroupPermissions = data?.data?.rows;
    const userGroupPermission = userGroupPermissions?.[0];
    const isUserGroupPermissionExist = userGroupPermissions?.length !== 0;

    const form = useForm<UserGroupPermissionCreateSchema | UserGroupPermissionUpdateSchema>({
        resolver: zodResolver(
            isUserGroupPermissionExist ? userGroupPermissionUpdateSchema : userGroupPermissionCreateSchema,
        ),
        defaultValues: {
            canAccess: userGroupPermission?.canAccess || false,
            canCreate: userGroupPermission?.canCreate || false,
            canUpdate: userGroupPermission?.canUpdate || false,
            canDelete: userGroupPermission?.canDelete || false,
            groupId: selectedUserGroup?.id!,
            moduleId: module?.id!,
            companyId: companyId!,
            domainId: domainId!,
            ...(isUserGroupPermissionExist
                ? {
                      id: userGroupPermission?.id,
                  }
                : {
                      timezone: moment.tz.guess(),
                  }),
        },
    });

    const { handleSubmit, control } = form;

    function onSubmit(values: UserGroupPermissionCreateSchema | UserGroupPermissionUpdateSchema) {
        if (isUserGroupPermissionExist) {
            if (!userGroupPermission?.id) return toast.error('User Group Permission Id is required');

            return updateItemData.mutate(values as UserGroupPermissionUpdateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('User Group Permission updated successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('User Group Permission updation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            });
        } else {
            const payload = {
                ...values,
                companyId,
                domainId,
                groupId: selectedUserGroup?.id,
                moduleId: module?.id,
            };

            createItemData.mutate(payload as UserGroupPermissionCreateSchema, {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('User Group Permission created successfully');
                        form.reset();
                        onClose();
                    } else {
                        toast.error('User Group Permission creation failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response.data.message || 'Internal Server Error!');
                },
            });
        }
    }

    function onOpenChange() {
        form.reset();
        onClose();
    }

    const permissionIcons: Record<string, JSX.Element> = {
        CREATE: <Shield className="h-5 w-5 text-green-600" />,
        READ: <Eye className="h-5 w-5 text-blue-600" />,
        UPDATE: <Pencil className="h-5 w-5 text-yellow-600" />,
        DELETE: <Trash2 className="h-5 w-5 text-red-600" />,
    };

    type SystemPermissionValue = (typeof SYSTEM_PERMISSIONS)[keyof typeof SYSTEM_PERMISSIONS];

    type SystemPermissionsType = {
        value: SystemPermissionValue;
        label: keyof typeof SYSTEM_PERMISSIONS;
    };

    const systemPermissions: SystemPermissionsType[] = [
        { value: SYSTEM_PERMISSIONS.CREATE, label: 'CREATE' },
        { value: SYSTEM_PERMISSIONS.READ, label: 'READ' },
        { value: SYSTEM_PERMISSIONS.UPDATE, label: 'UPDATE' },
        { value: SYSTEM_PERMISSIONS.DELETE, label: 'DELETE' },
    ];

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:min-w-[420px]">
                <DialogHeader>
                    <DialogTitle>
                        Permissions of {module?.name} for {selectedUserGroup?.name}
                    </DialogTitle>
                </DialogHeader>

                <Form {...form}>
                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
                        <div className="grid grid-cols-2 gap-4 py-4">
                            {systemPermissions.map((perm) => (
                                <FormField
                                    key={perm.value}
                                    control={control}
                                    name={perm.value}
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormControl>
                                                <Card
                                                    onClick={() => field.onChange(!field.value)}
                                                    className={clsx(
                                                        'flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-4 transition select-none',
                                                        field.value
                                                            ? 'border-green-700 bg-green-50 shadow-md'
                                                            : 'hover:border-gray-400',
                                                    )}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        {permissionIcons[perm.label]}
                                                        <FormLabel className="cursor-pointer font-medium">
                                                            {perm.label}
                                                        </FormLabel>
                                                        {field.value && <Check className="!h-5 !w-5 text-green-700" />}
                                                    </div>
                                                </Card>
                                            </FormControl>
                                        </FormItem>
                                    )}
                                />
                            ))}
                        </div>

                        <div className="flex justify-end gap-3">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Cancel
                            </Button>
                            <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                                Save Permissions
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};

export default UserGroupPermissionForm;
