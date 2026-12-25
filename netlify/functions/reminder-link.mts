// GET/POST /api/reminders/confirm?id=&t=   confirms a sign-up
// GET/POST /api/reminders/stop?id=&t=      stops reminders and deletes the address
// GET only shows a button. The change happens on POST, so link scanners in mail
// systems can't act for the person. POST "List-Unsubscribe=One-Click" (RFC 8058)
// from a mail app's own unsubscribe button also works.

import type { Config, Context } from '@netlify/functions';
import { type Reminder, confirmForm, formatDate, isTestCopy, page, packList, para, store, tokenMatches } from '../lib/reminders.mts';

export default async (req: Request, context: Context) => {
  if (isTestCopy(context)) return page('Not available here', para('This is a test copy of the site. Use the link in your email.'), 503);
  const action = context.params.action;
  const url = new URL(req.url);
  const id = url.searchParams.get('id') ?? '';
  const token = url.searchParams.get('t') ?? '';

  const bad = () => page('This link has expired', para('The link is not valid any more. If you still want a reminder, sign up again on the site.'), 404);
  if (!/^[0-9a-f]{64}$/.test(id) || !token || token.length > 100) return bad();

  const s = store();
  const rec = (await s.get(id, { type: 'json' })) as Reminder | null;

  if (action === 'stop') {
    if (!rec) return page('Reminders stopped', para('There are no reminders for this address. Nothing more will be sent.'));
    if (!tokenMatches(token, rec.tokenHashes)) return bad();
    if (req.method !== 'POST') return page('Stop reminders?', para(`We will stop all reminders to ${rec.email} and delete the address.`) + confirmForm('Stop reminders and delete my address'));
    await s.delete(id);
    return page('Reminders stopped', para('Done. We deleted your address and will not email you again.'));
  }

  // confirm
  if (!rec || !tokenMatches(token, rec.tokenHashes)) return bad();
  if (rec.confirmed) return page('Reminder confirmed', para(`You are all set. We will email you on ${formatDate(rec.dueAt)}.`));
  if (req.method !== 'POST') return page('Confirm your reminder', para(`We will remind ${rec.email} to review the ${packList(rec.packs)} policies on ${formatDate(rec.dueAt)}, and once a year after that.`) + confirmForm('Confirm my reminder'));
  await s.setJSON(id, { ...rec, confirmed: true, updatedAt: new Date().toISOString() } satisfies Reminder);
  return page('Reminder confirmed', para(`Thank you. We will email you on ${formatDate(rec.dueAt)}. Every reminder has a link to stop them.`));
};

export const config: Config = { path: '/api/reminders/:action(confirm|stop)', method: ['GET', 'POST'] };
