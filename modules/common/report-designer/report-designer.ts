import type { ReportDefinition, ReportPageConfig } from '@/api-queries/report-designer';
import type { DataFieldType } from './report-designer.types';

export const MM_TO_PX = 3.78;

export function mmToPx(mm: number, zoomPercent = 100): number {
    const scale = zoomPercent / 100;
    return Math.round(mm * MM_TO_PX * scale);
}

export function pxToMm(px: number, zoomPercent = 100): number {
    const scale = zoomPercent / 100;
    if (scale === 0) return 0;
    return Math.round((px / (MM_TO_PX * scale)) * 10) / 10;
}

export function ptToPx(pt: number): number {
    return Math.round(pt * (96 / 72));
}

export const PAGE_SIZES_MM: Record<string, { width: number; height: number }> = {
    A4: { width: 210, height: 297 },
    Letter: { width: 215.9, height: 279.4 },
    Legal: { width: 215.9, height: 355.6 },
    A3: { width: 297, height: 420 },
    A5: { width: 148, height: 210 },
};

export function getPageDimensionsMm(pageConfig?: ReportPageConfig): {
    width: number;
    height: number;
    printableWidth: number;
    printableHeight: number;
} {
    const size = pageConfig?.size || 'A4';
    const base = PAGE_SIZES_MM[size] || PAGE_SIZES_MM.A4;
    const isLandscape = pageConfig?.orientation === 'landscape';

    const width = isLandscape ? base.height : base.width;
    const height = isLandscape ? base.width : base.height;

    const margins = pageConfig?.margins || { top: 10, right: 10, bottom: 10, left: 10 };
    const printableWidth = Math.max(10, width - (margins.left ?? 10) - (margins.right ?? 10));
    const printableHeight = Math.max(10, height - (margins.top ?? 10) - (margins.bottom ?? 10));

    return { width, height, printableWidth, printableHeight };
}

export function mapReportFieldType(type?: string): DataFieldType {
    const value = (type ?? '').toLowerCase();
    if (value.includes('curren') || value.includes('money') || value.includes('decimal')) return 'currency';
    if (
        value.includes('int') ||
        value.includes('num') ||
        value.includes('double') ||
        value.includes('float') ||
        value.includes('real')
    ) {
        return 'number';
    }
    if (value.includes('bool')) return 'boolean';
    if (value.includes('date') || value.includes('time')) return 'date';
    return 'string';
}

export function cloneDefinition<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
}
