import type {
    RepresentativeDataType,
    SerialNumber,
    StoreDepartmentType,
} from '../common/point-of-sale/cash-sales/cash-sales-types';

export const SERIAL_NUMBERS: SerialNumber[] = [
    { serial: 'SN001-A1B2C3D4', description: 'Batch A, Production Run 1' },
    { serial: 'SN002-E5F6G7H8', description: 'Batch A, Production Run 2' },
    { serial: 'SN003-I9J0K1L2', description: 'Batch B, Production Run 1' },
    { serial: 'SN004-M3N4O5P6', description: 'Batch B, Production Run 2' },
    { serial: 'SN005-Q7R8S9T0', description: 'Batch C, Production Run 1' },
    { serial: 'SN006-U1V2W3X4', description: 'Batch C, Production Run 2' },
    { serial: 'SN007-Y5Z6A7B8', description: 'Batch D, Production Run 1' },
    { serial: 'SN008-C9D0E1F2', description: 'Batch D, Production Run 2' },
];

export const REPRESENTATIVE_LIST: RepresentativeDataType[] = [
    { id: '1', name: 'Ricky', repCode: 'IQRRICKY12' },
    { id: '2', name: 'Mona', repCode: 'IQRMONA11' },
    { id: '3', name: 'John', repCode: 'IQRJOHN13' },
    { id: '4', name: 'Lucy', repCode: 'IQRLUCY12' },
];

export const STORES_LIST: StoreDepartmentType[] = [
    { value: 'main', label: 'Main Store' },
    { value: 'warehouse', label: 'Warehouse A' },
    { value: 'online', label: 'Online Sales' },
    { value: 'branch1', label: 'Branch 1' },
];
