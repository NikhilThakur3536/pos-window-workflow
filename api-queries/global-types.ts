export const IMPORT_RESULTS_STATUSES = ['PENDING', 'VALIDATED', 'PARTIAL', 'FLUSHING', 'COMPLETE', 'FAILED'] as const;

export type ImportResultsStatus = (typeof IMPORT_RESULTS_STATUSES)[number];
