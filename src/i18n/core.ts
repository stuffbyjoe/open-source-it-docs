/**
 * Translation core. No React here, so the document generator and the scripts can use it too.
 *
 * English text in the code is the key. Values are kept out of the key as {0}, {1}…, so
 * what a customer types is never part of the text we translate: their answers are put into
 * the finished sentence in the browser.
 *
 *   t`Passwords must be at least ${n} characters.`   a phrase, resolved later
 *   ui`Version ${v} is current.`                     the same, resolved to a string now
 *   msg('Yes')                                       marks text that is resolved elsewhere
 *
 * Inside a template, a plain string or number is a value. A phrase made with t, count,
 * every or span becomes part of the sentence, so translators see it whole and
 * grammar such as "within 5 days" comes out right.
 */

export type Lang = string;

/** A value that reads differently in English ("five") than in translations ("5"). */
interface NumberWord {
  en: string;
  other: string;
}
type Arg = string | NumberWord | Phrase;

export class Phrase {
  constructor(
    readonly key: string,
    readonly args: Arg[] = [],
    /** Translated on its own and used as a value, such as a stand-in for a missing name */
    readonly atom = false,
  ) {}
  toString(): string {
    return tr(this);
  }
}

export type Text = string | Phrase;

type Catalog = Record<string, string>;
const catalogs: Record<Lang, Catalog> = {};
let current: Lang = 'en';

/** Set by the tests to see every lookup. */
export const probe: { onLookup?: (key: string, found: boolean) => void } = {};

export const getLang = (): Lang => current;
export function setCurrentLang(l: Lang) {
  current = l;
}
export const addCatalog = (l: Lang, c: Catalog) => {
  catalogs[l] = c;
};

/** Run something in another language. The function must be synchronous. */
export function withLang<T>(l: Lang, fn: () => T): T {
  const before = current;
  current = l;
  try {
    return fn();
  } finally {
    current = before;
  }
}

function lookup(key: string): { text: string; translated: boolean } {
  if (current === 'en') return { text: key, translated: false };
  const cat = catalogs[current];
  const hit = cat && Object.prototype.hasOwnProperty.call(cat, key) ? cat[key] : undefined;
  probe.onLookup?.(key, hit !== undefined);
  return hit === undefined ? { text: key, translated: false } : { text: hit, translated: true };
}

/** The finished text in the current language. Anything without a translation stays in English. */
export function tr(x: Text): string {
  if (typeof x === 'string') return lookup(x).text;
  const { text, translated } = lookup(x.key);
  return text.replace(/\{(\d+)\}/g, (all, i) => {
    const a = x.args[Number(i)];
    if (a === undefined) return all;
    if (a instanceof Phrase) return tr(a);
    if (typeof a === 'string') return a;
    return translated ? a.other : a.en;
  });
}

type Hole = Text | number | null | undefined;

function build(first: string | TemplateStringsArray, holes: Hole[]): Phrase {
  if (typeof first === 'string') return new Phrase(first);
  let key = first[0];
  const args: Arg[] = [];
  holes.forEach((hole, i) => {
    if (hole instanceof Phrase && !hole.atom) {
      const base = args.length;
      key += hole.key.replace(/\{(\d+)\}/g, (_, n) => `{${base + Number(n)}}`);
      args.push(...hole.args);
    } else if (hole !== '' && hole !== null && hole !== undefined) {
      key += `{${args.length}}`;
      args.push(typeof hole === 'number' ? String(hole) : hole);
    }
    key += first[i + 1];
  });
  return new Phrase(key, args);
}

export function t(first: string | TemplateStringsArray, ...holes: Hole[]): Phrase {
  return build(first, holes);
}
export function ui(first: string | TemplateStringsArray, ...holes: Hole[]): string {
  return tr(build(first, holes));
}
export const msg = (s: string): string => s;
/** Default wording used where a name would go. */
export const standIn = (s: string): Phrase => new Phrase(s, [], true);

/** Something a customer typed, used on its own. It is never looked up, even if it matches wording of ours. */
export const asTyped = (s: string): Phrase => new Phrase('{0}', [s], true);

/** Whole sentences, each translated on its own, joined with spaces. */
export const sentences = (...parts: (Text | false | null | undefined)[]): string =>
  parts
    .filter((p): p is Text => Boolean(p))
    .map(tr)
    .join(' ');

// ---------------------------------------------------------------- numbers

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** "1 day", "14 days", "five working days" style counts. Small numbers are spelled out in English. */
export function count(n: number, unit: string, words = true): Phrase {
  const en = words && n <= 10 ? WORDS[n] : String(n);
  return new Phrase(`{0} ${n === 1 ? unit.replace(/s$/, '') : unit}`, [{ en, other: String(n) }]);
}

/** "every month", "every three months", "once a year", "every 18 months" */
export function every(months: number): Phrase {
  if (months === 1) return new Phrase('every month');
  if (months === 12) return new Phrase('once a year');
  if (months === 24) return new Phrase('every two years');
  return t`every ${count(months, 'months')}`;
}

/** Bare duration for "within X" or "kept for X": months that are whole years read as years. */
export function span(months: number): Phrase {
  return months % 12 === 0 ? count(months / 12, 'years') : count(months, 'months');
}
