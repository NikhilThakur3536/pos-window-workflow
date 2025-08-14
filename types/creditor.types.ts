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
}

export interface CompanyCreditor {
    id: string;
    timezone: string;
    domainId: string;
    companyId: string;
    accountNumber: string;
    name: string;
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
    updatedAt: string;
    CompanyCreditorSetting: CompanyCreditorSetting;
    CompanyCreditorBankingInfo: BaseBankingInfo;
}

export interface UpdatedCompanyCreditor extends Partial<CompanyCreditor> {
    id: string;
}

export { BankAccountType, CompanyStatus, PaymentMethod, TaxStatus };
