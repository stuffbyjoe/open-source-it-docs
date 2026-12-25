import { useEffect, useRef } from 'react';
import { config, remindersEnabled } from '../lib/config';
import { ui } from '../i18n/core';
import { Rich, strong } from '../i18n/react';

type Item = [string, string];

/** Plain-language explanation of how the site protects people's information. Wording follows the actual setup (reminders on or off). */
export function SecurityInfo() {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const open = () => ref.current?.showModal();
    if (window.location.hash === '#security') open();
    const onHash = () => window.location.hash === '#security' && open();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const close = () => {
    ref.current?.close();
    if (window.location.hash === '#security') history.replaceState(null, '', window.location.pathname);
  };

  const stored: Item[] = [
    [
      ui('What we keep'),
      remindersEnabled
        ? ui('The site has no accounts. Your answers are saved only in this browser on this computer. If you ask for a yearly reminder, we keep only your email address, the name of the policy set and the reminder date.')
        : ui('Nothing. The site has no accounts and no database. Your answers are saved only in this browser on this computer.'),
    ],
    [ui('Taking it with you'), ui('Use “Save progress file” to keep a copy you can open later or on another computer with “Open saved progress”. Clearing your browser data deletes your answers, so keep a copy.')],
  ];

  const items: Item[] = [
    [ui('Your documents never leave your computer'), ui('The policies are built inside your web browser. The finished Word and PDF files, and the text of your policies, are never sent to our server.')],
    ...stored,
    [ui('No accounts'), ui('There is nothing to sign in to, and no password to leak.')],
    [ui('Encrypted connection'), ui('The site only works over HTTPS, and browsers are told never to connect any other way.')],
    [ui('Locked-down pages'), ui('The site tells your browser to run only our own code, block everything else, and refuse to be shown inside other websites. This stops a common class of attacks that inject or hijack pages.')],
    [ui('No tracking'), ui('No ads, no analytics, no tracking cookies and no selling of data.')],
    ...(remindersEnabled
      ? ([[ui('Reminder emails'), ui('Optional. We send one email to confirm the address is yours before any reminder goes out. Every email has a link that stops reminders and deletes your address. The links in our emails only open a page with a button, so a mail scanner opening a link cannot change anything.')]] as Item[])
      : []),
    [ui('Your data, your call'), ui('At the bottom of your workspace you can save a copy of your data or delete it from this browser at any time.')],
    [ui('Open source'), ui('Every line of code is public, so anyone can check that the site does what this page says.')],
  ];

  return (
    <>
      <button type="button" className="link howlink" onClick={() => ref.current?.showModal()}>
        {ui('Security')}
      </button>
      <dialog ref={ref} className="guide how" aria-labelledby="sec-title" onClose={close}>
        <div className="guide__head">
          <h2 id="sec-title">{ui('How we keep your information safe')}</h2>
          <button type="button" className="btn guide__close" onClick={close}>
            {ui('Close')}
          </button>
        </div>
        <p className="how__lede">{ui('This page explains, in plain terms, what happens to the information you enter on this site.')}</p>
        <dl className="how__faq secinfo">
          {items.map(([q, a]) => (
            <div key={q}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
        <h3 className="how__faqhead">{ui('Found a problem?')}</h3>
        <p className="secinfo__report">
          <Rich text={ui`If you think you have found a security issue, email <b>${'security@opensourceitdocs.com'}</b>. Please tell us privately before posting it publicly, so we can fix it first.`} tags={{ b: strong }} />
          {config.repoUrl && (
            <>
              {' '}
              <a href={config.repoUrl} target="_blank" rel="noopener noreferrer">
                {ui('You can also read the source code')}
              </a>
            </>
          )}
        </p>
        <button type="button" className="btn btn--primary" onClick={close}>
          {ui('Got it')}
        </button>
      </dialog>
    </>
  );
}
