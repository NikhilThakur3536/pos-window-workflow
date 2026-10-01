import {
    BankAccountType,
    BaseBankingInfo,
    BaseCompanySettings,
    CompanyStatus,
    PaymentMethod,
    TaxStatus,
} from './company.types';

export interface CompanyCreditorSetting extends BaseCompanySettings {
    creditorGroupId: string;
    creditorSubGroupId: string | null;
    debtorGroupId?: string | null;
    debtorSubGroupId?: string | null;
    companyDebtorGroupId?: string | null;
}

export interface CompanyCreditorAccountSaleSettings {
    accountSaleQuantityControlEnabled?: boolean;
    accountSaleSalesLookbackDays?: number;
    accountSaleTargetStockDays?: number;
    accountSaleSeasonalUpliftPercent?: number;
    accountSaleSeasonStartMonth?: number;
    accountSaleSeasonEndMonth?: number;
}

export const COMPANY_DEBTOR_TYPES = [
    { value: 'COMPANY_OWNED', label: 'Company Owned' },
    { value: 'EXTERNAL', label: 'External' },
] as const;

export type CompanyDebtorType = (typeof COMPANY_DEBTOR_TYPES)[number]['value'];

export interface CompanyCreditor {
    id: string;
    timezone: string;
    domainId: string;
    companyId: string;
    accountNumber: string;
    name: string;
    companyDebtorGroupId?: string | null;
    tradingAs: string;
    companyRegistrationNumber: string | null;
    taxNumber: string | null;
    taxStatus: TaxStatus;
    preferredTaxRate: string;
    title?: string | null;
    initials?: string | null;
    idNumber?: string | null;
    contact: string;
    birthday?: string | null;
    cellphoneNumber: string;
    faxNumber?: string | null;
    terms?:string;
    emailAddress?: string | null;
    telephoneNumberOne?: string | null;
    telephoneNumberTwo?: string | null;
    countryId?: string | null;
    area?: string | null;
    postalAddress?: string | null;
    postalCode?: string | null;
    deliveryAddress?: string | null;
    deliveryAddressPostalCode?: string | null;
    createdAt: string;
    isPromotionExist: boolean;
    updatedAt: string;
    CompanyCreditorSetting: CompanyCreditorSetting;
    CompanyCreditorBankingInfo: BaseBankingInfo;
    companyDebtorType: CompanyDebtorType;
    useAlternateBillingCompany: boolean,
    billingCompanyId: string | null,
    settings?: CompanyCreditorAccountSaleSettings;
}

export interface UpdatedCompanyCreditor extends Partial<CompanyCreditor> {
    id: string;
}

export { BankAccountType, CompanyStatus, PaymentMethod, TaxStatus };
