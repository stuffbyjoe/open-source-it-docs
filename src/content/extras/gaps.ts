import { type Ctx, type PolicyDoc, h, p, note, table, num, t } from '../blocks';
import { sentences, type Text } from '../../i18n/core';

interface Item {
  action: Text;
  why: Text;
  ref: string;
  flagged?: boolean;
}

/**
 * Policies describe what should happen. This checklist lists what has to be true
 * in practice before the policies can honestly be shown to an auditor or customer.
 * Items flagged from the user's own answers come first.
 */
export function gapItems(c: Ctx): Item[] {
  const a = c.a;
  const items: Item[] = [];

  if (!a.passwordManager.trim())
    items.push({ action: 'Choose a password manager and move every work password into it.', why: 'Your answers say you do not use one yet. The Access Control Policy requires it.', ref: 'POL-03', flagged: true });
  if (!a.backupMethod.trim())
    items.push({ action: 'Set up a backup service for email, files and key systems.', why: 'You did not name a backup method. Cloud storage on its own is not a backup.', ref: 'POL-07', flagged: true });
  if (a.backupFrequency === 'weekly')
    items.push({ action: 'Consider moving backups to daily.', why: 'Weekly backups mean up to a week of lost work after ransomware.', ref: 'POL-07', flagged: true });
  if (a.hasBackups !== 'yes')
    items.push({ action: a.hasBackups === 'partial' ? 'Extend backups to every system that holds business data.' : 'Put backups in place for email, files and key systems.', why: 'You said backups are not yet complete. The Backup Policy says so too, and auditors will ask.', ref: 'POL-07', flagged: true });
  if (!a.backupImmutable)
    items.push({ action: 'Add a backup copy that cannot be deleted or changed (immutable or offline).', why: 'Ransomware usually deletes the backups it can reach first.', ref: 'POL-07', flagged: true });
  if (!a.backupOffsite)
    items.push({ action: 'Keep one backup copy off-site or in a separate cloud account.', why: 'A fire, theft or account takeover can destroy backups stored alongside the originals.', ref: 'POL-07', flagged: true });
  if (a.mfaStatus !== 'all')
    items.push({ action: t`Turn on multi-factor authentication for ${a.mfaStatus === 'some' ? t('the remaining accounts') : t('every account')}, starting with email, admin and banking.`, why: 'You said MFA is not on everywhere. It is the single most effective control, and Cyber Essentials fails without it.', ref: 'POL-03', flagged: true });
  if (a.diskEncryption !== 'all')
    items.push({ action: 'Turn on full-disk encryption on every laptop and phone.', why: 'You said some devices are not encrypted. A lost unencrypted laptop is a reportable breach in many places.', ref: 'POL-04', flagged: true });
  if (!a.autoUpdates)
    items.push({ action: 'Switch on automatic updates for operating systems, browsers and apps.', why: 'You said they are off. Manual patching is the step most often missed.', ref: 'POL-10', flagged: true });
  if (!a.cyberInsurance)
    items.push({ action: 'Get a quote for cyber insurance, or check whether your business insurance covers cyber incidents.', why: 'You said you do not have it. Insurers also provide incident response help.', ref: 'POL-08', flagged: true });
  if (num(a.passwordMinLength, 14) < 12)
    items.push({ action: 'Raise the minimum password length to at least 12 characters.', why: 'Shorter minimums fall below what PCI DSS and most guidance now expect.', ref: 'POL-03', flagged: true });
  if (num(a.patchCriticalDays, 14) > 14)
    items.push({ action: 'Shorten the deadline for critical updates to 14 days or fewer.', why: 'Attackers often use a newly announced weakness within days.', ref: 'POL-10', flagged: true });
  if (!a.securityEmail.trim())
    items.push({ action: 'Create a mailbox for reporting security problems, such as security@ your domain.', why: 'Policies tell staff and customers where to report incidents.', ref: 'POL-08', flagged: true });
  if (!a.approver.trim())
    items.push({ action: 'Name the person who approves these policies.', why: 'Auditors look for management approval.', ref: 'POL-01', flagged: true });
  if (a.byod === 'yes')
    items.push({ action: 'Enroll personal devices in device management or app protection before they access company data.', why: 'You allow personal devices. Most certifications treat them as in scope.', ref: 'POL-04', flagged: true });
  if (a.itSupport === 'msp')
    items.push({ action: t`Check your contract with ${c.itParty} covers security duties, breach notification and admin access with MFA.`, why: 'Your IT provider holds the keys to every system.', ref: 'POL-11', flagged: true });

  items.push(
    { action: t`Check MFA really is enforced for every user in ${c.platformName}, the password manager, banking and admin accounts.`, why: 'Settings drift, and new accounts are often created without it.', ref: 'POL-03' },
    { action: 'Restore a few files from backup and record the result.', why: 'Untested backups often fail when needed.', ref: 'POL-07' },
    { action: 'Build the asset register: devices, software, cloud services.', why: 'Required by almost every framework and questionnaire.', ref: 'POL-13' },
    { action: 'Build the supplier register and collect security evidence from key suppliers.', why: 'Customers increasingly ask about your suppliers.', ref: 'POL-11' },
    { action: 'Run security awareness training and collect signed acknowledgments of these policies.', why: 'Evidence that staff know the rules.', ref: 'POL-12' },
    { action: 'Print an incident contact sheet (IT support, insurer hotline, legal, key staff).', why: 'You may have no email during a ransomware attack.', ref: 'POL-08' },
    { action: 'Do a first risk assessment and write the top risks in a register.', why: 'Shows the policies were chosen for real risks.', ref: 'POL-01' },
  );

  return items;
}

export function gapReport(c: Ctx): PolicyDoc {
  const items = gapItems(c);
  return {
    id: 'readiness',
    code: 'READY',
    title: 'Readiness Checklist',
    blocks: [
      h('What this is'),
      p('Policies say what should happen. Before you show them to an auditor or send them with a security questionnaire, the things below need to be true in practice. A policy that promises a control you do not have can do more harm than no policy at all.'),
      note('Items marked “From your answers” were raised by something you told us. Work through those first.'),
      table(
        ['Action', 'Why it matters', 'Policy', 'Done'],
        items.map((i) => [sentences(i.flagged && '**From your answers.**', i.action), i.why, i.ref, '']),
        [46, 34, 12, 8],
      ),
    ],
  };
}
