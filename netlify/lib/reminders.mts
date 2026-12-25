// Shared code for the optional renewal reminder emails.
// Stored per person: email address, framework names, the date the reminder is due,
// and whether they confirmed. Nothing about their answers or policies.

import { getStore } from '@netlify/blobs';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export const REMIND_AFTER_DAYS = 335;
export const REPEAT_EVERY_DAYS = 365;
/** Unconfirmed sign-ups are deleted after this many days. */
export const UNCONFIRMED_TTL_DAYS = 7;
/** At most this many emails to one address per day (confirmations and notices). */
export const MAX_EMAILS_PER_DAY = 3;

const DAY = 86_400_000;

export interface Reminder {
  email: string;
  /** Framework names shown in the email, e.g. "HIPAA". */
  packs: string[];
  /** ISO date the next reminder goes out. */
  dueAt: string;
  confirmed: boolean;
  /** sha256 of the secrets in the last few emails' links. The secrets themselves are never stored. */
  tokenHashes: string[];
  createdAt: string;
  updatedAt: string;
  /** Emails sent today, to stop the form being used to flood someone's inbox. */
  sendDay: string;
  sendCount: number;
  lastRemindedAt?: string;
}

/**
 * Netlify gives every deploy of a site the same stored data. Staging and preview copies must
 * not touch the live reminder list or send email, so the functions refuse to run there.
 */
export const isTestCopy = (context: { deploy?: { context?: string } }) => ['branch-deploy', 'deploy-preview', 'preview-server'].includes(context.deploy?.context ?? '');

export const store = () => getStore({ name: 'renewal-reminders', consistency: 'strong' });
export const limits = () => getStore({ name: 'renewal-reminder-limits', consistency: 'strong' });

export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
export const idFor = (email: string) => sha256(normalizeEmail(email));
export const newToken = () => randomBytes(24).toString('base64url');

export function tokenMatches(token: string, hashes: string[]): boolean {
  const a = Buffer.from(sha256(token), 'hex');
  let ok = false;
  for (const h of hashes) {
    const b = Buffer.from(h, 'hex');
    if (a.length === b.length && timingSafeEqual(a, b)) ok = true;
  }
  return ok;
}

/** Adds a new link secret, keeping the last five so links in older emails still work. */
export const withToken = (hashes: string[] | undefined, token: string) => [...(hashes ?? []), sha256(token)].slice(-5);

export const normalizeEmail = (e: string) => e.trim().toLowerCase();
export const validEmail = (e: string) => e.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/.test(e);

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY);
export const today = () => new Date().toISOString().slice(0, 10);

export function siteUrl(): string {
  return (process.env.SITE_URL || process.env.URL || 'https://opensourceitdocs.com').replace(/\/$/, '');
}

export function linkFor(kind: 'confirm' | 'stop', id: string, token: string): string {
  return `${siteUrl()}/api/reminders/${kind}?id=${id}&t=${encodeURIComponent(token)}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

/** Counts an email against the daily cap. Returns false when the cap is reached. */
export function allowSend(r: Reminder): boolean {
  const d = today();
  if (r.sendDay !== d) {
    r.sendDay = d;
    r.sendCount = 0;
  }
  if (r.sendCount >= MAX_EMAILS_PER_DAY) return false;
  r.sendCount += 1;
  return true;
}

// ------------------------------------------------------------------ email

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html: string;
  /** Our own stop link. UniOne uses it for its unsubscribe footer and List-Unsubscribe header. */
  stopUrl?: string;
}

export const mailConfigured = () => Boolean(process.env.UNIONE_API_KEY && process.env.REMINDER_FROM);

/** "Name <address>" or a bare address. */
function parseFrom(from: string): { email: string; name?: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { email: m[2], name: m[1].replace(/^"|"$/g, '') || undefined } : { email: from.trim() };
}

/** Delivery results that mean the address will never get our email, so we stop trying and delete it. */
const GONE = new Set(['unsubscribed', 'invalid', 'complained', 'permanent_unavailable', 'blocked']);

/** 'sent', or 'gone' when the provider refuses this address for good (unsubscribed, complained, invalid). Throws on anything temporary. */
export type SendResult = 'sent' | 'gone';

/**
 * Sends one email through UniOne's Web API (https://docs.unione.io/en/web-api-ref).
 * To use another provider, change only this function.
 */
export async function sendMail(m: Mail): Promise<SendResult> {
  const key = process.env.UNIONE_API_KEY;
  const fromRaw = process.env.REMINDER_FROM;
  if (!key || !fromRaw) throw new Error('Reminder email is not set up (UNIONE_API_KEY, REMINDER_FROM).');
  const from = parseFrom(fromRaw);
  const base = (process.env.UNIONE_API_URL || 'https://api.unione.io/en/transactional/api/v1').replace(/\/$/, '');

  const res = await fetch(`${base}/email/send.json`, {
    method: 'POST',
    headers: { 'X-API-KEY': key, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      message: {
        recipients: [{ email: m.to }],
        subject: m.subject,
        from_email: from.email,
        ...(from.name ? { from_name: from.name } : {}),
        body: { html: m.html, plaintext: m.text },
        // The privacy notice promises no tracking. UniOne turns both on by default;
        // turning them off has to be enabled for the account by UniOne support.
        track_links: 0,
        track_read: 0,
        global_language: 'en',
        ...(m.stopUrl ? { options: { unsubscribe_url: m.stopUrl } } : {}),
      },
    }),
  });

  const body = (await res.json().catch(() => ({}))) as { status?: string; message?: string; code?: number; failed_emails?: Record<string, string> };
  if (res.ok && body.status === 'success') {
    const reason = body.failed_emails?.[m.to];
    if (!reason) return 'sent';
    if (GONE.has(reason)) return 'gone';
    throw new Error(`UniOne could not deliver: ${reason}`);
  }
  // Error 204: every recipient was rejected. With one recipient, that address is refused.
  if (body.code === 204) return 'gone';
  throw new Error(`UniOne answered ${res.status}: ${body.code ?? ''} ${body.message ?? ''}`.trim());
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const FOOTER = 'You get this email because you asked Open Source IT Docs for a yearly reminder. We only use your address for this reminder. We never send marketing and never sell or share your address.';

/** Builds a plain, readable email in both text and HTML. Paragraphs are plain text; one optional button. */
export function compose(to: string, subject: string, paragraphs: string[], button: { label: string; url: string } | null, stopUrl: string): Mail {
  const text = [...paragraphs, ...(button ? [`${button.label}: ${button.url}`] : []), FOOTER, `Stop these reminders: ${stopUrl}`].join('\n\n');
  const p = (s: string) => `<p style="margin:0 0 16px;line-height:1.5">${esc(s)}</p>`;
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f7f8;font-family:Arial,Helvetica,sans-serif;color:#1d2b33">
<div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d6e2e6;border-radius:6px;padding:28px">
<p style="margin:0 0 20px;font-weight:bold;color:#24577a">Open Source IT Docs</p>
${paragraphs.map(p).join('\n')}
${button ? `<p style="margin:24px 0"><a href="${esc(button.url)}" style="background:#24577a;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:4px;display:inline-block">${esc(button.label)}</a></p>` : ''}
<p style="margin:24px 0 0;font-size:13px;line-height:1.5;color:#5a6b73">${esc(FOOTER)} <a href="${esc(stopUrl)}" style="color:#5a6b73">Stop these reminders</a>.</p>
</div></body></html>`;
  return { to, subject, text, html, stopUrl };
}

export const packList = (packs: string[]) => (packs.length <= 1 ? packs[0] ?? 'IT' : `${packs.slice(0, -1).join(', ')} and ${packs[packs.length - 1]}`);

// ------------------------------------------------------------------ small HTML pages for the email links

export function page(title: string, body: string, status = 200): Response {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} | Open Source IT Docs</title>
<style>body{margin:0;padding:48px 20px;background:#f4f7f8;font-family:system-ui,Arial,sans-serif;color:#1d2b33}main{max-width:520px;margin:0 auto;background:#fff;border:1px solid #d6e2e6;border-radius:6px;padding:28px}h1{font-size:1.3rem;margin:0 0 12px;color:#24577a}p{line-height:1.5}button{font:inherit;background:#24577a;color:#fff;border:0;border-radius:4px;padding:10px 18px;cursor:pointer}a{color:#24577a}</style></head>
<body><main><h1>${esc(title)}</h1>${body}<p><a href="${esc(siteUrl())}/">Back to Open Source IT Docs</a></p></main></body></html>`;
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export const para = (s: string) => `<p>${esc(s)}</p>`;

/** A one-button form. Links in emails only show this page; the change happens on the button press, so mail scanners that open links can't confirm or cancel for you. */
export const confirmForm = (label: string) => `<form method="post"><button type="submit">${esc(label)}</button></form>`;

/** Framework names used in reminder emails, by pack id. Kept here so the server never takes free text for the email. */
export const PACK_NAMES: Record<string, string> = {
  general: 'General IT',
  all: 'All frameworks',
  iso27001: 'ISO 27001',
  soc2: 'SOC 2',
  nistcsf: 'NIST CSF',
  hipaa: 'HIPAA',
  cmmc: 'CMMC Level 1',
  pci: 'PCI DSS',
  ce: 'Cyber Essentials',
  nis2: 'NIS2',
  gdpr: 'GDPR',
};
