import { 
  BaseBankingInfo, 
  BaseCompanySettings, 
  TaxStatus,
  PaymentMethod,
  BankAccountType,
  CompanyStatus
} from './company.types';

export interface CompanyCreditorSetting extends BaseCompanySettings {
  creditorGroupId: string;
  creditorSubGroupId: string | null;
}


export interface CompanyCreditor {
  timezone: string;
  domainId: string;
  companyId: string;
  accountNumber: string;
  name: string;
  // alternativeName: string;
  tradingAs: string;
  companyRegistrationNumber: string;
  taxNumber: string;
  taxStatus: TaxStatus;
  preferredTaxRate: number;
  title?: string;
  initials?: string;
  idNumber?: string;
  contact: string;
  birthday?: string;
  cellphoneNumber: string;
  faxNumber?: string;
  emailAddress?: string;
  telephoneNumberOne: string;
  telephoneNumberTwo?: string;
  countryId: string;
  area?: string;
  postalAddress: string;
  postalCode: string;
  deliveryAddress: string;
  deliveryAddressPostalCode: string;
  CompanyCreditorSetting: CompanyCreditorSetting;
  CompanyCreditorBankingInfo: BaseBankingInfo;
}

export interface UpdatedCompanyCreditor extends Partial<CompanyCreditor> {
  id: string;
}

export { TaxStatus, PaymentMethod, BankAccountType, CompanyStatus };
