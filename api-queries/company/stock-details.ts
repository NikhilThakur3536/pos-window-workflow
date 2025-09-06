import { axiosInstance, handleError, queryKeys } from '@/api-queries';
import { CreateStockDetailsSchema } from '@/schema/company/stock-details';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Company } from '.';

export interface StockDetailsQuery {
    limit?: number;
    offset?: number;
    status?: string;
    search?: string;
}

export interface Domain {
    id: string;
    domainName: string;
    organisationName: string;
    contactPerson: string;
    designation: string;
    email: string;
    phone: string;
    password: string;
    otp: string;
    mediaId: string;
    inviteUrl: string;
    appUrl: string;
    smsProvider: string;
    status: string;
    createdAt: string;
    updatedAt: string;
}

export interface CompanyStockPricing {
    id: string;
    createdAt: string;
    updatedAt: string;
    timezone: string;
    status: string;
    domainId: string;
    companyId: string;
    companyStockDetailId: string;
    companyStockPricingTypeId: string;
    priceExclusive: number;
    priceInclusive: number;
    markupPercent: number;
    gpPercent: number;
    markupPercentLatestCost: number;
    gpPercentLatestCost: number;
    markupPercentFutureCost: number;
    gpPercentFutureCost: number;
    effectiveDate: string | null;
    isFuturePrice: boolean;
    appliedDate: string | null;
    enable: number;
}

export interface StockDetails {
    id: string;
    timezone: string;
    status: string;
    createdAt: string;
    updatedAt: string;
    domainId: string;
    companyId: string;
    itemCode: string;
    description: string;
    alternativeDescription: string;
    barcode: string;
    generalCode: string;
    stockTypeId: string | null;
    itemCategoryId: string | null;
    majorDepartmentId: string | null;
    minorDepartmentId: string | null;
    categoryId: string | null;
    rangeId: string | null;
    cycleId: string | null;
    companyTaxRateId: string | null;
    companyItemCode: string | null;
    storageLocation: string;
    packSize: number;
    packDescription: string;
    lifeTimeInDays: number;
    uomHoldingId: string | null;
    uomInputId: string | null;
    genericTypeId: string | null;
    brandId: string | null;
    modelId: string | null;
    technicalSpecificationsId: string | null;
    supplierHierarchyId: string | null;
    supplierDepartmentId: string | null;
    tariffCodeId: string | null;
    materialId: string | null;
    assemblyTypeId: string | null;
    importTypeId: string | null;
    colourDetailedId: string | null;
    incoTermsId: string | null;
    guaranteeTermsId: string | null;
    buyerId: string | null;
    defaultLineRepId: string | null;
    weight: number;
    length: number;
    width: number;
    underBatchControl: boolean;
    disallowDecimals: boolean;
    sectionSevenExempt: boolean | null;
    domesticReverseCharge: boolean | null;
    abcClassification: string | null;
    overrideGrvLabelQuantity: boolean | null;
    override: boolean | null;
    overrideGrvLabelQuantityValue: number | null;
    excludeFromExtraChargeCostAllocationOnGrv: boolean | null;
    ignoreQuantityChangeSecurityOverride: boolean | null;
    allowSellingUnderCost: boolean;
    allowSellingIntoNegative: boolean;
    allowDiscount: boolean;
    itemOnHold: boolean;
    dormantDays: number | null;
    scaleItem: boolean | null;
    reportToItem: string | null;
    domain: Domain;
    company: Company;
    CompanyStockPricing: CompanyStockPricing[];
}

type CompanyStockDetailsListResponse = {
    message: string;
    data: {
        count: number;
        rows: StockDetails[];
    };
};

export const companyStockDetailsList = async (params: StockDetailsQuery): Promise<CompanyStockDetailsListResponse> => {
    return (
        await axiosInstance({
            url: '/api/company/companyStockDetails',
            method: 'get',
            params,
        })
    ).data;
};

export const useCompanyStockDetailsList = (params: StockDetailsQuery) => {
    return useQuery({
        queryKey: [queryKeys.COMPANY.STOCK_DETAILS, params],
        queryFn: async () => await companyStockDetailsList(params),
    });
};

type CompanyStockDetailByIdResponse = {
    message: string;
    data: StockDetails;
};

export const companyStockDetailById = async (stockId: string): Promise<CompanyStockDetailByIdResponse> => {
    return (await axiosInstance.get(`/api/company/companyStockDetails/${stockId}`)).data;
};

export const useCompanyStockDetailById = (stockId: string) => {
    return useQuery({
        queryKey: [queryKeys.COMPANY.STOCK_DETAILS, stockId],
        queryFn: async () => await companyStockDetailById(stockId),
        enabled: !!stockId,
    });
};

export const createCompanyStockDetail = async (
    payload: CreateStockDetailsSchema,
): Promise<CompanyStockDetailsListResponse> => {
    return (await axiosInstance.post('/api/company/companyStockDetails', payload)).data;
};

export const useCreateCompanyStockDetail = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCompanyStockDetail,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.COMPANY.STOCK_DETAILS] });
        },
        onError: (error) => {
            handleError('Stock Details Creation Failed', error);
        },
    });
};

export const useUpdateCompanyStockDetail = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: createCompanyStockDetail,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [queryKeys.COMPANY.STOCK_DETAILS] });
        },
        onError: (error) => {
            handleError('Stock Details Updation Failed', error);
        },
    });
};
