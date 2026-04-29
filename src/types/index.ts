export interface LegalParty {
  legalPartyId: number;
  name: string;
  registrationNumber?: string;
  placeOfRegistration?: string;
  street1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  countryId?: number;
  countryName?: string;
  isActive: boolean;
}

export interface Client {
  clientId: number;
  id?: number;
  name: string;
  clientName?: string;
  city?: string;
  state?: string;
  country?: string;
  countryId?: number;
  address?: string;
  isActive?: boolean;
}

// Groups/fields hidden from external intake form
export const HIDDEN_GROUPS = ['partner', 'application'];
export const HIDDEN_FIELD_LABELS = ['request source', 'signatories'];
export const AUTO_FILL_FIELDS: Record<string, string> = {
  'request source': 'Created From External Form',
};

export interface CreateClientPayload {
  clientName: string;
  clientTypeId?: number;
  email?: string;
  contactNumber?: string;
  contactName?: string;
  street1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  countryId?: number;
}

export interface CreateLegalPartyPayload {
  name: string;
  registrationNumber?: string;
  placeOfRegistration?: string;
  description?: string;
  street1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  countryId?: number;
}

export interface Country {
  countryId: number;
  countryName: string;
  countryCode: string;
}

export interface NdaTemplate {
  contractTemplateId: number;
  contractTemplateName: string;
}

export interface IntakeFieldOption {
  key: string;
  value: string;
}

export interface IntakeField {
  fieldId: number;
  fieldName: string;
  displayName: string;
  fieldType: string; // 'Text','TextArea','DropDown','Date','Number','Checkbox'
  isRequired: boolean;
  helpText?: string;
  selectOptions: Record<string, string> | null;
}

export interface IntakeFieldGroup {
  groupId: number;
  groupName: string;
  fields: IntakeField[];
}

export type NdaMode = 'author' | 'upload';

export interface Signatory {
  id: string;
  name: string;
  email: string;
}

export interface LeahUser {
  userId: number;
  fullName: string;
  email: string;
  departmentId: number;
  departmentName: string;
}

export interface NdaFormState {
  mode: NdaMode;
  autoESign: boolean;
  // Counterparty (external, from Client API) → clients[].clientId in payload
  counterparty: Client | null;
  // Legal Entity (internal EN, from Legal Party API) → legalParties[].legalPartyId in payload
  legalEntity: LegalParty | null;
  // Signatories
  internalSignatories: Signatory[];
  externalSignatories: Signatory[];
  // Mode-specific
  selectedTemplateId: number | null;
  uploadedFile: File | null;
  // Custom intake fields (includes auto-filled hidden fields)
  customFieldValues: Record<number, string>;
  // E-sign subject
  eSignSubject: string;
  eSignMessage: string;
  // Requester / Assignee (optional overrides — defaults to service account)
  requestorUser: LeahUser | null;
  assigneeUser: LeahUser | null;
}

export type SubmitPhase =
  | 'idle'
  | 'creating'
  | 'generating'
  | 'uploading'
  | 'esigning'
  | 'done'
  | 'error';

export interface SubmitResult {
  requestId: number;
  contractId?: number;
  versionId?: number;
  eSignTriggered: boolean;
}

export interface MasterData {
  countries: Country[];
  intakeFieldGroups: IntakeFieldGroup[];
  templates: NdaTemplate[];
}
