export type OperatorRole = 'owner' | 'manager' | 'agent' | 'accountant';

export type Permission =
  | 'dashboard.view'
  | 'properties.view'
  | 'properties.create'
  | 'properties.edit'
  | 'properties.delete'
  | 'clients.view'
  | 'clients.create'
  | 'clients.edit'
  | 'clients.delete'
  | 'contracts.view'
  | 'contracts.create'
  | 'contracts.edit'
  | 'contracts.delete'
  | 'contracts.duplicate'
  | 'payments.view'
  | 'payments.create'
  | 'payments.receipt'
  | 'settings.view'
  | 'settings.branding'
  | 'settings.fields'
  | 'team.manage'
  | 'org.reset';

export interface OperatorPermissionOverrides {
  grant?: Permission[];
  revoke?: Permission[];
}

export interface Operator {
  id: string;
  name: string;
  email: string;
  phone: string;
  title: string;
  role: OperatorRole;
  pin: string; // Local demo credential; mapped to Supabase Auth in production
  active: boolean;
  customPermissions?: OperatorPermissionOverrides;
  createdAt: string;
  lastActiveAt?: string;
}

export type CurrencyCode = 'SAR' | 'AED' | 'USD' | 'EGP' | 'QAR' | 'KWD';

export interface AgencyPalette {
  primary: string;
  accent: string;
  canvas: string;
  surface: string;
  ink: string;
  border: string;
}

export interface AgencySettings {
  name: string;
  tagline: string;
  commercialReg: string;
  licenseNumber: string; // e.g., رقم القيد / الترخيص العقاري
  taxNumber: string;
  phone: string;
  email: string;
  website: string;
  address: string;
  city: string;
  country: string;
  defaultCurrency: CurrencyCode;
  logoDataUrl: string | null;
  logoPreset: 'arch' | 'diamond' | 'pillars' | 'key';
  stampDataUrl: string | null;
  signatureDataUrl: string | null;
  signatoryName: string;
  signatoryTitle: string;
  contractFooterNote: string;
  receiptFooterNote: string;
  palette: AgencyPalette;
  updatedAt: string;
}

export type FieldEntity = 'property' | 'client' | 'contract';

export type DynamicFieldType =
  | 'text'
  | 'number'
  | 'currency'
  | 'select'
  | 'boolean'
  | 'date';

export interface FieldDefinition {
  id: string;
  entity: FieldEntity;
  key: string;
  label: string;
  type: DynamicFieldType;
  required: boolean;
  visible: boolean;
  builtIn: boolean;
  order: number;
  options?: string[];
  placeholder?: string;
  section?: string;
}

export type FieldSchemas = Record<FieldEntity, FieldDefinition[]>;

export type PropertyStatus =
  | 'for_sale'
  | 'for_rent'
  | 'reserved'
  | 'sold'
  | 'rented';

export type PropertyType =
  | 'villa'
  | 'apartment'
  | 'penthouse'
  | 'townhouse'
  | 'office'
  | 'chalet'
  | 'land'
  | 'commercial';

export type CustomFieldValues = Record<string, string | number | boolean>;

export interface PropertyRecord {
  id: string;
  code: string;
  title: string;
  type: PropertyType;
  status: PropertyStatus;
  price: number;
  currency: CurrencyCode;
  areaSqm: number;
  rooms: number;
  bathrooms: number;
  city: string;
  district: string;
  address: string;
  description: string;
  ownerId: string | null;
  assignedAgentId: string | null;
  images: string[];
  featured: boolean;
  customFields: CustomFieldValues;
  createdAt: string;
  updatedAt: string;
}

export type ClientType = 'owner' | 'buyer' | 'tenant';

export interface ClientRecord {
  id: string;
  code: string;
  name: string;
  type: ClientType;
  phone: string;
  email: string;
  nationalId: string;
  city: string;
  address: string;
  notes: string;
  customFields: CustomFieldValues;
  createdAt: string;
  updatedAt: string;
}

export type ContractType = 'sale' | 'lease';

export type ContractStatus = 'draft' | 'active' | 'completed' | 'cancelled';

export type PaymentFrequency =
  | 'monthly'
  | 'quarterly'
  | 'semi_annual'
  | 'annual'
  | 'custom';

export interface ContractClause {
  id: string;
  title: string;
  body: string;
}

export interface ContractRecord {
  id: string;
  number: string;
  type: ContractType;
  status: ContractStatus;
  propertyId: string;
  clientId: string;
  ownerClientId: string | null;
  agentId: string | null;
  parentContractId: string | null; // Tracked when duplicated via نسخ العقد
  startDate: string;
  endDate: string;
  totalAmount: number;
  depositAmount: number;
  currency: CurrencyCode;
  paymentFrequency: PaymentFrequency;
  installmentCount: number;
  clauses: ContractClause[];
  notes: string;
  customFields: CustomFieldValues;
  createdAt: string;
  updatedAt: string;
}

export type InstallmentStatus = 'pending' | 'partial' | 'paid' | 'overdue';

export interface InstallmentRecord {
  id: string;
  contractId: string;
  sequence: number;
  label: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  currency: CurrencyCode;
  status: InstallmentStatus;
  notes: string;
}

export type PaymentMethod =
  | 'bank_transfer'
  | 'cash'
  | 'cheque'
  | 'instapay'
  | 'credit_card';

export interface PaymentRecord {
  id: string;
  receiptNumber: string;
  contractId: string;
  installmentId: string | null;
  clientId: string;
  amount: number;
  currency: CurrencyCode;
  date: string;
  method: PaymentMethod;
  reference: string;
  receivedByOperatorId: string;
  notes: string;
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  timestamp: string;
  operatorId: string;
  operatorName: string;
  action: string;
  entity: 'property' | 'client' | 'contract' | 'payment' | 'settings' | 'team';
  entityLabel: string;
}

export interface AppDatabase {
  version: number;
  settings: AgencySettings;
  operators: Operator[];
  activeOperatorId: string;
  rolePermissions?: Partial<Record<OperatorRole, Permission[]>>;
  fieldSchemas: FieldSchemas;
  properties: PropertyRecord[];
  clients: ClientRecord[];
  contracts: ContractRecord[];
  installments: InstallmentRecord[];
  payments: PaymentRecord[];
  activities: ActivityLogRecord[];
}

export type NavigationTab =
  | 'dashboard'
  | 'properties'
  | 'clients'
  | 'contracts'
  | 'payments'
  | 'settings';

export type SettingsSubTab = 'branding' | 'fields' | 'team' | 'storage';
