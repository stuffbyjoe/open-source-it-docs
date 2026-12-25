import { NOT_COVERED } from '../content/seo';
import { FAQ } from '../content/siteCopy';
import { SetList } from './SetList';
import { msg, tr, ui } from '../i18n/core';
import { Rich, useLang } from '../i18n/react';

/** Built by `npm run sample` from the same sample answers as `npm run test:generate`. */
export const SAMPLE_ZIP = '/samples/example-general-it-policies.zip';

const SIMPLE_STEPS: [string, string][] = [
  [msg('Answer the questions'), msg('About your business and how you work. Most already have an answer filled in.')],
  [msg('Check what we filled in'), msg('Your policies state your answers as fact, so confirm each one is true.')],
  [msg('Download your policies'), msg('A zip with every policy in Word and PDF, ready to share.')],
];

export function Landing({ onStart, onOpenFile, returning = false }: { onStart: () => void; onOpenFile?: () => void; returning?: boolean }) {
  const lang = useLang();
  const startLabel = returning ? ui('Back to my policies') : ui('Start my policies');

  return (
    <main id="main" className="landing">
      <section className="simple" aria-labelledby="simple-title">
        <h2 id="simple-title">{ui('Need written IT policies for your business? This site writes them for you, free.')}</h2>
        <ol className="simple__steps">
          {SIMPLE_STEPS.map(([title, text]) => (
            <li key={title}>
              <strong>{tr(title)}</strong>
              <span>{tr(text)}</span>
            </li>
          ))}
        </ol>
        <div className="simple__go">
          <button type="button" className="btn btn--onblue" onClick={onStart}>
            {startLabel}
          </button>
          <p>{ui('No sign-up needed. It takes about an hour, and your answers stay on your computer.')}</p>
        </div>
      </section>

      <section className="hero">
        <div className="hero__copy">
          <h1>{ui('IT policies for your business, without hiring a consultant.')}</h1>
          <p className="lede">
            {ui('Customers, insurers and auditors increasingly ask small businesses for written IT policies: how you handle passwords, backups, laptops and security problems. Answer plain-English questions about how you work and this site writes a complete general set for you, in Word and PDF. When something changes, update an answer and download a new set.')}{' '}
            <a href="#how-it-works">{ui('See how it works')}</a>
          </p>
          <p className="help">
            <Rich
              text={ui('Want to see the result first? <a>Download an example set</a>: the General IT policies for a made-up dental practice, in Word and PDF (a zip of about 0.8 MB).')}
              tags={{
                a: (s) => (
                  <a href={SAMPLE_ZIP} download>
                    {s}
                  </a>
                ),
              }}
            />
            {lang !== 'en' && ` ${ui('The policies, and this example, are in English.')}`}
          </p>
          <div className="signin">
            <div className="signin__row signin__row--start">
              <button className="btn btn--primary" type="button" onClick={onStart}>
                {startLabel}
              </button>
              {!returning && onOpenFile && (
                <button className="btn" type="button" onClick={onOpenFile}>
                  {ui('Open saved progress')}
                </button>
              )}
            </div>
            <p className="help">
              {returning
                ? ui('Your answers are just as you left them.')
                : ui('Your answers stay in this browser and are never sent to a server. Already started on another computer, or updating last year’s policies? Open the zip you downloaded last time.')}
            </p>
          </div>
        </div>
        <div className="hero__ledger">
          <SetList />
        </div>
      </section>

      <section className="explain">
        <div>
          <h2>{ui('What you get')}</h2>
          <ul className="plain">
            <li>{ui('13 to 16 policies, depending on your answers, covering passwords, devices, backups, incidents, suppliers, privacy and more, written in plain English.')}</li>
            <li>{ui('A readiness checklist of what has to be true in practice, raised from your own answers.')}</li>
            <li>{ui('A staff acknowledgement log for everyone to sign.')}</li>
            <li>{ui('A saved copy of your answers, so you can make a new set when something changes.')}</li>
          </ul>
        </div>
        <div>
          <h2>{ui('What this set won’t do for you')}</h2>
          <ul className="plain">
            {NOT_COVERED.map((l) => (
              <li key={l.slice(0, 40)}>{tr(l)}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2>{ui('Good to know')}</h2>
          <p>
            {ui('Documents are built in your browser, so the text of your policies never touches our server. The templates are open source and free to use. They are a strong starting point, not legal advice. Have them checked against your own situation.')}{' '}
            <a href="#security">{ui('How we keep your information safe')}</a>
          </p>
        </div>
      </section>

      <section className="faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{ui('Common questions')}</h2>
        <dl>
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt>{tr(q)}</dt>
              <dd>{tr(a)}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
