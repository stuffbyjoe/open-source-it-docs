/**
 * Prepares the site's languages. Runs at the start of every `npm run build`.
 *
 *   - Finds all the English text (scripts/i18n-strings.mjs). Customers' answers are never part of it.
 *   - Reuses translations we already have: first the checked ones in src/i18n/locales, then
 *     the ones already published by the live site or the staging copy (/i18n/de.json and so on).
 *     So what staging translates is not paid for again when it goes live.
 *   - Sends DeepL only what is missing, and only when the live site or the "staging" branch is
 *     built with DEEPL_API_KEY set.
 *   - Writes src/i18n/built (used by the site) and public/i18n (published for the next build).
 *
 * This script never fails a build. If DeepL is down or the allowance is used up, a language
 * that is not complete enough stays out of the menu and the site works in English as before.
 *
 * Languages are switched on and off in src/i18n/languages.json: "on", "preview" (translated,
 * but shown only after opening the site with ?languages=preview) or "off". A language with
 * a "from" date is skipped until that day, so new ones start after DeepL's allowance resets.
 */
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { collectStrings } from './i18n-strings.mjs';

/** Share of the text that must be translated before a language is offered. */
const ENOUGH = 0.98;
const BATCH = 40;

const CONTEXT = 'Interface and documents of a website that writes IT security policies for small businesses. Tone: clear, plain and professional.';

// ---------------------------------------------------------------- text <-> XML

const TAG = /<\/?[a-z]+>/g;
const NUMBER_AFTER = /^ (?:(?:working |further )?(?:day|week|month|year|hour|minute)s?|characters|answers?|questions?|documents|versions?)\b/;
const NUMBER_BEFORE = /(?:[Vv]ersion|Page|of|every|within|least|Building|templates) $/;
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const unesc = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&');

/**
 * Values become tags that DeepL leaves alone. Each holds a stand-in ("14" or "Acme") so the
 * sentence around it gets the right grammar. **Bold** becomes <strong>.
 */
export function toXml(key) {
  let out = '';
  let last = 0;
  for (const m of key.matchAll(/<\/?[a-z]+>|\{(\d+)\}/g)) {
    out += esc(key.slice(last, m.index));
    out += m[1] === undefined ? m[0] : `<v${m[1]}>${NUMBER_AFTER.test(key.slice(m.index + m[0].length)) || NUMBER_BEFORE.test(key.slice(0, m.index)) ? '14' : 'Acme'}</v${m[1]}>`;
    last = m.index + m[0].length;
  }
  out += esc(key.slice(last));
  let open = false;
  return out.replace(/\*\*/g, () => ((open = !open) ? '<strong>' : '</strong>'));
}

export function fromXml(xml) {
  return unesc(xml.replace(/<v(\d+)>.*?<\/v\1>/gs, '{$1}').replace(/<\/?strong>/g, '**')).trim();
}

const signature = (s) => {
  const values = [...s.matchAll(/\{\d+\}/g)].map((m) => m[0]).sort();
  return JSON.stringify([values, (s.match(TAG) ?? []).sort(), (s.match(/\*\*/g) ?? []).length]);
};
/** A translation is used only if every value, link and bold marker came through. */
export const valid = (key, text) => typeof text === 'string' && text.trim() !== '' && signature(key) === signature(text);

// ---------------------------------------------------------------- DeepL

class Stop extends Error {}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function deepl(key, fetcher = fetch, pause = wait) {
  const base = process.env.DEEPL_API_URL || (key.endsWith(':fx') ? 'https://api-free.deepl.com' : 'https://api.deepl.com');
  return async (method, path, body) => {
    for (let attempt = 1; ; attempt++) {
      let res;
      try {
        res = await fetcher(base + path, {
          method,
          headers: { Authorization: `DeepL-Auth-Key ${key}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(60_000),
        });
      } catch (e) {
        if (attempt >= 4) throw new Stop(`DeepL could not be reached (${e.name})`);
        await pause(1000 * 2 ** attempt);
        continue;
      }
      if (res.ok) return res.status === 204 ? null : res.json();
      if (res.status === 456) throw new Stop('the DeepL allowance is used up');
      if (res.status === 401 || res.status === 403) throw new Stop('DeepL did not accept DEEPL_API_KEY');
      if ((res.status === 429 || res.status >= 500) && attempt < 5) {
        await pause(1000 * 2 ** attempt);
        continue;
      }
      const e = new Error(`DeepL answered ${res.status}`);
      e.status = res.status;
      throw e;
    }
  };
}

/** Adds what is missing to `have`. Keeps everything received so far if DeepL stops part way. */
export async function fill(lang, missing, have, call, log = console.log) {
  const chars = missing.reduce((n, s) => n + s.length, 0);
  const usage = await call('GET', '/v2/usage');
  const left = usage.character_limit - usage.character_count;
  if (left < chars) throw new Stop(`${lang.name} needs about ${chars} characters and the DeepL allowance has ${left} left`);

  let glossary;
  // Not every language supports these, so they are dropped if DeepL refuses them.
  let extras = { formality: 'prefer_more', model_type: 'prefer_quality_optimized' };
  const send = async (texts) => {
    const body = {
      text: texts.map(toXml),
      source_lang: 'EN',
      target_lang: lang.deepl,
      tag_handling: 'xml',
      ignore_tags: Array.from({ length: 10 }, (_, i) => `v${i}`),
      context: CONTEXT,
      ...extras,
      ...(glossary ? { glossary_id: glossary } : {}),
    };
    let answer;
    try {
      answer = await call('POST', '/v2/translate', body);
    } catch (e) {
      if (e.status !== 400) throw e;
      if (!glossary) {
        if (!Object.keys(extras).length) throw e;
        log('  continuing without the formal tone setting');
        extras = {};
        return send(texts);
      }
      log('  continuing without the glossary');
      await call('DELETE', `/v2/glossaries/${glossary}`).catch(() => undefined);
      glossary = undefined;
      return send(texts);
    }
    const { translations } = answer;
    texts.forEach((key, i) => {
      const text = fromXml(translations[i]?.text ?? '');
      if (valid(key, text)) have[key] = text;
      else log(`  not used, a value or link was lost: ${key.slice(0, 80)}`);
    });
  };
  const sendAll = async (texts) => {
    for (let i = 0; i < texts.length; i += BATCH) await send(texts.slice(i, i + BATCH));
  };

  // Document titles first. They then go into a glossary, so a sentence that mentions
  // "the Incident Response Policy" uses the same name as the document itself.
  const isTitle = (s) => /^[A-Z][\w ,&-]+ (?:Policy|Checklist|Log|Addendum)$/.test(s);
  await sendAll(missing.filter(isTitle));
  const titles = Object.entries(have).filter(([k]) => isTitle(k));
  if (titles.length) {
    try {
      const made = await call('POST', '/v2/glossaries', {
        name: `opensourceitdocs-${lang.code}`,
        source_lang: 'en',
        target_lang: lang.deepl.slice(0, 2).toLowerCase(),
        entries: titles.map(([k, v]) => `${k}\t${v}`).join('\n'),
        entries_format: 'tsv',
      });
      glossary = made.glossary_id;
    } catch (e) {
      if (e instanceof Stop) throw e;
      log(`  continuing without a glossary (${e.message})`);
    }
  }
  try {
    await sendAll(missing.filter((s) => !isTitle(s)));
  } finally {
    if (glossary) await call('DELETE', `/v2/glossaries/${glossary}`).catch(() => undefined);
  }
}

// ---------------------------------------------------------------- the build step

const readJson = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return {};
  }
};

/** Where finished translations may already be published: the live site, then the staging copy. */
export function places(env) {
  const live = env.URL?.startsWith('https://') ? env.URL : 'https://opensourceitdocs.com';
  return [live, `https://staging--${env.SITE_NAME || 'opensourceitdocs'}.netlify.app`];
}

/** Other branches, preview deploys and pull requests reuse translations but never spend characters. */
export const maySpend = (env) => Boolean(env.DEEPL_API_KEY) && (!env.NETLIFY || env.CONTEXT === 'production' || (env.CONTEXT === 'branch-deploy' && env.BRANCH === 'staging'));

/**
 * What a site has published for a language. `sure` is false when we could not find out, so
 * the caller does not pay DeepL again for text that may already be translated.
 */
export async function published(site, code, fetcher = fetch, pause = wait) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetcher(`${site}/i18n/${code}.json`, { signal: AbortSignal.timeout(20_000) });
      if (res.ok) return { texts: await res.json(), sure: true };
      if (res.status === 404) return { texts: {}, sure: true };
    } catch {
      /* try again */
    }
    if (attempt < 3) await pause(1000 * 2 ** attempt);
  }
  return { texts: {}, sure: false };
}

/** Only current text, only valid translations, in a steady order. Earlier sources win. */
export function merge(strings, ...sources) {
  const out = {};
  for (const s of strings) {
    const hit = sources.find((src) => Object.prototype.hasOwnProperty.call(src, s) && valid(s, src[s]));
    if (hit) out[s] = hit[s];
  }
  return out;
}

/** Switched on, and past its start date if it has one. */
export const due = (languages, today) => languages.filter((l) => l.status !== 'off' && (!l.from || l.from <= today));

async function main() {
  const env = process.env;
  const languages = due(JSON.parse(readFileSync('src/i18n/languages.json', 'utf8')), new Date().toISOString().slice(0, 10));
  const { strings } = collectStrings();
  const call = maySpend(env) ? deepl(env.DEEPL_API_KEY.trim()) : null;

  for (const dir of ['src/i18n/built', 'public/i18n']) {
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
  }

  const ready = [];
  let stopped = '';
  for (const lang of languages) {
    const found = await Promise.all(places(env).map((site) => published(site, lang.code)));
    const sure = found.every((f) => f.sure);
    const have = merge(strings, readJson(`src/i18n/locales/${lang.code}.json`), ...found.map((f) => f.texts));
    const missing = strings.filter((s) => !(s in have));
    if (missing.length && call && !sure) console.warn(`languages: ${lang.name}, could not check for existing translations, so DeepL was not asked. Deploy again to retry.`);
    if (missing.length && call && sure && !stopped) {
      console.log(`languages: ${lang.name}, asking DeepL for ${missing.length} of ${strings.length} texts`);
      try {
        await fill(lang, missing, have, call);
      } catch (e) {
        console.warn(`languages: stopped, ${e.message}`);
        if (e instanceof Stop) stopped = e.message;
      }
    }
    const share = Object.keys(have).length / strings.length;
    if (share >= ENOUGH) ready.push(lang.code);
    console.log(`languages: ${lang.name} ${(share * 100).toFixed(1)}% translated${share >= ENOUGH ? '' : ', not offered yet'}`);
    const json = JSON.stringify(merge(strings, have), null, 1);
    writeFileSync(`src/i18n/built/${lang.code}.json`, json);
    writeFileSync(`public/i18n/${lang.code}.json`, json);
  }
  writeFileSync('src/i18n/built/status.json', JSON.stringify({ ready }));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  try {
    await main();
  } catch (e) {
    console.warn(`languages: skipped, the site is built in English only (${e.message})`);
    try {
      mkdirSync('src/i18n/built', { recursive: true });
      writeFileSync('src/i18n/built/status.json', JSON.stringify({ ready: [] }));
    } catch {
      /* nothing more to do */
    }
  }
}
