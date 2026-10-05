import { useState } from 'react';
import type { AuthMethod } from '@/api-queries/security';

// --------------------------------------- APPROVAL REQUIRED (428) ---------------------------------------
//
// When a protected action is submitted and the security policy requires a supervisor
// approval, the API responds with HTTP 428 and an APPROVAL_REQUIRED payload carrying
// an approval request id and the auth methods the approver may use. After completing
// the supervisor/fingerprint approval the action is resent with the approval token.

export interface ApprovalAction {
    actionCode: string;
    approvalRequestId: string;
}

export interface ApprovalRequiredInfo {
    approvalRequestId: string;
    allowedMethods: AuthMethod[];
    actionLabel?: string;
    // Action code the approval was raised for, e.g. INVOICE_CHECK_APPROVE. Needed to
    // resend the granted token as approvalTokens[<actionCode>].
    actionCode?: string;
    approvals: ApprovalAction[];
    approverGroupName?: string;
    scopeLabel?: string;
    scopeType?: string;
}

export interface ApprovalRequiredPayload {
    approvalRequestId?: string;
    allowedMethods?: AuthMethod[];
    approvals?: ApprovalAction[];
    approvalRequestIds?: Record<string, string>;
    actionCode?: string;
    approverGroupName?: string;
    scopeLabel?: string;
    scopeType?: string;
    [key: string]: unknown;
}

export const isApprovalRequiredError = (error: unknown): ApprovalRequiredInfo | null => {
    // @ts-ignore
    const response = error?.response as
        { status?: number; data?: { code?: string; data?: ApprovalRequiredPayload } } | undefined;

    if (response?.status !== 428) return null;
    if (response?.data?.code !== 'APPROVAL_REQUIRED') return null;

    const payload = response?.data?.data;

    let approvals: ApprovalAction[] = [];
    if (Array.isArray(payload?.approvals) && payload.approvals.length) {
        approvals = payload.approvals
            .filter((item) => !!item?.approvalRequestId)
            .map((item) => ({ actionCode: item.actionCode || '', approvalRequestId: item.approvalRequestId }));
    }

    if (!approvals.length && payload?.approvalRequestIds && typeof payload.approvalRequestIds === 'object') {
        approvals = Object.entries(payload.approvalRequestIds)
            .filter(([, id]) => !!id)
            .map(([actionCode, id]) => ({ actionCode, approvalRequestId: String(id) }));
    }

    if (!approvals.length && payload?.approvalRequestId) {
        approvals = [{ actionCode: '', approvalRequestId: payload.approvalRequestId }];
    }

    if (!approvals.length) return null;

    // A single-action 428 may carry the action code only as a sibling of the request id
    // rather than inside each entry. Backfill it so the dialog keys the granted token by
    // the real action (POS_NEGATIVE_STOCK_OVERRIDE) instead of a generic APPROVAL_1.
    // Multi-action 428s are left alone: the server names each action individually.
    if (payload?.actionCode && approvals.every((item) => !item.actionCode)) {
        approvals = approvals.map((item) => ({ ...item, actionCode: payload.actionCode as string }));
    }

    return {
        approvalRequestId: approvals[0].approvalRequestId,
        // A single-approval 428 carries the action code as a sibling of the request id.
        actionCode: approvals[0].actionCode || payload?.actionCode || undefined,
        allowedMethods:
            payload?.allowedMethods && payload.allowedMethods.length
                ? payload.allowedMethods
                : (['PASSWORD', 'FINGERPRINT'] as AuthMethod[]),
        approvals,
        approverGroupName: payload?.approverGroupName as string | undefined,
        scopeLabel: payload?.scopeLabel as string | undefined,
        scopeType: payload?.scopeType as string | undefined,
    };
};

export const useApprovalRequired = () => {
    const [approval, setApproval] = useState<ApprovalRequiredInfo | null>(null);

    const openApproval = approval !== null;

    const closeApproval = () => setApproval(null);

    return {
        approval,
        openApproval,
        closeApproval,
        setApproval,
    };
};
