import type { EarlierVersion, Workspace } from '../model/types';
import { defaultAnswers } from '../model/questions';
import { ui } from '../i18n/core';

/**
 * Everything is kept in this browser. The keys and the shape match earlier versions of the
 * site, so work saved before still opens.
 */
const WS_KEY = 'ositd.workspace.v1';
const VER_KEY = 'ositd.versions.v1';

/** Merge stored data over defaults so new questions added later get sensible values. Unknown fields are kept. */
function hydrate(raw: Partial<Workspace> | null | undefined): Workspace {
  return { updatedAt: new Date().toISOString(), ...raw, answers: { ...defaultAnswers(), ...(raw?.answers ?? {}) } };
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    throw new Error(ui('This browser would not let us save. Storage may be full or turned off. Download your data to keep a copy.'));
  }
}

export const loadWorkspace = (): Workspace => hydrate(readLocal<Partial<Workspace> | null>(WS_KEY, null));

export const saveWorkspace = (ws: Workspace) => writeLocal(WS_KEY, ws);

/** Versions recorded by earlier versions of the site, which had a version history. Read and kept, never added to. */
export const loadEarlierVersions = (): EarlierVersion[] => readLocal<EarlierVersion[]>(VER_KEY, []);

export function deleteEverything() {
  try {
    window.localStorage.removeItem(WS_KEY);
    window.localStorage.removeItem(VER_KEY);
  } catch {
    /* nothing to delete */
  }
}

/** True when this browser already holds work worth warning about before replacing. */
export function hasSavedWork(): boolean {
  const ws = readLocal<Partial<Workspace> | null>(WS_KEY, null);
  return loadEarlierVersions().length > 0 || Boolean(ws?.answers?.companyName?.trim());
}

/** Used by "Open saved progress" */
export function importAll(ws: Workspace, versions: EarlierVersion[]) {
  writeLocal(WS_KEY, hydrate(ws));
  writeLocal(VER_KEY, versions);
}
