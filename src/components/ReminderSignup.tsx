import { useState } from 'react';
import { getLang, t, ui } from '../i18n/core';
import { Rich, strong } from '../i18n/react';

/** Days after the policy set is created that the reminder goes out, about a month before the yearly review. */
export const REMIND_AFTER_DAYS = 335;
const SAVED_KEY = 'ositd.reminder.v1';

interface Saved {
  email: string;
  dueAt: string;
}

function readSaved(): Saved | null {
  try {
    const raw = window.localStorage.getItem(SAVED_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

const longDate = (d: Date) => d.toLocaleDateString(getLang() === 'en' ? undefined : getLang(), { day: 'numeric', month: 'long', year: 'numeric' });

interface Props {
  /** When the last set was downloaded, if one has been */
  lastIssued?: string;
}

/** Optional yearly reminder. The address goes to our server only if the person presses the button. */
export function ReminderSignup({ lastIssued }: Props) {
  const [saved, setSaved] = useState<Saved | null>(readSaved);
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [error, setError] = useState('');

  const start = lastIssued ? new Date(lastIssued) : new Date();
  const due = new Date(start.getTime() + REMIND_AFTER_DAYS * 86_400_000);
  const from = lastIssued ? t`your last download (${longDate(start)})` : t('today');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError(ui('Enter a full email address, like you@yourbusiness.com.'));
      document.getElementById('reminder-email')?.focus();
      return;
    }
    setState('sending');
    setError('');
    try {
      const res = await fetch('/api/reminders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: value, pack: 'general', startDate: start.toISOString(), website }),
      });
      const body = (await res.json().catch(() => ({}))) as { dueAt?: string; error?: string };
      if (!res.ok) throw new Error(body.error || ui('We could not set up the reminder just now. Try again later.'));
      const rec = { email: value, dueAt: body.dueAt ?? due.toISOString() };
      try {
        window.localStorage.setItem(SAVED_KEY, JSON.stringify(rec));
      } catch {
        /* storage off: the reminder still works */
      }
      setSaved(rec);
      setState('sent');
    } catch (err) {
      setError((err as Error).message);
      setState('idle');
    }
  };

  if (saved && state !== 'idle') {
    return (
      <div className="panel reminder" aria-live="polite">
        <h2>{ui('Yearly review reminder')}</h2>
        <p>
          <strong>{ui('Check your inbox.')}</strong>{' '}
          {ui`We sent an email to ${saved.email}. If this is a new address, press the button in it to confirm. Your reminder is set for ${longDate(new Date(saved.dueAt))}.`}
        </p>
        <p className="help small">{ui('Not there after a few minutes? Check your spam folder.')}</p>
      </div>
    );
  }

  return (
    <form className="panel reminder" onSubmit={submit} noValidate>
      <h2>{ui('Yearly review reminder')}</h2>
      <p className="help">
        {ui('Customers and auditors expect you to review and re-approve your policies once a year.')}{' '}
        <Rich text={ui`If you like, we will email you ${REMIND_AFTER_DAYS} days after ${from}, on <b>${longDate(due)}</b>, so you have about a month to renew them.`} tags={{ b: strong }} />
      </p>
      {saved && (
        <p className="help">
          {ui`A reminder for ${saved.email} is set for ${longDate(new Date(saved.dueAt))}. Sign up again to move it to the date above.`}
        </p>
      )}
      <div className="field">
        <label htmlFor="reminder-email">
          {ui('Your email')} <span className="req">{ui('(optional)')}</span>
        </label>
        <input
          id="reminder-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby="reminder-promise"
        />
      </div>
      {/* Hidden from people; bots that fill in every field are ignored. */}
      <div className="reminder__hp" aria-hidden="true">
        <label htmlFor="reminder-website">{ui('Leave this empty')}</label>
        <input id="reminder-website" type="text" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      <p className="reminder__promise" id="reminder-promise">
        {ui('We will not spam you or sell your address. It is used only to send this reminder, once a year. Every email has a link to stop reminders and delete your address.')}
      </p>
      <button type="submit" className="btn" disabled={state === 'sending'}>
        {state === 'sending' ? ui('Sending…') : ui('Remind me')}
      </button>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="help small">{ui('We send one email first to check the address is yours. Your answers and policies are never sent with it.')}</p>
    </form>
  );
}
