import { useState } from 'react';
import type { AuthMethod } from '@/api-queries/security';

// --------------------------------------- APPROVAL REQUIRED (428) ---------------------------------------
//
// When a protected action is submitted and the security policy requires a supervisor
// approval, the API responds with HTTP 428 and an APPROVAL_REQUIRED payload carrying
// an approval request id and the auth methods the approver may use. After completing
// the supervisor/fingerprint approval the action is resent with the approval token.

export interface ApprovalRequiredInfo {
    approvalRequestId: string;
    allowedMethods: AuthMethod[];
    actionLabel?: string;
}

export interface ApprovalRequiredPayload {
    approvalRequestId: string;
    allowedMethods?: AuthMethod[];
    [key: string]: unknown;
}

export const isApprovalRequiredError = (error: unknown): ApprovalRequiredInfo | null => {
    // @ts-ignore
    const response = error?.response as
        | { status?: number; data?: { code?: string; data?: ApprovalRequiredPayload } }
        | undefined;

    if (response?.status !== 428) return null;
    if (response?.data?.code !== 'APPROVAL_REQUIRED') return null;

    const payload = response?.data?.data;
    if (!payload?.approvalRequestId) return null;

    return {
        approvalRequestId: payload.approvalRequestId,
        allowedMethods: payload.allowedMethods && payload.allowedMethods.length
            ? payload.allowedMethods
            : (['PASSWORD', 'FINGERPRINT'] as AuthMethod[]),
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