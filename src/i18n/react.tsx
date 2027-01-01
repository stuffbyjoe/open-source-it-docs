import { availableLangs } from 'site-translation';

export { Rich, useLang } from 'site-translation/react';

export const languageName = (code: string): string => availableLangs().find((l) => l.code === code)?.name ?? 'English';
export const strong = (s: string) => <strong>{s}</strong>;
