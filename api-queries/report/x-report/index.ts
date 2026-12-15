import { useMutation, useQuery } from "@tanstack/react-query";
import { apiUrls, axiosInstance } from "../..";

// -------------------------------- TYPES --------------------------------

export enum SourceType {
  POS_CASH_SALE = "POS_CASH_SALE",
  ACCOUNT_SALE = "ACCOUNT_SALE",
  POS_REFUND = "POS_REFUND",
  DEBTOR_RECEIPT = "DEBTOR_RECEIPT",
}

export interface XReportPayload {

  companyIds: string[];
  terminalIds: string[];
  tenderTypeIds: string[];
  sourceTypes:  SourceType[];
  dateFrom: string;
  dateTo: string;
  cashierId?: string;
}

export interface XReportCountAmount {
  count: number;
  amount: number;
}

export interface XReportSales {
  TotalSales: XReportCountAmount;
}

export interface XReportRefunds {
  TotalRefunds: XReportCountAmount;
  NettSales: XReportCountAmount;
}

export interface XReportOtherTransactions {
  CashTransferOut: XReportCountAmount;
}

export interface XReportBankable {
  BankableTotal: number;
  NonBankableTotal: number;
  TotalTenders: number;
  CashInDrawer: number;
}

export interface XReportTaxBreakdown {
  SalesAmountIncl: number;
  TotalAmountIncl: number;
  TaxOnSales: number;
  TaxTotal: number;
  // The backend no longer assumes one fixed rate; per-rate figures are in ByRate.
  TaxRate?: string;
  TaxOnReversals?: number;
  ByRate?: Record<string, unknown>[];
  EstimatedGP: number;
}

export interface XReportCollection {

  [key: string]: unknown;
}

export interface XReportReconciliationWarning {
  code: string;
  count: number;
}

export interface XReportAppliedFilters {
  companyIds: string[];
  terminalIds: string[];
  tenderTypeIds: string[];
  sourceTypes: string[];
  dateFrom: string;
  dateTo: string;
}

export interface XReportData {
  sales: XReportSales;

  refunds: XReportRefunds;

  otherTransactions: XReportOtherTransactions;

  bankable: XReportBankable;

  taxBreakdown: XReportTaxBreakdown;

  collections: XReportCollection[];

  reconciliationWarnings: XReportReconciliationWarning[];

  appliedFilters: XReportAppliedFilters;

  salesSection?: Record<string, unknown>;
  reversalsSection?: Record<string, unknown>;
  netSalesAfterReversals?: unknown;
  collectionsSection?: Record<string, unknown>;
  vatByRate?: Record<string, unknown>[];
  infoSection?: Record<string, unknown>;
  documentLists?: Record<string, unknown>;
}

export interface XReportResponse {
  success: boolean;
  message: string;
  data: XReportData;
}

// -------------------------------- GENERATE X-REPORT --------------------------------

export const createXReportFn = async (
  data: XReportPayload
): Promise<XReportResponse> => {
  return (
    await axiosInstance({
      url: apiUrls.company.reports.xReport.url,
      method: apiUrls.company.reports.xReport.method,
      data,
    })
  ).data;
};

export const useCreateXReport = () => {
  const {
    mutateAsync: createXReportMutation,
    error,
    isSuccess,
    isPending,
  } = useMutation({
    mutationFn: createXReportFn,

    onSuccess: (response) => {
      console.log("Successfully generated X Report");
      return response.data;
    },

    onError: (error) => {
      console.log("Error generating X Report");
      return error.message;
    },
  });

  return {
    createXReportMutation,
    error,
    isSuccess,
    isPending,
  };
};

export const useGetXReport = (payload: XReportPayload, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["x-report", payload],
    queryFn: async () => await createXReportFn(payload),
    enabled,
  });
};

export async function downloadXCsvReport(
  // returnBlob: hand the file back (for printing) instead of downloading it.
  payload: XReportPayload & { isPdf?: boolean; returnBlob?: boolean }
): Promise<Blob | void> {
  const isPdf = payload.isPdf === true;

  // Remove isPdf from the rest of the payload so it doesn't get spread
  const { isPdf: _ignored, returnBlob, ...restPayload } = payload;

  const response = await axiosInstance({
    url: apiUrls.company.reports.xReport.url,
    method: apiUrls.company.reports.xReport.method,
    data: {
      ...restPayload,
      ...(isPdf ? { isPdf: true } : { isCsv: true }),
    },
    responseType: 'blob',
    headers: {
      Accept: isPdf
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    },
  });

  const blob = new Blob([response.data], {
    type: isPdf
      ? 'application/pdf'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  // With responseType 'blob' an error message also arrives as a blob; do not treat it as a file.
  if (response.data?.type?.includes('application/json')) {
    const body = JSON.parse(await response.data.text());
    throw new Error(body?.message || 'Could not generate the report');
  }

  if (returnBlob) return blob;

  const url = window.URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = isPdf ? `X-REPORT.pdf` : `X-REPORT.xlsx`;

  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a); // good practice
}