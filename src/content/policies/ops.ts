import { type Ctx, type PolicyDoc, h, h3, p, ul, ol, note, table, scope, enforcement, review, when, num, count, every, span, t } from '../blocks';
import type { Text } from '../../i18n/core';

export function data(c: Ctx): PolicyDoc {
  return {
    id: 'data',
    code: 'POL-06',
    title: 'Data Classification and Handling Policy',
    blocks: [
      h('Purpose'),
      p(t`Not all information needs the same protection. This policy sorts ${c.co}'s information into three levels and says how each must be handled, including when encryption is required.`),
      ...scope(c),
      h('Classification levels'),
      table(
        ['Level', 'What it covers', 'Examples'],
        [
          ['Public', 'Information meant for anyone to see.', 'Website content, published prices, marketing material.'],
          ['Internal', 'Day-to-day business information that would cause limited harm if exposed.', 'Internal procedures, staff rotas, most email.'],
          [
            'Confidential',
            'Information that would harm customers, staff or the business if exposed. Anything covered by law or contract.',
            t`Customer and staff personal data${c.health ? t(', health information') : ''}${c.cards ? t(', payment card data') : ''}${c.fci ? t(', government contract information') : ''}, financial records, passwords, contracts.`,
          ],
        ],
        [18, 42, 40],
      ),
      p('If you are not sure which level applies, treat the information as Confidential.'),
      h('Handling rules'),
      table(
        ['', 'Internal', 'Confidential'],
        [
          ['Where to store', t`${c.platformName} or other approved company systems.`, 'Approved company systems with access limited to those who need it.'],
          ['Sharing inside', 'Anyone in the company.', 'Only people who need it for their job.'],
          ['Sharing outside', 'With care, for business purposes.', 'Only with approval, to named recipients, using encrypted email or a secure sharing link that expires.'],
          ['Printing', 'Allowed.', 'Only when necessary. Collect immediately and shred when done.'],
          ['Disposal', 'Normal deletion or recycling.', 'Secure deletion or cross-cut shredding.'],
        ],
        [20, 40, 40],
      ),
      h('Encryption'),
      ul(
        'All laptops, desktops and phones used for work must have full-disk encryption turned on.',
        'Confidential information sent over the internet must be protected by encryption in transit (HTTPS, TLS-protected email, or an encrypted file or link).',
        'Backups containing Confidential information must be encrypted.',
        t`Encryption keys and recovery keys are stored in ${c.pm} or the device management system, never alongside the data they protect.`,
        'Only current, industry-standard encryption provided by reputable products is used. We do not build our own.',
      ),
      ...when(c.cards,
        h('Payment card data'),
        p('Full card numbers, security codes (CVV) and PIN data must never be written down, emailed, stored in spreadsheets, or typed into any system other than our approved payment provider.'),
      ),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function backup(c: Ctx): PolicyDoc {
  const a = c.a;
  const freq = a.backupFrequency === 'continuous' ? t('continuously') : a.backupFrequency === 'daily' ? t('every day') : t('every week');
  const keepDays = num(a.backupRetentionDays, 30, 1);
  const monthly = num(a.backupMonthlyMonths, 12, 0);
  const testEvery = num(a.restoreTestMonths, 3, 1);
  const rpo = num(a.rpoHours, 24, 1);
  const rto = num(a.rtoDays, 1, 1);
  const rpoText = rpo % 24 === 0 ? count(rpo / 24, 'days', false) : count(rpo, 'hours', false);
  return {
    id: 'backup',
    code: 'POL-07',
    title: 'Backup and Recovery Policy',
    blocks: [
      h('Purpose'),
      p('Backups are the last line of defence against ransomware, mistakes and hardware failure. This policy makes sure we have copies of what matters and that we can actually restore them.'),
      ...scope(c, 'It covers business data stored in cloud services, on servers and on staff devices.'),
      h('What is backed up'),
      ul(
        t`Email, files and shared drives in ${c.platformName}. Cloud services keep data available, but they are not a backup on their own: deleted or encrypted files can be lost.`,
        'Accounting, customer management and other line-of-business systems.',
        'Configuration of key systems, such as firewall and router settings, where practical.',
      ),
      p('Files saved only on a laptop’s local drive are not guaranteed to be backed up. Staff must save work to company storage.'),
      h('How backups are done'),
      ul(
        t`Backups run ${freq}${c.a.backupMethod.trim() ? t` using ${c.a.backupMethod.trim()}` : ''}.`,
        a.backupOffsite
          ? 'We follow the 3-2-1 approach: at least three copies of important data, on two different types of storage, with one copy kept off-site or in a separate cloud account.'
          : 'Backups are kept on storage separate from the systems they protect. Adding a copy off-site or in a separate cloud account is planned.',
        a.backupImmutable
          ? 'At least one copy is protected from being changed or deleted for a set period (immutable or offline), so ransomware cannot destroy it.'
          : false,
        'Backups are encrypted, and access to them is limited to named administrators with MFA.',
        monthly > 0
          ? t`Backups go back ${count(keepDays, 'days', false)}, and monthly copies are kept for ${span(monthly)}, unless the Data Retention and Disposal Policy requires otherwise.`
          : t`Backups go back ${count(keepDays, 'days', false)}, unless the Data Retention and Disposal Policy requires otherwise.`,
      ),
      ...when(a.hasBackups !== 'yes', note(a.hasBackups === 'partial' ? t`At the date of this version, backups cover some systems but not all of those listed above. ${c.owner} is extending them to the rest.` : t`At the date of this version, backups are being set up. ${c.owner} is responsible for putting them in place for everything listed above.`)),
      ...when(!a.backupImmutable, note('No backup copy is yet protected from deletion. Ransomware often deletes backups it can reach, so adding an immutable or offline copy is a priority.')),
      h('Monitoring and testing'),
      ol(
        t`${c.itParty} checks that backups completed successfully at least weekly and fixes failures promptly.`,
        t`A test restore of a sample of files is done ${every(testEvery)}, and a full restore of a key system at least once a year.`,
        'Each test is recorded with the date, what was restored, how long it took and whether it worked.',
      ),
      h('Recovery targets'),
      table(
        ['System', 'Maximum data loss', 'Back in use within'],
        [
          [t`Email and files (${c.platformName})`, rpoText, count(rto, 'working days', false)],
          ['Line-of-business systems', rpoText, count(rto + 1, 'working days', false)],
          ['Individual laptop', 'Since last save to company storage', count(rto, 'working days', false)],
        ],
        [44, 28, 28],
      ),
      ...when((a.backupFrequency === 'weekly' && rpo < 168) || (a.backupFrequency === 'daily' && rpo < 24), note(t`Backups run ${freq}, which is less often than the ${rpoText} of lost work this table allows. Either back up more often or accept a longer gap.`)),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function incident(c: Ctx): PolicyDoc {
  const breachLaw: Text[] = [];
  if (c.eu || c.uk)
    breachLaw.push(
      t`If personal data is involved, we must tell the ${c.uk ? t('Information Commissioner’s Office (ICO)') : t('relevant data protection supervisory authority')} within 72 hours of becoming aware of the breach unless it is unlikely to result in a risk to people. If the risk to people is high, we must also tell the people affected without undue delay.`,
    );
  if (c.us)
    breachLaw.push(
      t`Every US state has a data breach notification law. If personal information is involved, ${c.owner} works with legal counsel to decide who must be told (affected individuals, state attorneys general, credit agencies) and by when. Some states set deadlines as short as 30 days.`,
    );
  if (c.health)
    breachLaw.push(
      'Breaches of unsecured protected health information must be reported to affected individuals without unreasonable delay and no later than 60 calendar days after discovery, and to HHS, as the HIPAA Breach Notification Rule requires.',
    );
  if (c.cards) breachLaw.push('Suspected compromise of payment card data must be reported to our payment provider or acquiring bank immediately.');
  if (c.fci) breachLaw.push('Contract clauses may require incidents affecting government contract information to be reported to the contracting officer. Check each contract.');
  if (!breachLaw.length) breachLaw.push(t`If personal data is involved, ${c.owner} checks ${c.privacyLaw} for notification duties and deadlines, with legal advice where needed.`);

  const a = c.a;
  return {
    id: 'incident',
    code: 'POL-08',
    title: 'Incident Response Policy',
    blocks: [
      h('Purpose'),
      p('A security incident is anything that threatens our information or systems: a phishing email that was clicked, a lost laptop, a hacked account, ransomware, or data sent to the wrong person. This policy explains how we report and deal with incidents quickly and calmly.'),
      ...scope(c),
      h('Report straight away'),
      p(t`Report any suspected incident to ${c.reportTo} immediately, by phone if it is urgent. Do not try to investigate it yourself, delete evidence, or turn off an affected computer unless told to. You will not be blamed for reporting in good faith, including for your own mistakes.`),
      h('Incident team'),
      ul(
        t`**Incident lead:** ${c.ownerRole}`,
        t`**Decision-maker:** ${c.approver}`,
        c.a.itSupport === 'msp' ? t`**Technical response:** ${c.itParty}` : false,
        a.cyberInsurance ? t`**Cyber insurer:** ${a.insurerName.trim() || t('our cyber insurer')}${a.insurerHotline.trim() ? t`, incident line ${a.insurerHotline.trim()}` : ''}. Call them before paying anyone or hiring outside help, as the policy may require their approval.` : false,
        t`**Outside help, as needed:** ${a.cyberInsurance ? '' : t('cyber insurance provider, ')}legal counsel, forensic specialists, the police.`,
      ),
      note('Keep a printed contact sheet with phone numbers for each of these people, including your insurer’s incident hotline. During a ransomware attack you may not be able to get into email.'),
      h('Response steps'),
      ol(
        '**Identify.** Record what was reported, when, by whom, and which systems or data may be affected. Decide how serious it is.',
        '**Contain.** Stop it getting worse: disconnect affected devices from the network, reset passwords, revoke sessions, block senders, and remotely wipe lost devices.',
        '**Eradicate.** Remove the cause, such as malware or a malicious inbox rule, and close the gap that let it in.',
        '**Recover.** Restore systems and data from clean backups, check they work, and watch for signs of the attacker returning.',
        '**Notify.** Decide with the decision-maker whether customers, regulators, insurers, partners or the police must be told (see below).',
        t`**Learn.** Within ${count(num(a.incidentReviewDays, 14, 1), 'days', false)}, review what happened and what should change. Update policies, training and controls.`,
      ),
      h('Severity'),
      table(
        ['Level', 'Examples', 'Response'],
        [
          ['Low', 'Phishing email reported and not clicked; blocked malware.', 'Log it. Handle within 2 working days.'],
          ['Medium', 'Clicked link, single account compromised, lost encrypted device.', 'Incident lead acts the same day.'],
          ['High', 'Ransomware, Confidential data exposed, payment fraud, systems down.', 'Act immediately. Call the decision-maker and insurer.'],
        ],
        [15, 50, 35],
      ),
      h('Legal and contractual notification'),
      ul(...breachLaw),
      h('Records'),
      p(t`Every incident, however small, is recorded in the incident log with a timeline, the actions taken, who was notified, and lessons learned. Records are kept for at least ${count(num(a.incidentYears, 6, 1), 'years')}.`),
      h('Testing'),
      p(t`We walk through a realistic incident scenario ${every(num(a.exerciseMonths, 12, 1))} to check that this plan and our contact details still work.`),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function continuity(c: Ctx): PolicyDoc {
  return {
    id: 'continuity',
    code: 'POL-09',
    title: 'Business Continuity Policy',
    blocks: [
      h('Purpose'),
      p(t`This policy makes sure ${c.co} can keep serving customers if something major goes wrong: a cyber attack, loss of the office, a long power or internet outage, or a key person being unavailable.`),
      ...scope(c),
      h('Critical activities'),
      p(t`${c.owner} keeps a short list of the activities the business cannot stop for long, the systems and people each one depends on, and how long it could be stopped before serious harm. This list is reviewed ${c.reviewText}.`),
      h('Continuity measures'),
      ul(
        'Key data is backed up as set out in the Backup and Recovery Policy.',
        t`Because most work runs in ${c.platformName} and other cloud services, staff can work from any safe location with a company device and internet connection.`,
        'At least two people know how to perform each critical activity and can get into the systems it needs. Admin access to key accounts is held by at least two people, or with a sealed break-glass procedure.',
        'Contact details for staff, key suppliers, the insurer and IT support are kept somewhere reachable without company systems, such as a printed sheet or a personal phone.',
        'Spare devices, or a way to obtain them within one working day, are available.',
      ),
      h('During a disruption'),
      ol(
        t`${c.approver} decides that a disruption has occurred and that this policy is in use.`,
        'Staff are told what is happening and how to work in the meantime.',
        'Critical activities are restored in priority order, using the recovery targets in the Backup and Recovery Policy.',
        'Customers and suppliers are kept informed where the disruption affects them.',
        'Once normal operations resume, a short review records what worked and what to improve.',
      ),
      h('Testing'),
      p(t`The continuity arrangements are tested ${every(num(c.a.exerciseMonths, 12, 1))}, for example by a tabletop walk-through or by restoring a key system from backup.`),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function patching(c: Ctx): PolicyDoc {
  const a = c.a;
  return {
    id: 'patching',
    code: 'POL-10',
    title: 'Patch and Vulnerability Management Policy',
    blocks: [
      h('Purpose'),
      p('Most successful attacks use weaknesses that already have a fix available. This policy makes sure we install security updates quickly and keep our systems configured securely.'),
      ...scope(c, 'It covers operating systems, applications, browsers, firmware on routers, firewalls and printers, and cloud services we configure.'),
      h('Update timescales'),
      table(
        ['Type of update', 'Install within'],
        [
          ['Fixes rated critical or high risk by the vendor, or for flaws being actively exploited', t`${count(num(a.patchCriticalDays, 14, 1), 'days', false)} of release`],
          ['Other security updates', t`${count(num(a.patchOtherDays, 30, 1), 'days', false)} of release`],
          ['Emergency fixes that the vendor or a national cyber agency urges immediate action on', t`As soon as possible, at most ${count(num(a.patchEmergencyHours, 48, 1), 'hours', false)}`],
        ],
        [70, 30],
      ),
      ul(
        a.autoUpdates ? 'Automatic updates are switched on wherever they are available.' : t`Automatic updates are not yet switched on everywhere, so ${c.itParty} installs updates by hand within the times above until they are.`,
        t`${c.itParty} checks at least monthly that devices are up to date and follows up on any that are not.`,
        'Software that is no longer supported by its maker must be removed or replaced, or isolated from the internet with a documented exception.',
      ),
      h('Secure configuration'),
      ul(
        'New devices and services are set up from a standard secure configuration before use.',
        'Default passwords are changed and unused accounts, services and software are removed or disabled.',
        'Routers and firewalls block all incoming connections from the internet except those that are needed and documented. Their admin interfaces are not reachable from the internet unless protected by MFA.',
        'Auto-run of files from removable media is disabled.',
      ),
      h('Finding vulnerabilities'),
      p(
        t`${c.itParty} reviews security alerts from our main vendors and national cyber security agencies${c.us ? t(', including the CISA Known Exploited Vulnerabilities catalogue') : c.uk ? t(', including the NCSC') : ''}, and acts on anything that affects us. Where we have internet-facing systems, we scan them for vulnerabilities at least quarterly.`,
      ),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export { h3, note };
