import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Check, X } from 'lucide-react';
import type { UserGroupDetails } from '@/api-queries/user-groups';
import { isGroupNotFoundError } from '@/api-queries/user-groups';
import {
    useGetUserGroupModules,
    useGetUserGroupPermissions,
    type UserGroupModulesDetails,
} from '@/api-queries/user-groups/user-group-permissions';
import { useGetEffectivePermissions } from '@/api-queries/security';
import { PageLoader } from '@/components/custom-components/PageLoader';
import ModuleChildrenNode, { type Crud } from './ModuleChildrenNode';
import { SYSTEM_PERMISSIONS } from '@/lib/constant';
import UserGroupPermissionDialog from './user-group-setting-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { apiUrls } from '@/api-queries';
import { getApiKey } from '@/utils/helpers';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface UserGroupSettingsProps {
    selectedUserGroup: UserGroupDetails;
    onSettingsClose: () => void;
}

const EffectiveFlag = ({ allowed }: { allowed: boolean }) => (
    <div className="flex items-center justify-center">
        {allowed ? (
            <Check size={16} className="text-green-600" aria-label="Allowed" />
        ) : (
            <X size={16} className="text-red-500" aria-label="Not allowed" />
        )}
    </div>
);

const UserGroupSettings = ({ selectedUserGroup, onSettingsClose }: UserGroupSettingsProps) => {
    const queryClient = useQueryClient();

    // Step 2: module permissions for the selected group (master group id).
    const permissionsQuery = useGetUserGroupPermissions({ companyUserGroupId: selectedUserGroup?.id });
    const userGroupPermissionsRows = permissionsQuery.data?.data?.rows;

    const { data: userGroupModulesRes, isLoading } = useGetUserGroupModules();
    const userGroupModules: UserGroupModulesDetails[] = userGroupModulesRes?.data || [];

    // Step 3: effective security action permissions for the selected group.
    const effectivePermissionsQuery = useGetEffectivePermissions(selectedUserGroup?.id ?? null);
    const effectivePermissions = effectivePermissionsQuery.data?.data || [];

    // If the group is not found for the selected company, clear the selection and
    // reload the group list. The same id is never retried under another company.
    useEffect(() => {
        if (isGroupNotFoundError(permissionsQuery.error) || isGroupNotFoundError(effectivePermissionsQuery.error)) {
            onSettingsClose();
            queryClient.invalidateQueries({ queryKey: [getApiKey(apiUrls.userGroups)] });
        }
    }, [permissionsQuery.error, effectivePermissionsQuery.error, onSettingsClose, queryClient]);

    const hasPermission = (moduleId: string, action: Crud) => {
        if (!userGroupPermissionsRows) return false;

        for (let i = 0; i < userGroupPermissionsRows.length; i++) {
            const row = userGroupPermissionsRows[i];
            if (String(row.moduleId) === String(moduleId)) {
                const key = action as (typeof SYSTEM_PERMISSIONS)[keyof typeof SYSTEM_PERMISSIONS];
                return Boolean((row as any)[key]);
            }
        }
        return false;
    };

    const [expandedIds, setExpandedIds] = useState<string[]>([]);

    const toggle = (id: string) => {
        const newExpanded = [...expandedIds];
        const index = newExpanded.indexOf(id);
        if (index > -1) {
            newExpanded.splice(index, 1);
        } else {
            newExpanded.push(id);
        }
        setExpandedIds(newExpanded);
    };

    const [selectedModule, setSelectedModule] = useState<UserGroupModulesDetails | null>(null);
    const [open, setOpen] = useState(false);

    const onOpenSettings = (module: UserGroupModulesDetails) => {
        setSelectedModule(module);
        setOpen(true);
    };

    const onClose = () => {
        setSelectedModule(null);
        setOpen(false);
    };

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 px-2">
                <div className="flex items-center justify-between">
                    <h1 className="my-2 text-2xl text-balance">Setup Permissions for {selectedUserGroup?.name}</h1>

                    <Button className="d-flex items-center gap-2" variant="secondary" onClick={onSettingsClose}>
                        <ArrowLeft /> Back
                    </Button>
                </div>

                <div className="rounded-md border">
                    <div
                        className="bg-muted/60 text-muted-foreground grid grid-cols-[50vw_repeat(6,auto)] items-center gap-x-2 px-2 py-2 text-xs font-semibold"
                        role="row"
                    >
                        <div>Module</div>

                        <div className="text-center">Settings</div>

                        <div className="text-center">CREATE</div>
                        <div className="text-center">READ</div>
                        <div className="text-center">UPDATE</div>
                        <div className="text-center">DELETE</div>
                        <div className="text-center">MENU</div>
                    </div>

                    <div role="rowgroup">
                        {userGroupModules?.length ? (
                            userGroupModules.map((root) => (
                                <ModuleChildrenNode
                                    key={root.id}
                                    node={root}
                                    depth={0}
                                    expandedIds={expandedIds}
                                    toggle={toggle}
                                    hasPermission={hasPermission}
                                    onOpenSettings={onOpenSettings}
                                    selectedId={selectedModule?.id ?? null}
                                />
                            ))
                        ) : (
                            <div className="text-muted-foreground px-3 py-6 text-center text-sm">No modules found.</div>
                        )}
                    </div>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm">Effective Security Action Permissions</CardTitle>
                        <p className="text-muted-foreground text-xs">
                            Read-only view of the action rights this group resolves to. Configure them from Security →
                            Group Action Permissions.
                        </p>
                    </CardHeader>
                    <CardContent>
                        {effectivePermissionsQuery.isLoading ? (
                            <div className="text-muted-foreground py-4 text-center text-sm">
                                Loading effective permissions…
                            </div>
                        ) : effectivePermissionsQuery.error ? (
                            <div className="py-4 text-center text-sm text-red-600">
                                Could not load effective action permissions.
                            </div>
                        ) : effectivePermissions.length ? (
                            <div className="rounded-md border">
                                <div
                                    role="row"
                                    className="bg-muted/60 text-muted-foreground grid grid-cols-[2fr_repeat(3,1fr)] items-center gap-x-2 px-3 py-2 text-xs font-semibold"
                                >
                                    <div>Action</div>
                                    <div className="text-center">REQUEST</div>
                                    <div className="text-center">EXECUTE</div>
                                    <div className="text-center">APPROVE</div>
                                </div>
                                <div role="rowgroup">
                                    {effectivePermissions.map((permission) => (
                                        <div
                                            key={permission.actionCode}
                                            role="row"
                                            className="grid grid-cols-[2fr_repeat(3,1fr)] items-center gap-x-2 border-t px-3 py-2"
                                        >
                                            <div className="font-mono text-xs">{permission.actionCode}</div>
                                            <EffectiveFlag allowed={permission.canRequest} />
                                            <EffectiveFlag allowed={permission.canExecute} />
                                            <EffectiveFlag allowed={permission.canApprove} />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="text-muted-foreground py-4 text-center text-sm">
                                No action permissions configured.
                            </div>
                        )}
                    </CardContent>
                </Card>

                {selectedModule && selectedUserGroup && (
                    <UserGroupPermissionDialog
                        open={open}
                        onClose={onClose}
                        module={selectedModule}
                        selectedUserGroup={selectedUserGroup}
                        key={selectedModule?.id}
                    />
                )}
            </div>
        </PageLoader>
    );
};

export default UserGroupSettings;
