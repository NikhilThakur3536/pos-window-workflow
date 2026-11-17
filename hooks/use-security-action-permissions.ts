'use client';

import { useMemo } from 'react';
import { useGetEffectivePermissions, type EffectivePermission } from '@/api-queries/security';
import { useCurrentUserGroupId } from '@/api-queries/user-groups';

/**
 * Reads the action-level permissions granted to the logged-in user's group.
 *
 * Action rights (e.g. INVOICE_CHECK_APPROVE) are configured separately from the
 * module menu rights, so a Goods Checker who may open and record a check does not
 * automatically receive Approve/Post. When the action permission payload is
 * available it is the only source of truth; the optional `fallback` is used only
 * when the payload cannot be loaded at all.
 */
export const useSecurityActionPermissions = (
    actionCodes: readonly string[],
    fallback?: (actionCode: string) => boolean,
) => {
    // Only the current company's own group is trusted; a stale login-time group id
    // from a previously selected company is withheld until the listing confirms it.
    const { groupId } = useCurrentUserGroupId();
    const query = useGetEffectivePermissions(groupId);

    const permissionsByCode = useMemo(() => {
        const map: Record<string, EffectivePermission> = {};
        (query.data?.data || []).forEach((permission) => {
            if (!permission?.actionCode) return;
            map[permission.actionCode] = permission;
        });
        return map;
    }, [query.data]);

    // The payload is authoritative once it has loaded; an empty array still means
    // "no action rights", not "fall back to the module permission".
    const isActionPermissionDataAvailable = query.isSuccess && Array.isArray(query.data?.data);

    const lookupExecution = (actionCode: string): boolean => {
        if (!isActionPermissionDataAvailable) return fallback ? fallback(actionCode) : false;
        return !!permissionsByCode[actionCode]?.canExecute;
    };

    const can = (actionCode: string): boolean => lookupExecution(actionCode);

    const canApprove = (actionCode: string): boolean => {
        if (!isActionPermissionDataAvailable) return fallback ? fallback(actionCode) : false;
        const permission = permissionsByCode[actionCode];
        // A group may either execute the action directly or hold approval rights for it.
        return !!permission?.canExecute || !!permission?.canApprove;
    };

    return {
        can,
        canApprove,
        /** Raw permission row for an action code, useful for surfacing approval level. */
        getPermission: (actionCode: string): EffectivePermission | undefined => permissionsByCode[actionCode],
        isLoading: query.isLoading,
        error: query.error,
        groupId,
        isActionPermissionDataAvailable,
        actionCodes,
    };
};
