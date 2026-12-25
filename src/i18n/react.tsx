import { Fragment, useSyncExternalStore, type ReactNode } from 'react';
import { addCatalog, getLang, setCurrentLang, ui, type Lang } from './core';
import LANGUAGES from './languages.json';

export interface Language {
  code: Lang;
  /** The language's name in that language */
  name: string;
}

const KEY = 'ositd.lang';
const PREVIEW_KEY = 'ositd.langPreview';

// Translations are written by `npm run translate` (part of the build). A language file is
// downloaded only when someone chooses that language.
const status = Object.values(import.meta.glob<{ default: { ready: string[] } }>('./built/status.json', { eager: true }))[0]?.default ?? { ready: [] };
const files = import.meta.glob<{ default: Record<string, string> }>('./built/??.json');

/** ?languages=preview shows languages that are being checked before launch; ?languages=live hides them again. */
function previewing(): boolean {
  try {
    const q = new URLSearchParams(window.location.search).get('languages');
    if (q === 'preview') window.localStorage.setItem(PREVIEW_KEY, '1');
    if (q === 'live') window.localStorage.removeItem(PREVIEW_KEY);
    return window.localStorage.getItem(PREVIEW_KEY) === '1';
  } catch {
    return false;
  }
}

const showPreview = typeof window !== 'undefined' && previewing();

/** English, plus every language that is switched on and fully translated. */
export const AVAILABLE: Language[] = [
  { code: 'en', name: 'English' },
  ...LANGUAGES.filter((l) => status.ready.includes(l.code) && (l.status === 'on' || (l.status === 'preview' && showPreview))).map(({ code, name }) => ({ code, name })),
];
export const languageName = (code: Lang): string => AVAILABLE.find((l) => l.code === code)?.name ?? 'English';
export const multilingual = AVAILABLE.length > 1;

const loaded = new Set<Lang>(['en']);

/** Fetch a language if it is not here yet. Throws if it cannot be fetched. */
export async function loadLang(code: Lang): Promise<void> {
  if (loaded.has(code)) return;
  const file = files[`./built/${code}.json`];
  if (!file || !AVAILABLE.some((l) => l.code === code)) throw new Error(ui('These documents use a language that is not available right now.'));
  addCatalog(code, (await file()).default);
  loaded.add(code);
}

const listeners = new Set<() => void>();

export async function chooseLang(code: Lang, remember = true): Promise<void> {
  await loadLang(code);
  setCurrentLang(code);
  document.documentElement.lang = code;
  if (remember) {
    try {
      window.localStorage.setItem(KEY, code);
    } catch {
      /* private mode: applies for this visit only */
    }
  }
  listeners.forEach((l) => l());
}

/** The site opens in English unless this visitor has picked another language before. Falls back to English if anything fails. */
export async function startLang(): Promise<void> {
  let wanted: Lang | undefined;
  try {
    wanted = window.localStorage.getItem(KEY) ?? undefined;
  } catch {
    /* storage off */
  }
  if (!wanted || wanted === 'en' || !AVAILABLE.some((l) => l.code === wanted)) return;
  await chooseLang(wanted, false).catch(() => undefined);
}

/** The current language. A component that uses this is drawn again when the language changes. */
export const useLang = (): Lang =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    getLang,
    () => 'en',
  );

/**
 * A translated sentence with links or bold text in it: "See <a>how it works</a>."
 * Only the tags listed in `tags` do anything; everything else is shown as plain text.
 */
export function Rich({ text, tags }: { text: string; tags: Record<string, (inner: string) => ReactNode> }) {
  const parts = text.split(new RegExp(`(<(?:${Object.keys(tags).join('|')})>.*?</[a-z]+>)`));
  return (
    <>
      {parts.map((part, i) => {
        const m = /^<([a-z]+)>(.*)<\/\1>$/.exec(part);
        return <Fragment key={i}>{m && tags[m[1]] ? tags[m[1]](m[2]) : part}</Fragment>;
      })}
    </>
  );
}

export const strong = (s: string) => <strong>{s}</strong>;
