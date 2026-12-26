import { type Ctx, type PolicyDoc, h, p, ul, ol, note, table, scope, enforcement, review, when, num, count, every, span, t } from '../blocks';
import type { Text } from '../../i18n/core';

export function vendors(c: Ctx): PolicyDoc {
  return {
    id: 'vendors',
    code: 'POL-11',
    title: 'Supplier Security Policy',
    blocks: [
      h('Purpose'),
      p(t`Much of ${c.co}'s information is held by suppliers: cloud services, IT support, accountants and software vendors. This policy makes sure we choose suppliers that will protect it and that we know who has it.`),
      ...scope(c, 'It covers any supplier that stores, processes or can access our information or systems.'),
      h('Supplier register'),
      p(t`${c.owner} keeps a register of suppliers that handle our information. For each one it records what they do, what information they can reach, the contract owner, and when they were last reviewed.`),
      h('Before using a new supplier'),
      ol(
        'Check that the service is reputable and offers the security features we need, such as MFA, encryption and audit logs.',
        'For suppliers handling Confidential information, ask for evidence of security, such as an ISO 27001 certificate, a SOC 2 report, Cyber Essentials certification or a completed security questionnaire.',
        'Make sure the contract or terms cover confidentiality, security, breach notification, where data is stored, and return or deletion of data when the service ends.',
        c.personal && (c.eu || c.uk) ? 'Where the supplier processes personal data for us, put a data processing agreement in place that meets Article 28 of the GDPR, and check any transfer outside the UK/EEA is covered by an approved safeguard.' : false,
        c.health ? 'Where the supplier creates, receives, keeps or sends protected health information for us, sign a Business Associate Agreement before sharing any.' : false,
        c.cards ? 'Payment service providers must be PCI DSS compliant. Get their Attestation of Compliance each year.' : false,
        'Record the supplier in the register before they start.',
      ),
      h('Ongoing'),
      ul(
        t`Suppliers handling Confidential information are reviewed ${every(num(c.a.supplierReviewMonths, 12, 1))}: is the service still needed, has its security changed, have there been incidents?`,
        'Supplier access to our systems is given through named accounts with MFA, limited to what they need, and removed when the work ends.',
        'When a supplier relationship ends, we confirm our data has been returned or deleted.',
      ),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function training(c: Ctx): PolicyDoc {
  return {
    id: 'training',
    code: 'POL-12',
    title: 'Security Awareness Training Policy',
    blocks: [
      h('Purpose'),
      p('People are both the most common target of attacks and the best defense against them. This policy makes sure everyone knows how to work securely.'),
      ...scope(c),
      h('Requirements'),
      ul(
        t`New starters complete security awareness training and read the Acceptable Use Policy before, or within ${count(num(c.a.newStarterTrainingDays, 5, 1), 'working days')} of, getting access to systems.`,
        t`All staff complete refresher training ${every(num(c.a.trainingMonths, 12, 1))}.`,
        c.a.trainingProvider.trim() ? t`Training is delivered through ${c.a.trainingProvider.trim()}.` : false,
        'Staff with admin rights or access to especially sensitive information get extra training relevant to their role.',
        'Staff are told about new threats that affect us, such as a phishing campaign targeting our sector, as they come up.',
        c.a.phishingSims ? 'We run simulated phishing exercises. These are for learning, and no one is disciplined for failing one.' : false,
      ),
      h('Topics covered'),
      ul(
        'Recognizing phishing, phone scams and payment fraud.',
        'Passwords, password managers and MFA.',
        'Handling Confidential information, and the classification levels.',
        'Safe remote working and device security.',
        'How and when to report an incident.',
        c.health ? 'HIPAA privacy and security basics for anyone who handles protected health information.' : false,
        c.personal ? 'Data protection basics, including recognizing requests from people about their data.' : false,
        c.cards ? 'Spotting tampering with card terminals and never handling card numbers outside the payment system.' : false,
      ),
      h('Records'),
      p(t`${c.owner} keeps a record of who completed which training and when, and each person’s signed acknowledgment of the policies. Records are kept for the length of employment plus six years.`),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function assets(c: Ctx): PolicyDoc {
  return {
    id: 'assets',
    code: 'POL-13',
    title: 'Asset Management Policy',
    blocks: [
      h('Purpose'),
      p('We can only protect what we know we have. This policy makes sure we keep an up-to-date list of our devices, software, cloud services and information.'),
      ...scope(c),
      h('Asset register'),
      p(t`${c.owner} keeps an asset register that lists:`),
      ul(
        'Hardware: laptops, desktops, phones, tablets, servers, routers, firewalls and printers, with make, model, serial number, user, location and encryption status.',
        'Software and cloud services: name, purpose, owner, number of licenses, and whether it is still supported by its maker.',
        'Key information: where Confidential information is kept and who owns it.',
        'Personal devices that are allowed to access company systems.',
      ),
      p(t`The register is updated when anything is bought, reassigned or disposed of, and checked against reality ${c.reviewText}.`),
      h('Ownership'),
      p('Every asset has a named owner who is responsible for its security and for reporting if it is lost, damaged or no longer needed.'),
      h('Return and disposal'),
      p('Staff return all company assets when they leave. Disposal follows the Device and Endpoint Security Policy and the Data Retention and Disposal Policy, and is recorded.'),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function retention(c: Ctx): PolicyDoc {
  const rows: Text[][] = [
    ['Accounting and tax records', count(num(c.a.accountingYears, 7, 1), 'years', false)],
    ['Employee records', t`Length of employment plus ${count(num(c.a.employeeYears, 6, 1), 'years', false)}, unless law requires longer`],
    ['Customer contracts', t`Length of contract plus ${count(num(c.a.customerYears, 6, 1), 'years', false)}`],
    ['Security logs', t`${span(num(c.a.logRetentionMonths, 12, 1))} minimum`],
    ['Incident records', count(num(c.a.incidentYears, 6, 1), 'years', false)],
    ['Policies and previous versions', '6 years after being replaced'],
    ['Backups', t`${count(num(c.a.backupRetentionDays, 30, 1), 'days', false)}${num(c.a.backupMonthlyMonths, 12, 0) > 0 ? t`, with monthly copies for ${span(num(c.a.backupMonthlyMonths, 12, 0))}` : ''}`],
  ];
  if (c.health) rows.push(['HIPAA documentation (policies, risk analyses, BAAs)', '6 years from creation or last effective date']);
  if (c.cards) rows.push(['Payment card data', 'Never stored after authorization']);
  return {
    id: 'retention',
    code: 'POL-14',
    title: 'Data Retention and Disposal Policy',
    blocks: [
      h('Purpose'),
      p('Keeping information longer than we need it increases the harm if it is stolen, and can break data protection law. This policy sets how long we keep things and how we get rid of them safely.'),
      ...scope(c),
      h('Retention periods'),
      table(['Type of record', 'Keep for'], rows, [55, 45]),
      note('These are starting points. Check them with your accountant and legal adviser, since requirements vary by country, state and industry.'),
      h('Disposal'),
      ul(
        'At the end of its retention period, information is deleted or destroyed unless there is a legal hold or a documented business reason to keep it.',
        'Paper containing Internal or Confidential information is cross-cut shredded or put in a locked shredding bin.',
        'Electronic data is deleted from live systems and is allowed to expire from backups.',
        'Devices and storage media are securely wiped or destroyed before disposal, and a certificate of destruction is kept when a disposal company is used.',
      ),
      h('Legal holds'),
      p(t`If ${c.co} is involved in, or expects, legal action or an investigation, ${c.approver} may suspend deletion of relevant information. Staff will be told what to keep.`),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function privacy(c: Ctx): PolicyDoc {
  const gdpr = c.eu || c.uk;
  return {
    id: 'privacy',
    code: 'POL-17',
    title: 'Privacy and Data Protection Policy',
    blocks: [
      h('Purpose'),
      p(t`${c.co} collects and uses personal information about customers, staff and others. This policy sets out how we handle it lawfully, fairly and securely, in line with ${c.privacyLaw}.`),
      ...scope(c),
      h('Principles'),
      ul(
        '**Lawful and transparent.** We have a valid reason for using personal information and we tell people what we do with it in a clear privacy notice.',
        '**Purpose-limited.** We use it only for the purposes we collected it for.',
        '**Minimal.** We collect only what we need.',
        '**Accurate.** We keep it correct and up to date.',
        '**Not kept too long.** We follow the Data Retention and Disposal Policy.',
        '**Secure.** We protect it with the controls in this policy set.',
        '**Accountable.** We can show how we comply.',
      ),
      ...when(gdpr,
        h('Lawful basis and records'),
        p('Before we start using personal data for a new purpose, we identify and record the lawful basis (for example contract, legal obligation, legitimate interests or consent). We keep a record of our processing activities that lists what personal data we hold, why, who we share it with, and how long we keep it.'),
        p('Before starting processing that is likely to be high risk to people, such as large-scale monitoring or new technology using sensitive data, we carry out a data protection impact assessment.'),
      ),
      h('Individuals’ rights'),
      p(
        gdpr
          ? 'People have the right to access, correct, delete and move their data, to object to or restrict its use, and to withdraw consent. We respond to requests within one month. Requests can be made to any member of staff in any form, so all staff must pass them on immediately.'
          : t`Depending on where they live, people may have legal rights to access, correct or delete their personal information, or to opt out of its sale or sharing. Requests are passed to ${c.owner} immediately and answered within the time the law requires.`,
      ),
      p(t`Requests are handled by ${c.reportTo}. We check the identity of the person asking before releasing any information.`),
      // Data protection complaints: UK law since 19 June 2026.
      ...when(c.uk, p('Anyone can complain to us about how we use their personal data, in any form. We acknowledge each complaint within 30 days, look into it without undue delay, keep the person informed and tell them the outcome. Our privacy notice and our replies to data requests tell people about this right.')),
      h('Sharing and transfers'),
      ul(
        'We share personal information only with suppliers and partners who need it and who have agreed to protect it (see the Supplier Security Policy).',
        gdpr ? 'Personal data is only transferred outside the UK/EEA where an adequacy decision, standard contractual clauses or another approved safeguard is in place.' : false,
        'We do not sell personal information.',
      ),
      h('Breaches'),
      p('Personal data breaches are handled under the Incident Response Policy, including any notification to regulators and affected people.'),
      ...when(c.us && c.health,
        h('Health information'),
        p('Protected health information is also governed by the HIPAA Privacy, Security and Breach Notification Rules.'),
      ),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function physical(c: Ctx): PolicyDoc {
  return {
    id: 'physical',
    code: 'POL-19',
    title: 'Physical Security Policy',
    blocks: [
      h('Purpose'),
      p('This policy protects our premises, equipment and paper records from unauthorized access, theft and damage.'),
      ...scope(c, 'It covers our offices and any location where company equipment or Confidential paper records are kept.'),
      h('Controls'),
      ul(
        'Offices are locked when unoccupied. Keys, codes and access cards are issued only to people who need them, recorded, and recovered when they leave. Door codes are changed when someone with knowledge of them leaves.',
        'Visitors sign in, are accompanied in areas where Confidential information is handled, and sign out.',
        'Network equipment, servers and backup devices are kept in a locked room or cabinet.',
        'Screens that show Confidential information are positioned so they cannot be seen from windows or public areas.',
        '**Clear desk:** Confidential papers and portable devices are locked away at the end of the day and when desks are left for long periods.',
        'Printers that hold documents in memory are wiped before disposal, and printouts are collected immediately.',
        c.cards ? 'Card payment terminals are inspected regularly for signs of tampering or substitution, following our payment provider’s guidance.' : false,
      ),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export { note };
