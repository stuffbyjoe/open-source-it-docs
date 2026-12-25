export type Jurisdiction = 'us' | 'uk' | 'eu' | 'other';

export interface Answers {
  companyName: string;
  legalName: string;
  address: string;
  website: string;
  jurisdiction: Jurisdiction;
  region: string;
  staffCount: '1-5' | '6-15' | '16-50' | '51+';

  policyOwner: string;
  policyOwnerTitle: string;
  approver: string;
  approverTitle: string;
  securityEmail: string;

  itSupport: 'inhouse' | 'msp';
  mspName: string;
  platform: 'm365' | 'google' | 'mixed' | 'other';
  workLocation: 'office' | 'hybrid' | 'remote';
  byod: 'no' | 'limited' | 'yes';
  passwordManager: string;
  backupMethod: string;
  backupFrequency: 'continuous' | 'daily' | 'weekly';

  handlesPersonal: boolean;
  handlesHealth: boolean;
  handlesCards: boolean;
  handlesFci: boolean;

  reviewCycle: '12' | '6';
  effectiveDate: string;

  // Policy settings: every number or yes/no the policies state.
  hasBackups: 'yes' | 'partial' | 'no';
  backupRetentionDays: number;
  backupMonthlyMonths: number;
  backupOffsite: boolean;
  backupImmutable: boolean;
  restoreTestMonths: number;
  rpoHours: number;
  rtoDays: number;

  mfaStatus: 'all' | 'some' | 'none';
  passwordMinLength: number;
  screenLockMinutes: number;
  roleChangeDays: number;
  accessReviewMonths: number;

  diskEncryption: 'all' | 'some' | 'none';
  antiMalware: string;
  deviceManagement: string;
  lostDeviceHours: number;
  vpn: boolean;

  autoUpdates: boolean;
  patchCriticalDays: number;
  patchOtherDays: number;
  patchEmergencyHours: number;

  cyberInsurance: boolean;
  insurerName: string;
  insurerHotline: string;
  incidentReviewDays: number;
  exerciseMonths: number;

  newStarterTrainingDays: number;
  trainingMonths: number;
  phishingSims: boolean;
  trainingProvider: string;

  logRetentionMonths: number;
  supplierReviewMonths: number;

  accountingYears: number;
  employeeYears: number;
  customerYears: number;
  incidentYears: number;
}

/**
 * Logo, colours and font from a file saved with an earlier version of the site.
 * They still appear in documents, but there is no longer a way to add them here.
 */
export interface SavedBranding {
  /** PNG data URL */
  logo: string | null;
  logoWidth: number;
  logoHeight: number;
  primaryColor: string;
  accentColor: string;
  docFont: string;
  /** Not used here, only kept */
  wordTemplate?: unknown;
}

export interface Workspace {
  answers: Answers;
  updatedAt: string;
  /** Questions the user marked to come back to */
  toCheck?: string[];
  /** Pre-filled answers the user has confirmed are true for them */
  confirmed?: string[];
  /** When the last set was downloaded. The yearly reminder counts from here. */
  lastIssued?: string;
  /** From an older file. Kept so nothing is lost when the file is saved again. */
  branding?: Partial<SavedBranding>;
  /** From an older file: the framework that was selected */
  selectedPack?: string;
}

/** A version recorded by an earlier version of the site. Kept exactly as it was saved. */
export interface EarlierVersion {
  pack: string;
  version: string;
  createdAt: string;
  note?: string;
  changes?: string[];
}
