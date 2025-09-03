const API_BASE_URL = 'https://desktopretail.infoware.xyz';

const AUTH_TOKEN_KEY = 'pos_auth_token';

export { API_BASE_URL, AUTH_TOKEN_KEY };

// Permissions

export const SYSTEM_PERMISSIONS = {
    CREATE: 'canCreate',
    READ: 'canAccess',
    UPDATE: 'canUpdate',
    DELETE: 'canDelete',
} as const;

// Modules
export const SYSTEM_MODULES = {
    DEBTORS_MAINTENANCE: '30100',
    CREDITORS_MAINTENANCE: '301sds00',
} as const;

// Tenders Type

export const TENDER_TYPES = {
    CASH: 'CASH',
    CREDIT_CARD: 'CREDIT_CARD',
    CHEQUE: 'CHEQUE',
    COUPON: 'COUPON',
    VOUCHER: 'VOUCHER',
};

export const DISCOUNT_TYPES = {
    FIXED: 'FIXED_AMOUNT',
    PERCENTAGE: 'PERCENTAGE',
};
