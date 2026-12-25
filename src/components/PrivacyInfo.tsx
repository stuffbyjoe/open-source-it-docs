import { useEffect, useRef } from 'react';
import { config, remindersEnabled } from '../lib/config';
import { fmtDate } from '../generate/meta';
import { AFFILIATES } from '../lib/affiliates';
import { sentences, t, ui } from '../i18n/core';

const UPDATED = '2026-12-26';
const CONTACT = 'security@opensourceitdocs.com';

type Section = [string, string[]];

/** Privacy notice and terms of use. Wording follows the real setup (affiliate links and reminders on or off). */
export function PrivacyInfo() {
  const ref = useRef<HTMLDialogElement>(null);
  const operator = config.operatorName || t('the maintainers of Open Source IT Docs');

  useEffect(() => {
    const open = () => ref.current?.showModal();
    if (window.location.hash === '#privacy') open();
    const onHash = () => window.location.hash === '#privacy' && open();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const close = () => {
    ref.current?.close();
    if (window.location.hash === '#privacy') history.replaceState(null, '', window.location.pathname);
  };

  const privacy: Section[] = [
    [ui('Who we are'), [ui`Open Source IT Docs is run by ${operator}. For anything about your data, email ${CONTACT}.`]],
    [
      ui('What we collect'),
      [
        remindersEnabled
          ? ui('Nothing, unless you ask for a yearly review reminder (see below). Your answers are saved only in your own browser. They never reach us.')
          : ui('Nothing. Your answers are saved only in your own browser. They never reach us.'),
      ],
    ],
    ...(remindersEnabled
      ? ([
          [
            ui('Yearly review reminders'),
            [
              ui('This is optional. If you ask for a reminder, we keep your email address, the name of the policy set, the date the reminder is due and whether you confirmed the address. We do not keep your answers or your policies with it.'),
              ui('We use your address only to send the reminder, once a year, plus one email to confirm the address is yours and a notice if the reminder date changes. No newsletters, no marketing. We never sell your address or share it with anyone, except the services that store it and deliver the email for us: Netlify, which hosts the site and keeps the list, and UniOne, which sends the emails.'),
              ui('If you do not confirm within 7 days, we delete the address. Every reminder has a link that stops reminders and deletes your address straight away.'),
            ],
          ],
        ] as Section[])
      : []),
    [ui('Your documents'), [ui('Policies are built inside your browser. The text of your policies and the finished files are never sent to us.')]],
    [
      ui('Hosting'),
      [ui('The site is hosted by Netlify. Like any web host, Netlify receives technical details of each visit, such as your IP address and browser type, to deliver the site and protect it from attacks. We do not use these details to identify or profile you.')],
    ],
    ...(AFFILIATES.length
      ? ([
          [
            ui('Affiliate links'),
            [
              ui('Some tool suggestions are affiliate links: if you buy through them, we may earn a commission at no extra cost to you. They appear only next to a gap your own answers show, and they never change what your policies say. Clicking one takes you to that company’s website, which has its own privacy policy and may set its own cookies. We do not share your answers with anyone.'),
            ],
          ],
        ] as Section[])
      : []),
    [
      ui('Cookies and storage'),
      [
        ui('We do not use tracking or advertising cookies, and we have no analytics.'),
        ui('If you choose a language or accessibility settings, your browser remembers the choice. It is not sent to us.'),
        ui('Your browser stores your progress so you can come back to it. This is necessary for the service you asked for, so no consent banner is needed.'),
      ],
    ],
    [ui('Emails you send us'), [ui('If you email us, we keep the message and our reply only as long as needed to deal with it.')]],
    [
      ui('Why we are allowed to do this'),
      [
        ui('Hosting data is processed because we have a legitimate interest in running a secure website.'),
        ...(remindersEnabled ? [ui('Reminder emails are sent only with your consent, which you give by confirming your address. You can withdraw it at any time with the link in any reminder.')] : []),
      ],
    ],
    [
      ui('Your rights'),
      [
        sentences(
          t`You can ask to see, correct or delete the personal data we hold about you, or object to how we use it, by emailing ${CONTACT}.`,
          ui('Data in your browser is under your control: use “Delete my data” at the bottom of the workspace, or clear your browser data.'),
        ),
        ui('If you are unhappy with how we handle your data, you can complain to the data protection authority where you live.'),
      ],
    ],
  ];

  const terms: Section[] = [
    [ui('Free to use'), [ui('The site and its policy templates are free. The code is MIT licensed and the template text is CC BY 4.0, so you may edit and use your documents however you like.')]],
    [
      ui('Not legal advice'),
      [ui('The policies are a starting point written in good faith. They are not legal, compliance or professional advice, and using them does not guarantee you will pass an audit or certification. Have them reviewed for your own situation.')],
    ],
    [ui('Your answers'), [ui('You are responsible for the answers you give and for making sure your policies match what your business actually does.')]],
    [ui('No warranty'), [ui('The site is provided as it is, without warranties of any kind. To the extent the law allows, we are not liable for any loss arising from using it or the documents it produces.')]],
    [ui('Changes'), [ui('We may update the site, the templates and these terms. The date below shows when this page last changed.')]],
  ];

  const render = (sections: Section[]) =>
    sections.map(([h, ps]) => (
      <div key={h}>
        <dt>{h}</dt>
        {ps.map((p) => (
          <dd key={p.slice(0, 40)}>{p}</dd>
        ))}
      </div>
    ));

  return (
    <>
      <a href="#privacy" onClick={(e) => (e.preventDefault(), ref.current?.showModal())}>
        {ui('Privacy and terms')}
      </a>
      <dialog ref={ref} className="guide how" aria-labelledby="privacy-title" onClose={close}>
        <div className="guide__head">
          <h2 id="privacy-title">{ui('Privacy and terms')}</h2>
          <button type="button" className="btn guide__close" onClick={close}>
            {ui('Close')}
          </button>
        </div>
        <h3 className="how__faqhead">{ui('Privacy notice')}</h3>
        <dl className="how__faq">{render(privacy)}</dl>
        <h3 className="how__faqhead">{ui('Terms of use')}</h3>
        <dl className="how__faq">{render(terms)}</dl>
        <p className="help">{ui`Last updated ${fmtDate(UPDATED)}.`}</p>
        <button type="button" className="btn btn--primary" onClick={close} style={{ marginTop: '1rem' }}>
          {ui('Close')}
        </button>
      </dialog>
    </>
  );
}
