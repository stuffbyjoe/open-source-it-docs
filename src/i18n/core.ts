/**
 * Translation, from github.com/stuffbyjoe/site-translation. Its README explains t, ui, msg and
 * the others. Here are also the phrases that only the policy documents use.
 */
import { count, t, type Phrase } from 'site-translation';

export * from 'site-translation';

/** "every month", "every three months", "once a year", "every 18 months" */
export function every(months: number): Phrase {
  if (months === 1) return t('every month');
  if (months === 12) return t('once a year');
  if (months === 24) return t('every two years');
  return t`every ${count(months, 'months')}`;
}

/** Bare duration for "within X" or "kept for X": months that are whole years read as years. */
export function span(months: number): Phrase {
  return months % 12 === 0 ? count(months / 12, 'years') : count(months, 'months');
}
