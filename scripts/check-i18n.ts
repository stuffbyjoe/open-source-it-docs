/**
 * Checks the site's translations without calling DeepL. It invents a language by swapping
 * letters, and fails if any shared list of site text was missed by scripts/i18n-strings.mjs,
 * or if any of that language reaches the documents, which are always in English.
 *   npm run test:i18n
 */
// @ts-expect-error plain JavaScript module
import { collectStrings } from './i18n-strings.mjs';
import { addCatalog, probe, tr, withLang } from '../src/i18n/core';
import { NOT_COVERED } from '../src/content/seo';
import { FAQ, STEPS } from '../src/content/siteCopy';
import { SECTIONS, defaultAnswers } from '../src/model/questions';
import { buildBundle } from '../src/generate/bundle';

const CYR = 'абвгдежзийклмнопрстуфхцчшщ';
const fake = (s: string) => s.replace(/(<\/?[a-z]+>|\{\d+\})|[a-z]/g, (c, keep) => keep ?? CYR[c.charCodeAt(0) - 97]);
const strings: string[] = collectStrings().strings;
addCatalog('xx', Object.fromEntries(strings.map((s) => [s, fake(s)])));

const problems = new Set<string>();

// Words shown on the site from shared lists. Names that are the same in every language are allowed.
const SAME = new Set(['Microsoft 365', 'Google Workspace', 'VPN']);
probe.onLookup = (key, found) => {
  if (!found && !SAME.has(key) && /\s/.test(key)) problems.add(`Not translated: ${key.slice(0, 160)}`);
};
withLang('xx', () => {
  for (const s of SECTIONS) [s.title, s.nav, s.intro, ...s.fields.flatMap((f) => [f.label, f.help ?? '', f.unit ?? '', ...(f.options ?? []).map((o) => o.label)])].forEach((x) => x && tr(x));
  [...STEPS.flat(), ...FAQ.flat(), ...NOT_COVERED].forEach((x) => tr(x));
});
probe.onLookup = undefined;

// The whole download, made while the site is in the invented language.
const seen: string[] = [];
const answers = { ...defaultAnswers(), companyName: 'Check Ltd', policyOwner: 'Office Manager', handlesHealth: true, handlesCards: true, handlesFci: true };
let docs = 0;
await withLang('xx', () =>
  buildBundle({
    answers,
    issued: '2026-12-15T10:00:00Z',
    formats: { docx: true, pdf: true },
    versions: [{ pack: 'general', version: '1.0', createdAt: '2026-01-15T10:00:00Z', note: '', changes: [] }],
    renderPdf: async (def) => {
      const d = def as unknown as { header: () => unknown; footer: (a: number, b: number) => unknown };
      docs++;
      seen.push(JSON.stringify([def, d.header(), d.footer(1, 1)]));
      return new Uint8Array();
    },
  }).then((r) => seen.push(r.fileName)),
);
for (const s of seen) if (/[а-я]/.test(s)) problems.add(`A document is not in English: ${s.match(/.{0,60}[а-я].{0,60}/)?.[0]}`);
if (docs < 18) problems.add(`Expected at least 18 documents, got ${docs}`);

if (problems.size) {
  console.error([...problems].slice(0, 60).join('\n'));
  console.error(`\n${problems.size} translation problems.`);
  process.exit(1);
}
console.log(`Translation OK: ${strings.length} site texts, and ${docs} documents stayed in English.`);
