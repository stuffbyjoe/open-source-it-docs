import { msg } from '../i18n/core';
import type { Answers } from './types';

export type FieldType = 'text' | 'email' | 'url' | 'select' | 'check' | 'date' | 'textarea' | 'number' | 'yesno';

export interface Field {
  key: keyof Answers;
  label: string;
  help?: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  /** Only show when this returns true */
  when?: (a: Answers) => boolean;
  placeholder?: string;
  required?: boolean;
  /** For number fields */
  unit?: string;
  min?: number;
  max?: number;
}

export interface Section {
  id: string;
  title: string;
  /** Short name for the jump links at the top of the form */
  nav: string;
  intro: string;
  fields: Field[];
}

export const SECTIONS: Section[] = [
  {
    id: 'business',
    title: 'Your business',
    nav: 'Business',
    intro: 'This goes on the cover of every policy.',
    fields: [
      { key: 'companyName', label: 'Business name', type: 'text', required: true, placeholder: 'Harbor Lane Dental' },
      { key: 'legalName', label: 'Registered legal name', help: 'Leave blank if it is the same as above.', type: 'text' },
      { key: 'address', label: 'Business address', type: 'textarea' },
      { key: 'website', label: 'Website', type: 'url', placeholder: 'https://' },
      {
        key: 'jurisdiction',
        label: 'Where is the business based?',
        help: 'This decides which privacy and breach laws the policies refer to.',
        type: 'select',
        options: [
          { value: 'us', label: 'United States' },
          { value: 'uk', label: 'United Kingdom' },
          { value: 'eu', label: 'European Union' },
          { value: 'other', label: 'Somewhere else' },
        ],
      },
      { key: 'region', label: 'State or country', type: 'text', placeholder: 'e.g. Texas, or Romania' },
      {
        key: 'staffCount',
        label: 'How many people work here, including you?',
        type: 'select',
        options: [
          { value: '1-5', label: '1 to 5' },
          { value: '6-15', label: '6 to 15' },
          { value: '16-50', label: '16 to 50' },
          { value: '51+', label: 'More than 50' },
        ],
      },
    ],
  },
  {
    id: 'people',
    title: 'Who is responsible',
    nav: 'People',
    intro: 'In a small business one person often wears all of these hats. That is fine.',
    fields: [
      { key: 'policyOwner', label: 'Policy owner', help: 'The person who keeps these policies up to date.', type: 'text', required: true },
      { key: 'policyOwnerTitle', label: 'Policy owner’s job title', type: 'text', placeholder: 'Office Manager' },
      { key: 'approver', label: 'Approved by', help: 'Usually the owner or managing director.', type: 'text' },
      { key: 'approverTitle', label: 'Approver’s job title', type: 'text', placeholder: 'Managing Director' },
      { key: 'securityEmail', label: 'Email for reporting security problems', type: 'email', placeholder: 'security@yourbusiness.com' },
      {
        key: 'itSupport',
        label: 'Who looks after your IT?',
        type: 'select',
        options: [
          { value: 'inhouse', label: 'We do it ourselves' },
          { value: 'msp', label: 'An outside IT company' },
        ],
      },
      { key: 'mspName', label: 'Name of your IT company', type: 'text', when: (a) => a.itSupport === 'msp' },
    ],
  },
  {
    id: 'tech',
    title: 'How you work',
    nav: 'How you work',
    intro: 'Answer for how things are today. You can change any answer later and download a new set.',
    fields: [
      {
        key: 'platform',
        label: 'Email and documents live in',
        type: 'select',
        options: [
          { value: 'm365', label: 'Microsoft 365' },
          { value: 'google', label: 'Google Workspace' },
          { value: 'mixed', label: 'A mix of both' },
          { value: 'other', label: 'Something else' },
        ],
      },
      {
        key: 'workLocation',
        label: 'Where do people work?',
        type: 'select',
        options: [
          { value: 'office', label: 'In the office only' },
          { value: 'hybrid', label: 'Office and home' },
          { value: 'remote', label: 'Fully remote' },
        ],
      },
      { key: 'vpn', label: 'Do you use a VPN for remote access?', type: 'yesno', when: (a) => a.workLocation !== 'office' },
    ],
  },
  {
    id: 'data',
    title: 'What information you handle',
    nav: 'Information',
    intro: 'Check everything that applies. Each one adds the sections your policies need for it.',
    fields: [
      { key: 'handlesPersonal', label: 'Personal details of customers or staff', type: 'check' },
      { key: 'handlesHealth', label: 'Health or medical information', type: 'check' },
      { key: 'handlesCards', label: 'Credit or debit card payments', type: 'check' },
      { key: 'handlesFci', label: 'Information from US government contracts', type: 'check' },
    ],
  },
  {
    id: 'backups',
    title: 'Backups',
    nav: 'Backups',
    intro: 'The numbers below are common starting points. Change them to match what you actually do; they are written into your Backup and Recovery Policy.',
    fields: [
      {
        key: 'hasBackups',
        label: 'Do you have working backups today?',
        type: 'select',
        options: [
          { value: 'yes', label: 'Yes, for everything important' },
          { value: 'partial', label: 'For some systems only' },
          { value: 'no', label: 'Not yet' },
        ],
      },
      { key: 'backupMethod', label: 'Backup service or method', type: 'text', placeholder: 'e.g. Datto SaaS Protection, Veeam to Wasabi, Acronis Cyber Protect' },
      {
        key: 'backupFrequency',
        label: 'How often do backups run?',
        type: 'select',
        options: [
          { value: 'continuous', label: 'Continuously' },
          { value: 'daily', label: 'Every day' },
          { value: 'weekly', label: 'Every week' },
        ],
      },
      { key: 'backupRetentionDays', label: 'How long are backups kept?', type: 'number', unit: msg('days'), min: 1, max: 3650 },
      { key: 'backupMonthlyMonths', label: 'How long are monthly backup copies kept?', help: 'Enter 0 if you do not keep monthly copies.', type: 'number', unit: msg('months'), min: 0, max: 120 },
      { key: 'backupOffsite', label: 'Is one copy kept off-site or in a separate cloud account?', type: 'yesno' },
      { key: 'backupImmutable', label: 'Is one copy protected from being deleted or changed?', help: 'Sometimes called immutable or offline backup. It is what saves you from ransomware.', type: 'yesno' },
      { key: 'restoreTestMonths', label: 'Test restoring files every', type: 'number', unit: msg('months'), min: 1, max: 24 },
      { key: 'rpoHours', label: 'Most recent work you could afford to lose', help: 'Your backups need to run at least this often.', type: 'number', unit: msg('hours'), min: 1, max: 720 },
      { key: 'rtoDays', label: 'Email and files must be working again within', type: 'number', unit: 'working days', min: 1, max: 30 },
    ],
  },
  {
    id: 'access',
    title: 'Sign-in and passwords',
    nav: 'Sign-in',
    intro: 'These go into your Access Control and Authentication Policy.',
    fields: [
      {
        key: 'mfaStatus',
        label: 'Is multi-factor authentication (MFA) turned on?',
        help: 'A code or app prompt as well as a password.',
        type: 'select',
        options: [
          { value: 'all', label: 'Yes, for every account' },
          { value: 'some', label: 'For some accounts' },
          { value: 'none', label: 'Not yet' },
        ],
      },
      { key: 'passwordManager', label: 'Password manager you use', help: 'Leave blank if you do not use one yet. The policy will still require one.', type: 'text', placeholder: 'e.g. Bitwarden, 1Password' },
      { key: 'passwordMinLength', label: 'Minimum password length', type: 'number', unit: msg('characters'), min: 8, max: 64 },
      { key: 'screenLockMinutes', label: 'Screens lock automatically after', type: 'number', unit: msg('minutes'), min: 1, max: 60 },
      { key: 'roleChangeDays', label: 'Remove access someone no longer needs within', help: 'After they change role.', type: 'number', unit: 'working days', min: 1, max: 30 },
      { key: 'accessReviewMonths', label: 'Review who has access to what every', type: 'number', unit: msg('months'), min: 1, max: 24 },
    ],
  },
  {
    id: 'devices',
    title: 'Devices',
    nav: 'Devices',
    intro: 'These go into your Device and Endpoint Security Policy.',
    fields: [
      {
        key: 'byod',
        label: 'Can staff use their own phones or laptops for work?',
        type: 'select',
        options: [
          { value: 'no', label: 'No, company devices only' },
          { value: 'limited', label: 'Phones for email and chat only' },
          { value: 'yes', label: 'Yes, with conditions' },
        ],
      },
      {
        key: 'diskEncryption',
        label: 'Are laptops and phones encrypted?',
        help: 'BitLocker on Windows, FileVault on Mac. Phones with a passcode usually are.',
        type: 'select',
        options: [
          { value: 'all', label: 'Yes, all of them' },
          { value: 'some', label: 'Some of them' },
          { value: 'none', label: 'Not yet' },
        ],
      },
      { key: 'antiMalware', label: 'Anti-malware you use', type: 'text', placeholder: 'e.g. Microsoft Defender' },
      { key: 'deviceManagement', label: 'Device management tool', help: 'Lets you lock or wipe a lost laptop. Leave blank if you do not have one.', type: 'text', placeholder: 'e.g. Microsoft Intune' },
      { key: 'lostDeviceHours', label: 'Staff must report a lost device within', type: 'number', unit: msg('hours'), min: 1, max: 72 },
    ],
  },
  {
    id: 'updates',
    title: 'Software updates',
    nav: 'Updates',
    intro: 'These go into your Patch and Vulnerability Management Policy.',
    fields: [
      { key: 'autoUpdates', label: 'Are automatic updates switched on?', type: 'yesno' },
      { key: 'patchCriticalDays', label: 'Install critical security updates within', help: '14 days or fewer is a common requirement.', type: 'number', unit: msg('days'), min: 1, max: 90 },
      { key: 'patchOtherDays', label: 'Install other security updates within', type: 'number', unit: msg('days'), min: 1, max: 180 },
      { key: 'patchEmergencyHours', label: 'Install emergency fixes within', type: 'number', unit: msg('hours'), min: 1, max: 168 },
    ],
  },
  {
    id: 'incidents',
    title: 'Incidents and insurance',
    nav: 'Incidents',
    intro: 'These go into your Incident Response Policy.',
    fields: [
      { key: 'cyberInsurance', label: 'Do you have cyber insurance?', type: 'yesno' },
      { key: 'insurerName', label: 'Insurer', type: 'text', when: (a) => a.cyberInsurance },
      { key: 'insurerHotline', label: 'Insurer’s incident hotline', type: 'text', placeholder: 'Phone number', when: (a) => a.cyberInsurance },
      { key: 'incidentReviewDays', label: 'Review what happened after an incident within', type: 'number', unit: msg('days'), min: 1, max: 90 },
      { key: 'exerciseMonths', label: 'Practice the incident and continuity plans every', type: 'number', unit: msg('months'), min: 1, max: 36 },
    ],
  },
  {
    id: 'training',
    title: 'Training',
    nav: 'Training',
    intro: 'These go into your Security Awareness Training Policy.',
    fields: [
      { key: 'trainingProvider', label: 'Training course or provider', help: 'Leave blank if you run your own.', type: 'text', placeholder: 'e.g. KnowBe4, NCSC Top Tips for Staff' },
      { key: 'newStarterTrainingDays', label: 'New starters complete training within', type: 'number', unit: 'working days', min: 1, max: 60 },
      { key: 'trainingMonths', label: 'Refresher training every', type: 'number', unit: msg('months'), min: 1, max: 24 },
      { key: 'phishingSims', label: 'Do you run practice phishing emails?', type: 'yesno' },
    ],
  },
  {
    id: 'records',
    title: 'Record keeping',
    nav: 'Records',
    intro: 'These go into your Data Retention and Disposal Policy. Check the first three with your accountant or lawyer; requirements vary by country and industry.',
    fields: [
      { key: 'accountingYears', label: 'Accounting and tax records are kept for', type: 'number', unit: msg('years'), min: 1, max: 30 },
      { key: 'employeeYears', label: 'Employee records are kept after someone leaves for', type: 'number', unit: msg('years'), min: 1, max: 30 },
      { key: 'customerYears', label: 'Customer contracts are kept after they end for', type: 'number', unit: msg('years'), min: 1, max: 30 },
      { key: 'incidentYears', label: 'Incident records are kept for', type: 'number', unit: msg('years'), min: 1, max: 30 },
      { key: 'logRetentionMonths', label: 'Security logs are kept for', type: 'number', unit: msg('months'), min: 1, max: 120 },
      { key: 'supplierReviewMonths', label: 'Review key suppliers every', type: 'number', unit: msg('months'), min: 1, max: 36 },
    ],
  },
  {
    id: 'review',
    title: 'Dates',
    nav: 'Dates',
    intro: 'Auditors look for a date the policies took effect and proof they get reviewed.',
    fields: [
      { key: 'effectiveDate', label: 'Policies take effect on', type: 'date' },
      {
        key: 'reviewCycle',
        label: 'Review the policies every',
        type: 'select',
        options: [
          { value: '12', label: '12 months' },
          { value: '6', label: '6 months' },
        ],
      },
    ],
  },
];

export const FIELD_LABELS: Record<string, string> = Object.fromEntries(SECTIONS.flatMap((s) => s.fields.map((f) => [f.key, f.label])));

export function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function defaultAnswers(): Answers {
  return {
    companyName: '',
    legalName: '',
    address: '',
    website: '',
    jurisdiction: 'us',
    region: '',
    staffCount: '1-5',
    policyOwner: '',
    policyOwnerTitle: '',
    approver: '',
    approverTitle: '',
    securityEmail: '',
    itSupport: 'inhouse',
    mspName: '',
    platform: 'm365',
    workLocation: 'hybrid',
    byod: 'limited',
    passwordManager: '',
    backupMethod: '',
    backupFrequency: 'daily',
    handlesPersonal: true,
    handlesHealth: false,
    handlesCards: false,
    handlesFci: false,
    reviewCycle: '12',
    effectiveDate: today(),

    hasBackups: 'yes',
    backupRetentionDays: 30,
    backupMonthlyMonths: 12,
    backupOffsite: true,
    backupImmutable: true,
    restoreTestMonths: 3,
    rpoHours: 24,
    rtoDays: 1,

    mfaStatus: 'all',
    passwordMinLength: 14,
    screenLockMinutes: 10,
    roleChangeDays: 5,
    accessReviewMonths: 6,

    diskEncryption: 'all',
    antiMalware: '',
    deviceManagement: '',
    lostDeviceHours: 1,
    vpn: false,

    autoUpdates: true,
    patchCriticalDays: 14,
    patchOtherDays: 30,
    patchEmergencyHours: 48,

    cyberInsurance: false,
    insurerName: '',
    insurerHotline: '',
    incidentReviewDays: 14,
    exerciseMonths: 12,

    newStarterTrainingDays: 5,
    trainingMonths: 12,
    phishingSims: false,
    trainingProvider: '',

    logRetentionMonths: 12,
    supplierReviewMonths: 12,

    accountingYears: 7,
    employeeYears: 6,
    customerYears: 6,
    incidentYears: 6,
  };
}

/**
 * Questions still showing the answer filled in for the user (yes/no, number and choice
 * questions only). The policies state these as fact, so the form asks people to confirm them.
 */
export function suggestedKeys(a: Answers, confirmed: string[] = []): string[] {
  const d = defaultAnswers();
  return SECTIONS.flatMap((s) => s.fields)
    .filter((f) => (f.type === 'yesno' || f.type === 'number' || f.type === 'select') && (!f.when || f.when(a)) && a[f.key] === d[f.key] && !confirmed.includes(f.key as string))
    .map((f) => f.key as string);
}
