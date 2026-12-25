// Runs once a day. Sends reminders that are due, moves each one forward a year,
// and deletes sign-ups that were never confirmed.

import type { Config, Context } from '@netlify/functions';
import {
  REPEAT_EVERY_DAYS, UNCONFIRMED_TTL_DAYS, type Reminder,
  addDays, compose, isTestCopy, limits, linkFor, mailConfigured, newToken, packList, sendMail, siteUrl, store, withToken,
} from '../lib/reminders.mts';

/** Stay well inside the 30 second limit for scheduled functions; anything left goes out tomorrow. */
const MAX_PER_RUN = 150;
const DEADLINE_MS = 22_000;

export default async (_req: Request, context: Context) => {
  if (isTestCopy(context)) return;
  const started = Date.now();
  const now = new Date();
  const s = store();
  let sent = 0;
  let removed = 0;
  let failed = 0;

  if (mailConfigured()) {
    const { blobs } = await s.list();
    for (const { key } of blobs) {
      if (sent >= MAX_PER_RUN || Date.now() - started > DEADLINE_MS) break;
      const rec = (await s.get(key, { type: 'json' })) as Reminder | null;
      if (!rec) continue;

      if (!rec.confirmed) {
        if (addDays(new Date(rec.createdAt), UNCONFIRMED_TTL_DAYS) < now) {
          await s.delete(key);
          removed++;
        }
        continue;
      }
      if (new Date(rec.dueAt) > now) continue;

      // A fresh secret for each email, so old links stop working.
      const token = newToken();
      const stopUrl = linkFor('stop', key, token);
      const mail = compose(
        rec.email,
        `Time to review your ${packList(rec.packs)} policies`,
        [
          `It is almost a year since you created your ${packList(rec.packs)} policies on Open Source IT Docs, so their yearly review is due in about a month.`,
          'To renew them: open the site, check that your answers still match how your business works today, then create a new major version and have it approved.',
          'If you saved a progress file last year, open it on the site to start from your old answers.',
        ],
        { label: 'Review my policies', url: `${siteUrl()}/` },
        stopUrl,
      );
      try {
        if ((await sendMail(mail)) === 'gone') {
          // Unsubscribed through the provider, complained, or the address no longer exists.
          await s.delete(key);
          removed++;
          continue;
        }
      } catch (e) {
        failed++;
        console.error('reminder-send: send failed', (e as Error).message);
        continue; // try again tomorrow
      }
      await s.setJSON(key, {
        ...rec,
        tokenHashes: withToken(rec.tokenHashes, token),
        dueAt: addDays(new Date(rec.dueAt), REPEAT_EVERY_DAYS).toISOString(),
        lastRemindedAt: now.toISOString(),
        updatedAt: now.toISOString(),
      } satisfies Reminder);
      sent++;
    }
  }

  // Rate-limit counters only matter for an hour.
  const cutoff = new Date(now.getTime() - 2 * 3_600_000).toISOString().slice(0, 13);
  const { directories } = await limits().list({ directories: true });
  for (const dir of directories) {
    if (dir < cutoff) {
      const { blobs } = await limits().list({ prefix: `${dir}/` });
      for (const b of blobs) await limits().delete(b.key);
    }
  }

  console.log(`reminder-send: sent ${sent}, failed ${failed}, removed ${removed}`);
};

export const config: Config = { schedule: '@daily' };
