/**
 * Files saved with earlier versions of the site must still open here, and nothing in
 * them may be lost when they are saved again.
 *   npm run test:progress
 */
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { importAll, loadEarlierVersions, loadWorkspace, saveWorkspace } from '../src/lib/store';
import { readProgressFile, serializeProgress } from '../src/lib/progressFile';
import { buildBundle } from '../src/generate/bundle';

const memory = new Map<string, string>();
Object.assign(globalThis, {
  window: { localStorage: { getItem: (k: string) => memory.get(k) ?? null, setItem: (k: string, v: string) => memory.set(k, v), removeItem: (k: string) => memory.delete(k) } },
});

const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const template = { name: 'Ours.docx', size: 3, hash: 'abc', data: 'data:application/octet-stream;base64,AAAA' };
const old = {
  app: 'opensourceitdocs',
  format: 1,
  exportedAt: '2026-12-20T10:00:00Z',
  workspace: {
    answers: { companyName: 'Old Ltd', policyOwner: 'Ana', hipaaRole: 'associate', docLang: 'de', certificationsHeld: 'Cyber Essentials' },
    branding: { logo: PIXEL, logoWidth: 100, logoHeight: 40, primaryColor: '#AA0000', accentColor: '#EEEEEE', docFont: 'Georgia', wordTemplate: template },
    selectedPack: 'hipaa',
    updatedAt: '2026-12-20T10:00:00Z',
    toCheck: ['hipaaRole'],
  },
  versions: [
    { id: 'b', pack: 'general', version: '1.10', createdAt: '2026-12-19T10:00:00Z', note: '', changes: ['Where do people work?', 'Logo'], snapshot: { answers: {}, branding: {} }, templateVersion: '2026.12.1' },
    { id: 'a', pack: 'general', version: '1.9', createdAt: '2026-12-18T10:00:00Z', note: 'Our own note', changes: [], snapshot: { answers: {}, branding: {} }, templateVersion: '2026.12.1' },
    { id: 'c', pack: 'hipaa', version: '1.0', createdAt: '2026-12-20T10:00:00Z', note: '', changes: [], snapshot: { answers: {}, branding: {} }, templateVersion: '2026.12.1' },
  ],
};

const data = await readProgressFile(new File([JSON.stringify(old)], 'progress.json'));
importAll(data.workspace, data.versions);
const ws = loadWorkspace();
saveWorkspace({ ...ws, answers: { ...ws.answers, companyName: 'New Ltd' } });
const again = JSON.parse(serializeProgress(loadWorkspace(), loadEarlierVersions()));

assert.equal(again.workspace.answers.companyName, 'New Ltd');
for (const k of ['hipaaRole', 'docLang', 'certificationsHeld'] as const) assert.equal(again.workspace.answers[k], old.workspace.answers[k], `${k} is kept`);
assert.deepEqual(again.workspace.branding, old.workspace.branding, 'logo, colours and Word template are kept');
assert.equal(again.workspace.selectedPack, 'hipaa');
assert.deepEqual(again.versions, old.versions, 'version history is kept');
assert.equal(again.workspace.answers.passwordMinLength, 14, 'new questions get their default');

// The logo, colours and General history appear in the documents; other frameworks' history does not.
const pdfs: string[] = [];
const res = await buildBundle({
  answers: ws.answers,
  issued: '2026-12-26T10:00:00Z',
  formats: { docx: true, pdf: true },
  branding: ws.branding,
  versions: loadEarlierVersions(),
  progress: { fileName: 'Open Source IT Docs progress - Old Ltd - 2026-12-26.json', json: JSON.stringify(again) },
  renderPdf: async (def) => (pdfs.push(JSON.stringify([def, (def as unknown as { header: () => unknown }).header()])), new Uint8Array()),
});
assert.ok(pdfs[0].includes(PIXEL) && pdfs[0].includes('#AA0000'));
assert.match(pdfs[0], /Earlier versions.*1\.9.*Our own note.*1\.10.*Updated: Where do people work; Logo\./);
assert.ok(!pdfs[0].includes('First issue.'));

// The download itself can be opened again.
const reopened = await readProgressFile(new File([res.blob as BlobPart], 'set.zip'));
assert.deepEqual(reopened.versions, old.versions);
const names = Object.keys((await JSZip.loadAsync(res.blob)).files);
assert.ok(names.some((n) => n.endsWith('.docx')) && !names.some((n) => n.endsWith('.csv')));

// A new user has no logo, no history and no revision table.
pdfs.length = 0;
await buildBundle({ answers: ws.answers, issued: '2026-12-26T10:00:00Z', formats: { docx: false, pdf: true }, renderPdf: async (def) => (pdfs.push(JSON.stringify(def)), new Uint8Array()) });
assert.ok(pdfs[0].includes('26 December 2026') && !/Earlier versions|Revision history|data:image/.test(pdfs.join()));

console.log('Saved files OK: older ones open, keep everything and still show their logo and history.');
