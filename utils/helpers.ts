import { apiUrls } from '@/api-queries';
import { useInvoiceCountState } from '@/stores/invoice-count.store';

export const getApiKey = (value: any, obj: any = apiUrls, parentKey = ''): string | undefined => {
    for (const key in obj) {
        const currentKey = parentKey ? `${parentKey}.${key}` : key;
        if (obj[key] === value) {
            return currentKey;
        }
        if (typeof obj[key] === 'object') {
            const result = getApiKey(value, obj[key], currentKey);
            if (result) return result;
        }
    }
    return undefined;
};

export const getIDBKey = (value: any) => {
    return `db_${getApiKey(value)}`;
};

export const getMutateIDBKey = (value: any) => {
    return `db_mutate_${getApiKey(value)}`;
};

export function generateUUIDForData(): string {
    const uuid = crypto.randomUUID();
    return uuid;
}

export function generateUniqueUUID(): string {
    return crypto.randomUUID();
}

export function generateUniqueInvoiceId(): string {
    const uuid = crypto.randomUUID();
    const hex = uuid.replace(/-/g, '').slice(0, 12);
    const timestamp = BigInt(Date.now());
    const shortId = (BigInt('0x' + hex) + timestamp).toString(36).toUpperCase();

    return shortId;
}

export function generateInvoiceNumber(type: 'AS' | 'CS' | 'GRV' | 'DN' | 'CN' | 'DR', count: number) {
    const terminalId = useInvoiceCountState.getState().terminalId;
    const paddedCount = count.toString().padStart(6, '0');
    return `${type}-${terminalId}-${paddedCount}`;
}

export function cleanDataPayload<T extends object>(values: T): Partial<T> {
    const cleanedValues: Partial<T> = {};

    (Object.keys(values) as (keyof T)[]).forEach((key) => {
        const val = values[key];
        if (val !== '' && val !== undefined) {
            (cleanedValues as T)[key] = val;
        }
    });

    return cleanedValues;
}

export function calculateTaxDetails(inclusivePrice: number, taxPercent: number) {
    const taxRate = taxPercent / 100;
    const exclusivePrice = inclusivePrice / (1 + taxRate);
    const taxAmount = inclusivePrice - exclusivePrice;

    return {
        exclusivePrice,
        taxAmount,
    };
}
