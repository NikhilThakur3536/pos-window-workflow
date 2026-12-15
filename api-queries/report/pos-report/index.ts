import { apiUrls, axiosInstance } from "@/api-queries";
import { useMutation, useQuery } from "@tanstack/react-query";


// -------------------------------- TYPES --------------------------------



export type POSReportSourceType =
  | "POS_CASH_SALE"
  | "ACCOUNT_SALE"
  | "POS_REFUND"
  | "DEBTOR_RECEIPT";

export interface POSReportPayload {

  sourceTypes: POSReportSourceType[];
  dateFrom: string;
  dateTo: string;
  limit: number;
  offset: number;
  // Omitted for the tender report; 'voids' and 'refunds' return those records instead.
  reportType?: "voids" | "refunds";
  terminalIds?: string[];
  cashierId?: string;
}

export interface POSReportRow {
  id: string;
  companyId: string;
  sourceType: POSReportSourceType;
  sourceDocumentId: string;
  sequenceNo: number;
  terminalId: string | null;
  tenderTypeId: string | null;
  tenderType: string;
  amount: number;
  referenceNumber: string | null;
  remarks: string | null;
  createdAt: string;
  signedAmount: number;
  // Readable references; the UUIDs above are for internal actions only.
  documentReference?: string | null;
  documentNumber?: string | null;
  tillNumber?: string | number | null;
  createdByName?: string | null;
  originalInvoiceNumber?: string | null;
}

export interface POSReportData {
  rows: POSReportRow[];
  count: number;
  transactionCount: number;
  totalAmount: number;
}

export interface POSReportResponse {
  success: boolean;
  message: string;
  data: POSReportData;
}

// -------------------------------- POS REPORT --------------------------------

export const createPOSReportFn = async (
  data: POSReportPayload
): Promise<POSReportResponse> => {
  return (
    await axiosInstance({
      url: apiUrls.company.reports.posReports.url,
      method: apiUrls.company.reports.posReports.method,
      data,
    })
  ).data;
};

export const useCreatePOSReport = () => {
  const {
    mutateAsync: createPOSReportMutation,
    error,
    isSuccess,
    isPending,
  } = useMutation({
    mutationFn: createPOSReportFn,

    onSuccess: (response) => {
      console.log("Successfully generated POS Report");
      return response.data;
    },

    onError: (error) => {
      console.log("Error generating POS Report");
      return error.message;
    },
  });

  return {
    createPOSReportMutation,
    error,
    isSuccess,
    isPending,
  };
};

export const useGetPOSReport = (payload: POSReportPayload, enabled: boolean = true) => {
  return useQuery({
    queryKey: ["pos-report", payload],
    queryFn: async () => await createPOSReportFn(payload),
    enabled,
  });
};

export async function downloadCsvReport(
  // returnBlob: hand the file back (for printing) instead of downloading it.
  payload: POSReportPayload & { isPdf?: boolean; returnBlob?: boolean }
): Promise<Blob | void> {
  const isPdf = payload.isPdf === true;

  // Remove isPdf from the rest of the payload so it doesn't get spread
  const { isPdf: _ignored, returnBlob, ...restPayload } = payload;

  const response = await axiosInstance({
    url: apiUrls.company.reports.posReports.url,
    method: apiUrls.company.reports.posReports.method,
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
  a.download = isPdf ? `POS-REPORT.pdf` : `POS-REPORT.xlsx`;

  document.body.appendChild(a);
  a.click();
  window.URL.revokeObjectURL(url);
  document.body.removeChild(a); // good practice
}



