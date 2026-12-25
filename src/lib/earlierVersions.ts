import type { EarlierVersion } from '../model/types';
import type { HistoryRow } from '../generate/meta';

/** Our own labels are questions ("Where do people work?"), so the punctuation is dropped in a list. */
const list = (changes: string[]) => changes.map((c) => c.replace(/\s*\?$/, '')).join('; ');

function describe(v: EarlierVersion): string {
  const note = v.note?.trim();
  if (note) return note;
  if (v.version === '1.0') return 'First issue.';
  return v.changes?.length ? `Updated: ${list(v.changes)}.` : 'Reviewed, no changes.';
}

const order = (v: string) => v.split('.').map(Number).reduce((n, x) => n * 1000 + x, 0);

/** The General set's recorded versions from an older saved file, oldest first, for the end of each document. */
export function earlierVersions(all: EarlierVersion[]): HistoryRow[] {
  return all
    .filter((v) => v.pack === 'general')
    .sort((a, b) => order(a.version) - order(b.version))
    .map((v) => ({ version: v.version, date: v.createdAt.slice(0, 10), description: describe(v) }));
}
