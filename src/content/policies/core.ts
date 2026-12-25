import { type Ctx, type PolicyDoc, h, h3, p, ul, ol, note, scope, enforcement, review, when, num, count, every, t } from '../blocks';

export function infosec(c: Ctx): PolicyDoc {
  return {
    id: 'infosec',
    code: 'POL-01',
    title: 'Information Security Policy',
    blocks: [
      h('Purpose'),
      p(
        t`This is the top-level security policy for ${c.co}. It explains why we protect information, who is responsible for doing so, and which other policies set out the detail. Every other policy in this set sits under this one.`,
      ),
      ...scope(c, 'It covers all information we hold, in any format, and every device, account and service we use to handle it.'),
      h('Our commitment'),
      p(
        t`${c.co} protects the confidentiality, integrity and availability of the information entrusted to us by customers, staff and partners. We do this in proportion to the risks we face and the size of our business, and we comply with ${c.privacyLaw}, our contracts, and any certification we hold or are working towards.`,
      ),
      h('Security objectives'),
      ul(
        'Only the right people can get to our information, and only for as long as they need it.',
        'Information is accurate and changes are made only by people allowed to make them.',
        'We can keep working, or recover quickly, if a device, service or office is lost.',
        'Staff know how to spot and report a security problem.',
        'We meet the legal, regulatory and contractual requirements that apply to us.',
      ),
      h('Roles and responsibilities'),
      ul(
        t`**${c.approver}** has overall accountability for information security, approves this policy set, and makes sure enough time and money are available to follow it.`,
        t`**${c.ownerRole}** owns this policy set, keeps it up to date, keeps the risk register, coordinates incident response and is the first point of contact for security questions.`,
        c.a.itSupport === 'msp'
          ? t`**${c.itParty}** runs day-to-day IT operations for us under contract, including the technical controls described in these policies.`
          : false,
        '**All staff** must read and follow these policies, complete security training, protect the devices and accounts they are given, and report anything suspicious straight away.',
      ),
      h('The policy set'),
      p('The following policies support this one. Staff must read the ones that apply to their role when they join and whenever a policy changes.'),
      ul(...c.docTitles.filter((t) => t !== 'Information Security Policy')),
      h('Risk-based approach'),
      p(
        t`We identify the main risks to our information ${c.reviewText} and record them, with an owner and a planned response, in a simple risk register. We choose controls that reduce those risks to a level ${c.approver} is willing to accept.`,
      ),
      h('Reporting security concerns'),
      p(t`Anyone who notices a security problem, or thinks they may have caused one, must report it immediately to ${c.reportTo}. Reporting in good faith will never lead to disciplinary action.`),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function aup(c: Ctx): PolicyDoc {
  return {
    id: 'aup',
    code: 'POL-02',
    title: 'Acceptable Use Policy',
    blocks: [
      h('Purpose'),
      p(t`This policy sets out how you may and may not use ${c.co}'s computers, phones, accounts, email, internet access and information. It exists to protect you, our customers and the business.`),
      ...scope(c),
      h('General use'),
      ul(
        'Company systems are provided for business use. Limited personal use is allowed if it is occasional, does not interfere with your work, and does not break any part of this policy.',
        t`Information created or stored on company systems belongs to ${c.co}. We may monitor use of company systems where the law allows, to protect the business and to investigate suspected misuse.`,
        'You are responsible for everything done with your accounts. Never share your password, sign-in codes or security keys with anyone, including colleagues or IT support.',
      ),
      h('You must not'),
      ul(
        'Access, create, store or send material that is illegal, offensive, discriminatory, harassing or sexually explicit.',
        'Try to get into accounts, systems or information you have not been given access to.',
        'Install software, browser extensions or apps on company devices unless they are on the approved list or you have permission.',
        'Turn off, bypass or interfere with security tools such as antivirus, encryption, updates or firewalls.',
        t`Move company information to personal email, personal cloud storage or unapproved apps, including AI chat tools, unless ${c.owner} has approved that tool for that kind of information.`,
        'Use company systems to run a private business, mine cryptocurrency or break copyright.',
        'Connect unknown USB drives or other devices to company equipment.',
      ),
      h('Email, messaging and phishing'),
      ul(
        'Treat unexpected attachments, links and requests with suspicion, even when they appear to come from someone you know.',
        'Never change bank details, pay an invoice or send sensitive information because of an email alone. Confirm by phone using a number you already have, not one in the message.',
        t`Report suspected phishing to ${c.reportTo} and do not forward it to colleagues.`,
        'Use your work email address only for work. Do not use it to sign up for personal services.',
      ),
      h('Generative AI tools'),
      p(
        t`You may use AI tools that ${c.owner} has approved. Do not enter confidential or personal information into any AI tool that has not been approved for that purpose, and check AI output for accuracy before relying on it or sending it to a customer.`,
      ),
      h('Social media and public statements'),
      p(t`Do not post confidential information about ${c.co}, our customers or our systems. Do not post photos that show screens, documents, badges or passwords.`),
      h('Leaving the company'),
      p('When you leave, you must return all company devices, documents and access cards, and you must not keep copies of company information.'),
      ...enforcement(c),
      ...review(c),
      h('Acknowledgement'),
      p(t`I have read and understood the ${c.co} Acceptable Use Policy and agree to follow it.`),
      p('Name: ______________________________    Signature: ______________________________    Date: ______________'),
    ],
  };
}

export function access(c: Ctx): PolicyDoc {
  const a = c.a;
  const pwLen = num(a.passwordMinLength, 14, 8);
  const lock = num(a.screenLockMinutes, 10, 1);
  return {
    id: 'access',
    code: 'POL-03',
    title: 'Access Control and Authentication Policy',
    blocks: [
      h('Purpose'),
      p(t`This policy makes sure that only the right people can sign in to ${c.co}'s systems, and that each person can only reach the information they need for their job.`),
      ...scope(c, t`It covers ${c.platformName} and every other system, app and cloud service we use.`),
      h('Principles'),
      ul(
        '**Least privilege.** People get the minimum access needed to do their job.',
        '**One person, one account.** Shared accounts are not allowed except where a system offers no alternative; any exception is recorded and its password is held in the password manager.',
        '**Separate admin accounts.** Administrator rights are used only from a separate admin account, never from the account used for email and web browsing.',
      ),
      h('Joining, moving and leaving'),
      ol(
        t`Access for a new starter is requested by their manager and approved by ${c.owner} before it is set up.`,
        t`When someone changes role, access they no longer need is removed within ${count(num(a.roleChangeDays, 5, 1), 'working days')}.`,
        'When someone leaves, all of their accounts are disabled on their last working day (immediately for a dismissal), and company devices are collected and wiped or reassigned.',
        t`${c.owner} reviews who has access to each key system ${every(num(a.accessReviewMonths, 6, 1))} and removes anything that is no longer needed. The review is recorded.`,
      ),
      h('Passwords'),
      ul(
        t`Passwords must be at least ${pwLen} characters. A passphrase of several random words is easiest to remember.`,
        'Every account must have its own unique password. Never reuse a work password anywhere else.',
        t`Passwords are stored in ${c.pm}. Do not write them down or keep them in documents, spreadsheets or browsers outside the password manager.`,
        'Change a password immediately if you think it may be known to someone else, and report it.',
        'Default passwords on new devices and services must be changed before they are used.',
        'We do not force regular password changes, because that leads to weaker passwords. We force a change when compromise is suspected.',
      ),
      h('Multi-factor authentication'),
      p(
        t`Multi-factor authentication (MFA) is required on every account that offers it, and always on email, ${c.platformName}, the password manager, banking, remote access, and any administrator account. Where possible, use an authenticator app, passkey or security key rather than text message codes.`,
      ),
      ...when(a.mfaStatus !== 'all', note(a.mfaStatus === 'some' ? t`MFA is not yet on every account. ${c.owner} is turning it on for the rest and tracks progress until every account is covered.` : t`MFA is being introduced. ${c.owner} is responsible for turning it on for every account, starting with email and administrator accounts.`)),
      p('Never approve an MFA prompt you did not start. Report unexpected prompts immediately, as they usually mean someone has your password.'),
      h('Locking and sessions'),
      ul(
        t`Screens must lock automatically after no more than ${count(lock, 'minutes', false)} without use, and you must lock your screen whenever you step away.`,
        'Accounts must lock or slow down sign-in attempts after repeated failures, where the system allows it.',
      ),
      ...when(c.health || c.fci || c.cards,
        h('Logging of access'),
        p('Sign-ins and changes to permissions on systems that hold sensitive information are logged, and logs are kept as described in the Data Retention and Disposal Policy.'),
      ),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function devices(c: Ctx): PolicyDoc {
  const a = c.a;
  const lock = num(a.screenLockMinutes, 10, 1);
  const mdm = a.deviceManagement.trim();
  const av = a.antiMalware.trim();
  const byod =
    c.a.byod === 'no'
      ? [p('Personal devices must not be used to access company systems or information. Only devices supplied and managed by the company may be used.')]
      : c.a.byod === 'limited'
        ? [
            p('Personal phones may be used for company email, chat and MFA apps only, provided that:'),
            ul(
              'the phone runs a version of its operating system that still gets security updates;',
              'it is protected by a PIN of at least six digits, a password or biometrics, and locks automatically;',
              t`company apps are installed through ${mdm || t`${c.platformName}'s app protection or device management where we provide it`}, so company data can be wiped without touching your personal data;`,
              'you tell us straight away if the phone is lost or stolen.',
            ),
            p('Personal laptops and tablets must not be used for company work.'),
          ]
        : [
            p('Personal devices may be used for company work if they meet every condition below. By using a personal device you agree to these conditions.'),
            ul(
              'The device is registered with us before first use.',
              t`It runs a supported operating system and installs security updates within ${count(num(a.patchCriticalDays, 14, 1), 'days', false)} of release.`,
              'It has a screen lock, full-disk encryption and up-to-date anti-malware turned on.',
              t`Company data stays inside approved apps or ${c.platformName}, and is not saved to the device's own storage or personal cloud accounts.`,
              'We may remove company data and accounts from the device when you leave or if it is lost. We will not access your personal data.',
            ),
          ];
  return {
    id: 'devices',
    code: 'POL-04',
    title: 'Device and Endpoint Security Policy',
    blocks: [
      h('Purpose'),
      p('Laptops, desktops, phones and tablets are where most attacks start. This policy sets the minimum protection every device must have before it is used for company work.'),
      ...scope(c, 'It covers every company-owned device and any personal device used for work.'),
      h('Baseline for company devices'),
      ul(
        'Runs an operating system that is still supported by its maker and receives security updates.',
        'Has full-disk encryption turned on (BitLocker, FileVault or the built-in encryption on phones).',
        av ? t`Has anti-malware protection (${av}) that is switched on, updates itself, and scans files when they are opened.` : 'Has anti-malware protection that is switched on, updates itself, and scans files when they are opened. The built-in protection in Windows and macOS is acceptable if kept on.',
        'Has its firewall switched on.',
        t`Locks automatically after no more than ${count(lock, 'minutes', false)} and needs a password, PIN or biometric to unlock.`,
        'Is set up from a standard secure configuration: unnecessary software and accounts are removed, auto-run is off, and staff do not have administrator rights for daily work.',
        'Only runs software from trusted sources such as official app stores or vendor websites, and only software that is needed for the job.',
        mdm ? t`Is recorded in the asset register and enrolled in ${mdm} so it can be located, locked or wiped remotely.` : 'Is recorded in the asset register and, where possible, enrolled in device management so it can be located, locked or wiped remotely.',
      ),
      ...when(a.diskEncryption !== 'all', note(a.diskEncryption === 'some' ? t`Encryption is not yet on every device. ${c.owner} is turning it on for the rest.` : t`Device encryption is being introduced. ${c.owner} is responsible for turning it on for every laptop and phone.`)),
      h('Malware'),
      p(t`If you think a device is infected, disconnect it from the network (turn off Wi-Fi or unplug the cable), do not turn it off, and contact ${c.reportTo} straight away.`),
      h('Lost or stolen devices'),
      p(t`Report a lost or stolen device to ${c.reportTo} within ${count(num(a.lostDeviceHours, 1, 1), 'hours')} of noticing. ${c.itParty} will lock or wipe it remotely and reset any passwords that may be stored on it.`),
      h('Personal devices'),
      ...byod,
      h('Removable media'),
      p('USB drives and other removable media should be avoided. If one must be used, it must be encrypted, used only for business, and scanned for malware before files are opened.'),
      h('Disposal'),
      p('Devices are wiped using a method that makes data unrecoverable, or physically destroyed, before they are sold, recycled or returned at the end of a lease. The disposal is recorded in the asset register.'),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export function remote(c: Ctx): PolicyDoc {
  return {
    id: 'remote',
    code: 'POL-05',
    title: 'Remote Working Policy',
    blocks: [
      h('Purpose'),
      p(t`${c.co} lets people work ${c.a.workLocation === 'remote' ? t('remotely') : t('from home and other locations')}. This policy explains how to keep company information safe when you are not in ${c.a.workLocation === 'remote' ? t('a company-controlled space') : t('the office')}.`),
      ...scope(c, 'It applies whenever company work is done outside a company office.'),
      h('Your workspace'),
      ul(
        'Work where other people, including family members, cannot see your screen or overhear confidential calls.',
        'Lock your screen whenever you leave your device, even at home.',
        'Do not print confidential information at home unless you can store and shred it securely.',
        'Keep devices out of sight in cars and never leave them unattended in public places.',
      ),
      h('Networks'),
      ul(
        'Your home Wi-Fi must use WPA2 or WPA3 encryption with a strong password, and the router’s default admin password must have been changed.',
        c.a.vpn ? 'Public Wi-Fi in cafes, hotels and airports may be used only with the company VPN switched on. A phone hotspot is safer.' : 'Public Wi-Fi in cafes, hotels and airports may be used only for services protected by HTTPS. A phone hotspot is safer.',
        'Keep your home router’s software up to date.',
      ),
      h('Devices and data'),
      ul(
        'Use company-approved devices that meet the Device and Endpoint Security Policy.',
        t`Save work in ${c.platformName} or other approved company storage, not on the local device or in personal accounts.`,
        'Do not let anyone else use a device you use for company work.',
      ),
      h('Working abroad'),
      p(t`Get approval from ${c.owner} before working from another country. Some countries restrict encryption, and taking certain data abroad can break data protection law or contract terms.`),
      ...enforcement(c),
      ...review(c),
    ],
  };
}

export { h3 };
