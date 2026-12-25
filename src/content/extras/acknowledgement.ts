import { type Ctx, type PolicyDoc, h, p, table, t } from '../blocks';

export function acknowledgementLog(c: Ctx, docs: PolicyDoc[]): PolicyDoc {
  const blank = Array.from({ length: 12 }, () => ['', '', '', '']);
  return {
    id: 'acknowledgement',
    code: 'ACK',
    title: 'Policy Acknowledgement Log',
    blocks: [
      h('Instructions'),
      p(`Every person covered by these policies signs this log when they join, and again whenever a new set is issued. Keep completed logs with the policies. Auditors and customer questionnaires often ask for this evidence.`),
      h('Statement'),
      p(t`By signing below, I confirm that I have received, read and understood the ${c.co} policies listed in this set with the issue date shown at the top of this page, and that I agree to follow them.`),
      table(['Policies covered'], docs.filter((d) => d.code.startsWith('POL') || d.code.startsWith('ADD')).map((d) => [`${d.code}  ${d.title}`]), [100]),
      h('Signatures'),
      table(['Name', 'Role', 'Signature', 'Date'], blank, [28, 24, 30, 18]),
    ],
  };
}
