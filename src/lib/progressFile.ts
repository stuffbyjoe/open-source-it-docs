import type { EarlierVersion, Workspace } from '../model/types';
import { safeFileName } from '../generate/meta';
import { msg, tr, ui } from '../i18n/core';

/**
 * A progress file holds everything needed to carry on later or on another
 * computer: the answers, and anything an older file held (logo, framework
 * answers, version history), which is kept as it was.
 * Format: { app, format, exportedAt, workspace, versions }.
 */

const MAX_BYTES = 20 * 1024 * 1024;

export interface ProgressData {
  workspace: Workspace;
  versions: EarlierVersion[];
}

export function progressFileName(ws: Workspace): string {
  const company = ws.answers.companyName.trim();
  const date = new Date().toISOString().slice(0, 10);
  return safeFileName(`Open Source IT Docs progress${company ? ` - ${company}` : ''} - ${date}`) + '.json';
}

export function serializeProgress(ws: Workspace, versions: EarlierVersion[]): string {
  return JSON.stringify({ app: 'opensourceitdocs', format: 1, exportedAt: new Date().toISOString(), workspace: ws, versions }, null, 2);
}

const NOT_OURS = msg('That file is not a saved progress file from Open Source IT Docs. Choose the zip you downloaded from this site, or the .json progress file inside it.');

class NoProgressError extends Error {}

/** The text of the progress file: the file itself, or the one saved inside a downloaded zip. */
async function progressText(file: File): Promise<string> {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer());
  if (head[0] !== 0x50 || head[1] !== 0x4b) return file.text(); // not a zip ("PK")
  const { default: JSZip } = await import('jszip');
  let zip: InstanceType<typeof JSZip>;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new Error(tr(NOT_OURS));
  }
  const found = Object.values(zip.files).filter((f) => !f.dir && /progress.*\.json$/i.test(f.name));
  if (!found.length) {
    throw new NoProgressError(ui('That zip has no saved progress inside. Downloads made before progress files were added to the zip do not include one; use the .json file you saved separately.'));
  }
  // Newest download first if several are present.
  found.sort((a, b) => b.name.localeCompare(a.name));
  return found[0].async('string');
}

export async function readProgressFile(file: File): Promise<ProgressData> {
  if (file.size > MAX_BYTES * 5) throw new Error(ui('That file is too large to be a saved progress file.'));
  let parsed: unknown;
  try {
    parsed = JSON.parse(await progressText(file));
  } catch (e) {
    if (e instanceof NoProgressError) throw e;
    throw new Error(tr(NOT_OURS));
  }
  const p = parsed as Partial<ProgressData> | null;
  if (!p || typeof p !== 'object' || !p.workspace || typeof p.workspace !== 'object' || typeof p.workspace.answers !== 'object' || !Array.isArray(p.versions)) {
    throw new Error(tr(NOT_OURS));
  }
  const versions = p.versions.filter(
    (v): v is EarlierVersion => !!v && typeof v === 'object' && typeof v.pack === 'string' && /^\d+\.\d+$/.test(String(v.version)),
  );
  return { workspace: p.workspace as Workspace, versions };
}
