/**
 * Generates the set with sample answers so template changes can be checked
 * without the browser. Output goes to ./out.
 *   npm run test:generate
 *   npm run sample   (also refreshes public/samples/example-general-it-policies.zip, linked from the start page)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { buildBundle } from '../src/generate/bundle';
import { defaultAnswers } from '../src/model/questions';
import type { TDocumentDefinitions } from 'pdfmake/interfaces';

const require = createRequire(import.meta.url);
const pdfmake = require('pdfmake');
pdfmake.addFonts(require('pdfmake/fonts/Roboto'));

const renderPdf = async (def: TDocumentDefinitions) => new Uint8Array(await pdfmake.createPdf(def).getBuffer());

const answers = {
  ...defaultAnswers(),
  companyName: 'Harbour Lane Dental',
  legalName: 'Harbour Lane Dental LLC',
  address: '12 Harbour Lane, Portland, ME',
  region: 'Maine',
  staffCount: '6-15' as const,
  policyOwner: 'Dana Ruiz',
  policyOwnerTitle: 'Practice Manager',
  approver: 'Dr. Sam Okafor',
  approverTitle: 'Owner',
  securityEmail: 'security@harbourlane.example',
  itSupport: 'msp' as const,
  mspName: 'Bayside IT',
  passwordManager: 'Bitwarden',
  backupMethod: 'Datto SaaS Protection for Microsoft 365, and Datto SIRIS for the practice server',
  handlesHealth: true,
  handlesCards: true,
  effectiveDate: '2026-12-15',
};

const writeSample = process.argv.includes('--sample');

mkdirSync('out', { recursive: true });
for (const jurisdiction of ['us', 'uk', 'eu', 'other'] as const) {
  const res = await buildBundle({ answers: { ...answers, jurisdiction }, issued: '2026-12-15T10:00:00Z', formats: { docx: true, pdf: true }, renderPdf });
  writeFileSync(`out/${jurisdiction} ${res.fileName}`, res.blob);
  if (writeSample && jurisdiction === 'us') {
    mkdirSync('public/samples', { recursive: true });
    writeFileSync('public/samples/example-general-it-policies.zip', res.blob);
  }
  console.log(`${jurisdiction}: ${res.count} documents, ${Math.round(res.blob.length / 1024)} KB`);
}
