import type { Answers } from '../model/types';

/**
 * Affiliate recommendations. Each one is tied to a gap the readiness checklist
 * already raises, and is only shown when its link is configured in the
 * environment. Policies and generated documents never name a product.
 */
export interface Affiliate {
  id: string;
  name: string;
  url: string;
  /** Which question it helps answer */
  field: keyof Answers;
  /** What it solves, in the reader's terms */
  need: string;
  blurb: string;
  /** True when the user's answers show they still need this kind of tool */
  needed: (a: Answers) => boolean;
}

const env = import.meta.env;

interface Def extends Omit<Affiliate, 'url'> {
  envKey: string;
}

const ALL: Def[] = [
  {
    id: '1password',
    envKey: 'VITE_AFFILIATE_1PASSWORD_URL',
    name: '1Password Business',
    field: 'passwordManager',
    need: 'A password manager',
    blurb: 'Shared vaults for the team, works on every device, and makes the long, unique passwords your policy asks for painless.',
    needed: (a) => !a.passwordManager.trim(),
  },
  {
    id: 'bitdefender',
    envKey: 'VITE_AFFILIATE_BITDEFENDER_URL',
    name: 'Bitdefender for business',
    field: 'antiMalware',
    need: 'Malware protection',
    blurb: 'Anti-malware for every laptop and phone, managed from one place, so you can show it is switched on everywhere.',
    needed: (a) => !a.antiMalware.trim(),
  },
];

export const AFFILIATES: Affiliate[] = ALL.map(({ envKey, ...a }) => ({ ...a, url: ((env as Record<string, string | undefined>)[envKey] ?? '').trim() })).filter((a) =>
  /^https:\/\//.test(a.url),
);

export const affiliateFor = (field: keyof Answers) => AFFILIATES.find((a) => a.field === field);

export const DISCLOSURE = 'Affiliate link: we may earn a commission if you buy, at no cost to you. We only list tools we would recommend anyway.';
