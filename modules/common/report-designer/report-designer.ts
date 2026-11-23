import type { ReportPageConfig, ReportPageMargins } from '@/api-queries/report-designer';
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

const DEFAULT_MARGINS: ReportPageMargins = { top: 10, right: 10, bottom: 10, left: 10 };

/**
 * Reads the page margins from either the current `margin` key or the legacy `margins`
 * key so definitions saved by older revisions still lay out correctly.
 */
export function getPageMargins(pageConfig?: ReportPageConfig): ReportPageMargins {
    const raw = pageConfig?.margin ?? pageConfig?.margins;
    return {
        top: raw?.top ?? DEFAULT_MARGINS.top,
        right: raw?.right ?? DEFAULT_MARGINS.right,
        bottom: raw?.bottom ?? DEFAULT_MARGINS.bottom,
        left: raw?.left ?? DEFAULT_MARGINS.left,
    };
}

export function getPageDimensionsMm(pageConfig?: ReportPageConfig): {
    width: number;
    height: number;
    printableWidth: number;
    printableHeight: number;
} {
    const size = pageConfig?.size || 'A4';
    const base = PAGE_SIZES_MM[size] || PAGE_SIZES_MM.A4;
    const isLandscape = pageConfig?.orientation === 'landscape';

    const standardWidth = isLandscape ? base.height : base.width;
    const standardHeight = isLandscape ? base.width : base.height;
    const explicitWidth = Number(pageConfig?.width);
    const explicitHeight = Number(pageConfig?.height);
    // Custom paper returned by the engine is already orientation-aware, so do not swap it.
    const width = Number.isFinite(explicitWidth) && explicitWidth > 0 ? explicitWidth : standardWidth;
    const height = Number.isFinite(explicitHeight) && explicitHeight > 0 ? explicitHeight : standardHeight;

    const margins = getPageMargins(pageConfig);
    const printableWidth = Math.max(10, width - margins.left - margins.right);
    const printableHeight = Math.max(10, height - margins.top - margins.bottom);

    return { width, height, printableWidth, printableHeight };
}

/**
 * Resolves print-preview geometry from the backend's `rendered.page` first. Custom paper
 * sizes are authoritative; standard sizes/orientation are the fallback. Margins accept both
 * the current `margin` key and the legacy `margins` alias on either object.
 */
export function getRenderedPageGeometry(renderedPage?: any, pageConfig?: ReportPageConfig) {
    const explicitMargins = renderedPage?.margin ?? renderedPage?.margins ?? pageConfig?.margin ?? pageConfig?.margins;

    const mergedPageConfig: ReportPageConfig = {
        ...(pageConfig ?? ({} as ReportPageConfig)),
        width: renderedPage?.width ?? pageConfig?.width,
        height: renderedPage?.height ?? pageConfig?.height,
        margin: explicitMargins,
        margins: explicitMargins,
    } as ReportPageConfig;

    const dimensions = getPageDimensionsMm(mergedPageConfig);
    return {
        ...dimensions,
        margins: getPageMargins(mergedPageConfig),
    };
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
