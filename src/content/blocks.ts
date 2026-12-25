import { type Text, sentences, standIn, t, tr } from '../i18n/core';
import type { Answers } from '../model/types';

export { count, every, span, t } from '../i18n/core';

/**
 * Intermediate document format. Policies are written once as blocks and
 * rendered to both DOCX and PDF. Text may contain **bold** spans.
 */
export type Block =
  | { t: 'h'; text: string }
  | { t: 'h3'; text: string }
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'ol'; items: string[] }
  | { t: 'table'; head: string[]; rows: string[][]; widths?: number[] }
  | { t: 'note'; text: string };

export interface PolicyDoc {
  id: string;
  code: string;
  title: string;
  blocks: Block[];
}

export interface Ctx {
  a: Answers;
  co: Text;
  legal: Text;
  owner: Text;
  ownerRole: Text;
  approver: Text;
  reportTo: Text;
  itParty: Text;
  platformName: Text;
  pm: Text;
  remote: boolean;
  us: boolean;
  uk: boolean;
  eu: boolean;
  personal: boolean;
  health: boolean;
  cards: boolean;
  fci: boolean;
  reviewText: Text;
  privacyLaw: Text;
  /** Titles of every policy in the generated set, filled in by assemble() */
  docTitles: string[];
}

export function makeCtx(a: Answers): Ctx {
  const co = a.companyName.trim() || standIn('the Company');
  const platformName =
    a.platform === 'm365'
      ? 'Microsoft 365'
      : a.platform === 'google'
        ? 'Google Workspace'
        : a.platform === 'mixed'
          ? standIn('Microsoft 365 and Google Workspace')
          : t('our email and document platform');
  const us = a.jurisdiction === 'us';
  const uk = a.jurisdiction === 'uk';
  const eu = a.jurisdiction === 'eu';
  const privacyLaw = eu
    ? t('the EU General Data Protection Regulation (GDPR) and applicable national law')
    : uk
      ? t('the UK GDPR and the Data Protection Act 2018')
      : us
        ? t('applicable US federal and state privacy and data breach laws')
        : t('applicable data protection and privacy laws');
  const owner = a.policyOwner.trim() || standIn('the Policy Owner');
  return {
    a,
    co,
    legal: a.legalName.trim() || co,
    owner,
    ownerRole: a.policyOwnerTitle.trim() ? `${owner} (${a.policyOwnerTitle.trim()})` : owner,
    approver: a.approver.trim() || a.policyOwner.trim() || standIn('management'),
    reportTo: a.securityEmail.trim() ? t`${owner} at ${a.securityEmail.trim()}` : owner,
    itParty: a.itSupport === 'msp' ? a.mspName.trim() || standIn('our IT service provider') : owner,
    platformName,
    pm: a.passwordManager.trim() || t('the company-approved password manager'),
    remote: a.workLocation !== 'office',
    us,
    uk,
    eu,
    personal: a.handlesPersonal,
    health: a.handlesHealth,
    cards: a.handlesCards,
    fci: a.handlesFci,
    reviewText: a.reviewCycle === '6' ? t('every six months') : t('at least once a year'),
    privacyLaw,
    docTitles: [],
  };
}

type Maybe = Text | false | null | undefined;
const list = (items: Maybe[]): string[] => items.filter((i): i is Text => Boolean(i)).map(tr);

// Text is put into the current language here, so the blocks themselves hold finished strings.
export const h = (text: Text): Block => ({ t: 'h', text: tr(text) });
export const h3 = (text: Text): Block => ({ t: 'h3', text: tr(text) });
export const p = (text: Text): Block => ({ t: 'p', text: tr(text) });
export const ul = (...items: Maybe[]): Block => ({ t: 'ul', items: list(items) });
export const ol = (...items: Maybe[]): Block => ({ t: 'ol', items: list(items) });
export const note = (text: Text): Block => ({ t: 'note', text: tr(text) });
export const table = (head: Text[], rows: Text[][], widths?: number[]): Block => ({ t: 'table', head: head.map(tr), rows: rows.map((r) => r.map(tr)), widths });

/** Flatten conditional blocks: when(cond, ...blocks) */
export function when(cond: boolean, ...blocks: Block[]): Block[] {
  return cond ? blocks : [];
}

export function scope(c: Ctx, extra?: Text): Block[] {
  return [
    h('Scope'),
    p(
      sentences(
        t`This policy applies to everyone who works for or on behalf of ${c.co}, including employees, contractors, temporary staff and anyone else given access to our systems or information.`,
        extra,
      ),
    ),
  ];
}

export function enforcement(c: Ctx): Block[] {
  return [
    h('Compliance and exceptions'),
    p(
      `Breaking this policy may lead to disciplinary action, up to and including termination of employment or contract, and may be reported to the authorities where the law requires it.`,
    ),
    p(
      t`Any exception must be requested in writing from ${c.owner}, approved by ${c.approver}, recorded with a reason and an end date, and reviewed when it expires.`,
    ),
  ];
}

export function review(c: Ctx): Block[] {
  return [
    h('Review'),
    p(
      t`${c.owner} reviews this policy ${c.reviewText}, and also after a security incident, a significant change to how we work, or a change in the law. When it changes, we issue a new dated set, which replaces this one.`,
    ),
  ];
}

// ---------------------------------------------------------------- wording for numbers

/** A safe whole number from a stored answer, falling back to a default. */
export function num(v: unknown, fallback: number, min = 0): number {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min ? n : fallback;
}
