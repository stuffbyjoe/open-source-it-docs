/**
 * Fails if any generated document or readiness item points to a policy code, or names an
 * addendum, that is not in the set. Checked with two sets of answers: the smallest set
 * (office only, no special data) and a business that ticks every optional box.
 *   npm run test:refs
 */
import { assemble } from '../src/content/policySet';
import { defaultAnswers } from '../src/model/questions';
import type { Answers } from '../src/model/types';

const minimal: Answers = { ...defaultAnswers(), companyName: 'Check Ltd', workLocation: 'office', handlesHealth: false, handlesCards: false, handlesPersonal: false, handlesFci: false };
const everything: Answers = { ...minimal, workLocation: 'hybrid', handlesHealth: true, handlesCards: true, handlesPersonal: true, handlesFci: true };

let problems = 0;
const fail = (text: string) => {
  problems++;
  console.error(text);
};
for (const [label, base] of [['smallest set', minimal], ['every option on', everything]] as const) {
  for (const jurisdiction of ['us', 'uk', 'eu', 'other'] as const) {
    const { docs } = assemble({ ...base, jurisdiction });
    const codes = new Set(docs.map((d) => d.code));
    const titles = new Set(docs.map((d) => d.title));
    for (const d of docs) {
      const text = JSON.stringify(d.blocks);
      for (const code of text.match(/\b(?:POL-\d{2}|ADD-[A-Z0-9]+)\b/g) ?? []) if (!codes.has(code)) fail(`${label}, ${jurisdiction}: ${d.title} refers to ${code}, which is not in this set`);
      if (/Addendum/.test(text)) fail(`${label}, ${jurisdiction}: ${d.title} mentions an addendum`);
      for (const [, name] of text.matchAll(/\bthe ((?!Check Ltd)(?:[A-Z][a-z]+ (?:and )?)+Policy)\b/g)) if (!titles.has(name)) fail(`${label}, ${jurisdiction}: ${d.title} names the ${name}, which is not in this set`);
    }
  }
}

if (problems) {
  console.error(`\n${problems} broken document reference${problems === 1 ? '' : 's'}.`);
  process.exit(1);
}
console.log('Document references OK.');
