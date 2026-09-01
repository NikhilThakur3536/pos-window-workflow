'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageLoader } from '@/components/custom-components/PageLoader';
import {
    useGetSecurityActionsTree,
    useGetGroupActions,
    useUpdateGroupActions,
    type GroupActionPermissionItem,
    type GroupActionPermissionStatus,
} from '@/api-queries/security';
import { useGetUserGroups, type UserGroupDetails } from '@/api-queries/user-groups';
import SelectPopover from '@/components/select-popover';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Save } from 'lucide-react';

const GroupActions = () => {
    const [groupId, setGroupId] = useState<string>('');

    const { data: groupsRes, isLoading: groupsLoading } = useGetUserGroups({ limit: 1000 });
    const groups: UserGroupDetails[] = groupsRes?.data || [];

    const { data: actionsTreeRes, isLoading: actionsLoading } = useGetSecurityActionsTree();
    const actionsTree = actionsTreeRes?.data || [];

    const groupActionsQuery = useGetGroupActions(groupId || null);
    const groupActions: GroupActionPermissionItem[] = groupActionsQuery?.data?.data || [];

    const updateMutation = useUpdateGroupActions();

    const permissionMap = useMemo(() => {
        const map: Record<string, GroupActionPermissionItem> = {};
        for (const item of groupActions) {
            map[item.actionCode] = item;
        }
        return map;
    }, [groupActions]);

    const [localMap, setLocalMap] = useState<Record<string, GroupActionPermissionItem>>({});

    const effectiveMap = { ...permissionMap, ...localMap };

    const getEffective = (actionCode: string): GroupActionPermissionItem => {
        return (
            effectiveMap[actionCode] || {
                actionCode,
                canRequest: false,
                canExecute: false,
                canApprove: false,
                status: 'ACTIVE',
            }
        );
    };

    const toggle = (actionCode: string, field: 'canRequest' | 'canExecute' | 'canApprove' | 'status') => {
        if (!groupId) return;
        const current = { ...getEffective(actionCode) };

        if (field === 'status') {
            current.status = (current.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE') as GroupActionPermissionStatus;
        } else {
            current[field] = !current[field];
        }

        setLocalMap((prev) => ({ ...prev, [actionCode]: current }));
    };

    const handleSave = () => {
        if (!groupId) return;
        const permissions = Object.values(effectiveMap).map((item) => ({
            actionCode: item.actionCode,
            canRequest: Boolean(item.canRequest),
            canExecute: Boolean(item.canExecute),
            canApprove: Boolean(item.canApprove),
            status: item.status,
        }));

        updateMutation.mutate(
            { groupId, permissions },
            {
                onSuccess: (data) => {
                    if (data.success) {
                        toast.success('Group action permissions saved');
                        setLocalMap({});
                    } else {
                        toast.error(data.message || 'Save failed');
                    }
                },
                onError: (error) => {
                    // @ts-ignore
                    toast.error(error?.response?.data?.message || 'Internal Server Error!');
                },
            },
        );
    };

    const onGroupChange = (value: string) => {
        setGroupId(value);
        setLocalMap({});
    };

    const isLoading = groupsLoading || actionsLoading || groupActionsQuery.isLoading;

    return (
        <PageLoader isLoading={isLoading}>
            <div className="space-y-4 px-2">
                <div className="flex flex-wrap items-end justify-between gap-3">
                    <div className="min-w-[280px]">
                        <div className="mb-1 text-sm font-medium text-muted-foreground">Select Group</div>
                        <SelectPopover
                            title="Group"
                            onlyTitle="Select a group"
                            selectedValue={groupId}
                            options={groups.map((g) => ({ label: g.name, value: g.id }))}
                            onSelect={(value) => onGroupChange(String(value || ''))}
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                            Level {groups.find((g) => g.id === groupId)?.approvalLevel ?? 0} •{' '}
                            {groups.find((g) => g.id === groupId)?.canSupervisorLogin ? 'Supervisor login enabled' : 'Not a supervisor group'}
                        </span>
                        <Button
                            className="bg-blue-600 hover:bg-blue-700"
                            disabled={!groupId || updateMutation.isPending}
                            onClick={handleSave}
                        >
                            <Save className="mr-1 h-4 w-4" /> Save
                        </Button>
                    </div>
                </div>

                {!groupId ? (
                    <Card>
                        <CardContent className="py-10 text-center text-sm text-muted-foreground">
                            Select a group to configure action permissions.
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-sm">Group Action Permissions</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {actionsTree?.length ? (
                                <ActionTree
                                    nodes={actionsTree}
                                    getEffective={getEffective}
                                    onToggle={toggle}
                                />
                            ) : (
                                <div className="text-muted-foreground py-6 text-center text-sm">
                                    No actions found.
                                </div>
                            )}
                        </CardContent>
                    </Card>
                )}
            </div>
        </PageLoader>
    );
};

interface ActionTreeProps {
    nodes: Array<{
        actionCode?: string;
        name?: string;
        description?: string;
        children?: ActionTreeProps['nodes'];
    }>;
    getEffective: (actionCode: string) => GroupActionPermissionItem;
    onToggle: (actionCode: string, field: 'canRequest' | 'canExecute' | 'canApprove' | 'status') => void;
}

const ActionTree = ({ nodes, getEffective, onToggle }: ActionTreeProps) => {
    return (
        <div className="space-y-3">
            {nodes.map((node, idx) => {
                const children = node.children || [];
                const hasChildren = children.length > 0;

                if (!hasChildren && node.actionCode) {
                    return <ActionRow key={node.actionCode} node={node} getEffective={getEffective} onToggle={onToggle} />;
                }

                return (
                    <div key={idx} className="rounded-md border">
                        <div className="bg-muted/40 px-3 py-2 text-sm font-semibold">{node.name}</div>
                        <div className="space-y-1 p-2">
                            {children.map((child) =>
                                child.children && child.children.length ? (
                                    <ActionTree
                                        key={child.name}
                                        nodes={[child]}
                                        getEffective={getEffective}
                                        onToggle={onToggle}
                                    />
                                ) : (
                                    <ActionRow key={child.actionCode} node={child} getEffective={getEffective} onToggle={onToggle} />
                                ),
                            )}
                        </div>
                    </div>
                );
            })}
        </div>
    );
};

const ActionRow = ({
    node,
    getEffective,
    onToggle,
}: {
    node: { actionCode?: string; name?: string; description?: string };
    getEffective: (actionCode: string) => GroupActionPermissionItem;
    onToggle: (actionCode: string, field: 'canRequest' | 'canExecute' | 'canApprove' | 'status') => void;
}) => {
    const actionCode = node.actionCode as string;
    const perm = getEffective(actionCode);

    const Cell = ({ label, field }: { label: string; field: 'canRequest' | 'canExecute' | 'canApprove' }) => (
        <div className="flex items-center gap-2">
            <Checkbox checked={Boolean(perm[field])} onCheckedChange={() => onToggle(actionCode, field)} />
            <span className="text-xs text-muted-foreground">{label}</span>
        </div>
    );

    return (
        <div className="grid grid-cols-[2fr_1fr_1fr_1fr_auto] items-center gap-2 rounded-md border px-3 py-2 hover:bg-muted/30">
            <div>
                <div className="text-sm font-medium">{node.name}</div>
                <div className="font-mono text-xs text-muted-foreground">{actionCode}</div>
            </div>
            <Cell label="Request" field="canRequest" />
            <Cell label="Execute" field="canExecute" />
            <Cell label="Approve" field="canApprove" />
            <Button
                size="sm"
                variant={perm.status === 'ACTIVE' ? 'default' : 'outline'}
                className="h-7 text-xs"
                onClick={() => onToggle(actionCode, 'status')}
            >
                {perm.status}
            </Button>
        </div>
    );
};

export default GroupActions;
