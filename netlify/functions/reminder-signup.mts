// POST /api/reminders  { email, pack, startDate, website }
// Signs someone up for a yearly renewal reminder. New addresses get a confirmation
// email first (double opt-in); nothing else is sent until they confirm.

import type { Config, Context } from '@netlify/functions';
import {
  PACK_NAMES, REMIND_AFTER_DAYS, UNCONFIRMED_TTL_DAYS, type Reminder,
  addDays, allowSend, compose, formatDate, idFor, isTestCopy, limits, linkFor, mailConfigured, newToken,
  normalizeEmail, packList, sendMail, sha256, store, today, validEmail, withToken,
} from '../lib/reminders.mts';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

/** Same answer whether or not the address was already signed up, so the form can't be used to find out who uses the site. */
const OK = (dueAt: string) => json({ ok: true, dueAt });

/** At most 10 sign-ups per hour from one IP address. Only a hash of the address is kept, for one hour. */
async function ipAllowed(ip: string): Promise<boolean> {
  if (!ip) return true;
  const hour = new Date().toISOString().slice(0, 13);
  const key = `${hour}/${sha256(`${ip}|${hour}`)}`;
  const s = limits();
  const n = ((await s.get(key, { type: 'json' })) as number | null) ?? 0;
  if (n >= 10) return false;
  await s.setJSON(key, n + 1);
  return true;
}

export default async (req: Request, context: Context) => {
  if (isTestCopy(context)) return json({ error: 'Reminders are switched off on this test copy of the site.' }, 503);
  if (!mailConfigured()) return json({ error: 'Reminders are not switched on for this copy of the site.' }, 503);

  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return json({ error: 'Not allowed.' }, 403);

  let body: { email?: unknown; pack?: unknown; startDate?: unknown; website?: unknown };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return json({ error: 'Send the form again.' }, 400);
  }

  // Hidden field that people never see. Bots fill it in; pretend it worked.
  if (typeof body.website === 'string' && body.website.trim()) return OK(addDays(new Date(), REMIND_AFTER_DAYS).toISOString());

  const email = typeof body.email === 'string' ? normalizeEmail(body.email) : '';
  if (!validEmail(email)) return json({ error: 'Enter a full email address, like you@yourbusiness.com.' }, 400);
  const packName = typeof body.pack === 'string' ? PACK_NAMES[body.pack] : undefined;
  if (!packName) return json({ error: 'Choose a certification first.' }, 400);

  // The reminder counts from when the policy set was approved, but never from the past more than a year or from the future.
  const now = new Date();
  let start = typeof body.startDate === 'string' ? new Date(body.startDate) : now;
  if (Number.isNaN(start.getTime()) || start > now) start = now;
  if (addDays(start, REMIND_AFTER_DAYS) < now) start = now;
  const dueAt = addDays(start, REMIND_AFTER_DAYS).toISOString();

  if (!(await ipAllowed(context.ip))) return json({ error: 'Too many requests. Try again in an hour.' }, 429);

  const s = store();
  const id = idFor(email);
  const existing = (await s.get(id, { type: 'json' })) as Reminder | null;
  const token = newToken();
  const stamp = now.toISOString();

  const rec: Reminder = existing
    ? { ...existing, packs: [...new Set([...existing.packs, packName])].slice(-11), dueAt, tokenHashes: withToken(existing.tokenHashes, token), updatedAt: stamp }
    : { email, packs: [packName], dueAt, confirmed: false, tokenHashes: withToken([], token), createdAt: stamp, updatedAt: stamp, sendDay: today(), sendCount: 0 };

  const stopUrl = linkFor('stop', id, token);
  const send = allowSend(rec);
  await s.setJSON(id, rec);
  if (!send) return OK(dueAt);

  const when = formatDate(dueAt);
  const mail = rec.confirmed
    ? compose(
        email,
        'Your policy review reminder date has changed',
        [
          `Someone, hopefully you, set a new reminder date on Open Source IT Docs for this address.`,
          `We will remind you to review your ${packList(rec.packs)} policies on ${when}.`,
          `If this was not you, use the link below to stop all reminders. We will then delete your address.`,
        ],
        null,
        stopUrl,
      )
    : compose(
        email,
        'Confirm your yearly policy review reminder',
        [
          `You asked Open Source IT Docs to remind you when your ${packList(rec.packs)} policies are due for their yearly review.`,
          `Press the button to confirm. We will then send one reminder on ${when}, and one each year after that until you tell us to stop.`,
          `If you did not ask for this, ignore this email. We delete unconfirmed addresses after ${UNCONFIRMED_TTL_DAYS} days.`,
        ],
        { label: 'Confirm my reminder', url: linkFor('confirm', id, token) },
        stopUrl,
      );

  try {
    if ((await sendMail(mail)) === 'gone') {
      await s.delete(id);
      return json({ error: 'We cannot send email to this address. It may have unsubscribed before, or it may not accept our mail.' }, 422);
    }
  } catch (e) {
    console.error('reminder-signup: send failed', (e as Error).message);
    return json({ error: 'We could not send the email just now. Try again later.' }, 502);
  }
  return OK(dueAt);
};

export const config: Config = { path: '/api/reminders', method: 'POST' };
