// Readers for the X / Z report blocks. A value the response does not carry reads as
// `undefined` and is shown as "—", so a missing figure is never mistaken for zero.

export type Block = Record<string, unknown>;

export function asBlock(value: unknown): Block | undefined {
    if (typeof value === 'string') {
        try {
            return asBlock(JSON.parse(value));
        } catch {
            return undefined;
        }
    }
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Block) : undefined;
}

export function asRows(value: unknown): Block[] {
    return Array.isArray(value) ? value.map(asBlock).filter((row): row is Block => !!row) : [];
}

/** First of the given keys (dot paths allowed) that holds a value. */
export function pick(source: unknown, ...keys: string[]): unknown {
    for (const key of keys) {
        let current: unknown = source;
        for (const part of key.split('.')) current = asBlock(current)?.[part];
        if (current !== undefined && current !== null && current !== '') return current;
    }
    return undefined;
}

export function num(value: unknown): number | undefined {
    if (value === undefined || value === null || value === '') return undefined;
    const n = Number(value);
    return Number.isFinite(n) ? n : undefined;
}

export function text(value: unknown): string {
    if (typeof value === 'string' || typeof value === 'number') return String(value);
    const block = asBlock(value);
    if (!block) return '';
    const name = [block.firstName, block.surname].filter(Boolean).join(' ');
    return name || text(block.name ?? block.tillName ?? block.terminalId ?? '');
}

export const VAT_KEYS = ['vat', 'vatAmount', 'taxAmount', 'tax', 'VAT'];
export const AMOUNT_KEYS = ['amount', 'totalAmount', 'total'];
export const COUNT_KEYS = ['count', 'documentCount'];
export const QUANTITY_KEYS = ['quantity', 'totalQuantity'];
