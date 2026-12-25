/**
 * Copies finished translations into src/i18n/locales, so they don't have to be paid for at DeepL.
 *
 *   npm run import-languages -- <folder with it.json, pl.json ...> [code ...]
 *
 * Only this site's own current text is copied. Anything else in the files is left out, and so is
 * any translation that lost a value or a link. Wording already in src/i18n/locales is kept.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { collectStrings } from './i18n-strings.mjs';
import { merge } from './translate.mjs';

const read = (path) => (existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {});
const [from, ...only] = process.argv.slice(2);
if (!from) {
  console.error('Usage: npm run import-languages -- <folder> [language codes]');
  process.exit(1);
}

const known = JSON.parse(readFileSync('src/i18n/languages.json', 'utf8')).map((l) => l.code);
const { strings } = collectStrings();
for (const code of readdirSync(from).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5))) {
  if (!known.includes(code) || (only.length && !only.includes(code))) continue;
  const path = `src/i18n/locales/${code}.json`;
  const out = merge(strings, read(path), read(join(from, `${code}.json`)));
  const sorted = Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)));
  writeFileSync(path, `${JSON.stringify(sorted, null, 2)}\n`);
  const missing = strings.filter((s) => !(s in out));
  console.log(`${code}: ${Object.keys(out).length} of ${strings.length} texts ready, ${missing.length} still to translate`);
  for (const s of missing) console.log(`  - ${s}`);
}
