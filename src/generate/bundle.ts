import JSZip from 'jszip';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';
import { assemble, TEMPLATE_VERSION } from '../content/policySet';
import { NOT_COVERED } from '../content/seo';
import { withLang } from '../i18n/core';
import type { Answers, EarlierVersion, SavedBranding } from '../model/types';
import { earlierVersions } from '../lib/earlierVersions';
import { buildPdf } from './pdf';
import { docxBuffer } from './docx';
import { type DocMeta, PLAIN, addMonths, safeFileName } from './meta';

export type PdfRenderer = (def: TDocumentDefinitions) => Promise<Uint8Array>;

export interface BundleInput {
  answers: Answers;
  /** ISO date and time the set is made */
  issued: string;
  formats: { docx: boolean; pdf: boolean };
  /** Logo, colours and font from an older saved file */
  branding?: Partial<SavedBranding>;
  /** Versions recorded in an older saved file */
  versions?: EarlierVersion[];
  /** Saved answers, so the zip alone is enough to carry on later */
  progress?: { fileName: string; json: string };
  renderPdf: PdfRenderer;
  onProgress?: (done: number, total: number) => void;
}

/** Documents are in English whatever language the site is showing. */
const english = <T,>(fn: () => T): T => withLang('en', fn);

export async function buildBundle(input: BundleInput): Promise<{ blob: Uint8Array; fileName: string; count: number }> {
  const { answers } = input;
  const issued = input.issued.slice(0, 10);
  const set = english(() => assemble(answers));

  const meta: DocMeta = english(() => ({
    company: String(set.ctx.co),
    legal: String(set.ctx.legal),
    issued,
    effective: answers.effectiveDate,
    owner: String(set.ctx.ownerRole),
    approver: answers.approverTitle.trim() ? `${set.ctx.approver} (${answers.approverTitle.trim()})` : String(set.ctx.approver),
    nextReview: addMonths(issued, parseInt(answers.reviewCycle, 10)),
    history: earlierVersions(input.versions ?? []),
    branding: { ...PLAIN, ...input.branding },
    letter: answers.jurisdiction === 'us',
    templateVersion: TEMPLATE_VERSION,
  }));

  const root = safeFileName(`${meta.company} IT policies ${issued}`);
  const zip = new JSZip();
  const folder = zip.folder(root)!;
  const total = set.docs.length * ((input.formats.docx ? 1 : 0) + (input.formats.pdf ? 1 : 0));
  let done = 0;

  for (const [i, doc] of set.docs.entries()) {
    const name = safeFileName(`${String(i + 1).padStart(2, '0')} ${doc.title}`);
    if (input.formats.docx) {
      // Building the document reads the current language; packing it does not.
      folder.file(`Word/${name}.docx`, await english(() => docxBuffer(doc, meta)));
      input.onProgress?.(++done, total);
    }
    if (input.formats.pdf) {
      folder.file(`PDF/${name}.pdf`, await input.renderPdf(english(() => buildPdf(doc, meta))));
      input.onProgress?.(++done, total);
    }
  }

  if (input.progress) folder.file(input.progress.fileName, input.progress.json);
  folder.file(
    'Read me first.txt',
    [
      `${meta.company} - General IT policy set, issued ${issued}`,
      `Generated with opensourceitdocs.com (templates ${TEMPLATE_VERSION}).`,
      '',
      'What is in this folder',
      input.formats.docx ? '- Word: editable copies of every document.' : null,
      input.formats.pdf ? '- PDF: every document, ready to share or print.' : null,
      '- Readiness Checklist: what needs to be true in practice before you rely on these policies.',
      '- Policy Acknowledgement Log: have every member of staff sign it.',
      input.progress
        ? `- ${input.progress.fileName}: your saved answers. To make a new set later, go to opensourceitdocs.com, click “Open saved progress” and choose this file. Keep it for yourself: it is not meant for customers or auditors.`
        : null,
      '',
      'Documents',
      ...set.docs.map((d, i) => `${String(i + 1).padStart(2, '0')}  ${d.code.padEnd(10)} ${d.title}`),
      '',
      'Each policy has a fixed code, so a gap in the numbers is a policy this set does not include.',
      'Every download is a complete, dated set. When you make a new one, it replaces this one. Keep the old copy with your records.',
      '',
      'What this set does not do for you',
      ...NOT_COVERED.map((l) => `- ${l}`),
      '',
      'These documents are templates, not legal advice. Have them reviewed by a qualified adviser for your situation.',
      'Policy text is licensed CC BY 4.0. You may edit and use it freely.',
    ]
      .filter((l) => l !== null)
      .join('\r\n'),
  );

  const blob = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  return { blob, fileName: `${root}.zip`, count: set.docs.length };
}
