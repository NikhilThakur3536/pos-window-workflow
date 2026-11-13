// Shared type definitions for the Report Designer feature.
// These were originally duplicated in report-designer.types.ts.

export type TreeNodeKind = 'page' | 'band' | 'field' | 'folder';

export interface ReportTreeNode {
    id: string;
    label: string;
    kind: TreeNodeKind;
    children?: ReportTreeNode[];
}

export type DataFieldType =
    | 'number'
    | 'string'
    | 'boolean'
    | 'date'
    | 'currency'
    | 'folder'
    | 'table';

export interface DataTreeNode {
    id: string;
    label: string;
    type: DataFieldType;
    table?: string;
    children?: DataTreeNode[];
}

export type PropertyValue = string | number | boolean;

export interface ObjectProperty {
    id: string;
    label: string;
    value: PropertyValue;
    editor?: 'text' | 'number' | 'boolean' | 'enum' | 'color' | 'picture';
    options?: string[];
    group?: string;
}

export interface ReportBandField {
    id: string;
    label: string;
    expression: string;
    x: number;
    width: number;
}

export interface ReportLegacyBand {
    id: string;
    type: string;
    label: string;
    height: number;
    fields: ReportBandField[];
    [key: string]: any;
}

export interface ReportPage {
    id: string;
    name: string;
    bands: any[];
}

export interface ReportDesignerDocument {
    reportId: string;
    reportTree: ReportTreeNode[];
    dataTree: DataTreeNode[];
    objectInspector: Record<string, ObjectProperty[]>;
    page: ReportPage;
    selectedObjectId: string;
    [key: string]: any;
}

export type CanvasTool = 'select' | 'text' | 'field' | 'table' | 'image' | 'line' | 'rectangle' | 'expression';
