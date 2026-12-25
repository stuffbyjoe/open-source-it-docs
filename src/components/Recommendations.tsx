import type { Answers } from '../model/types';
import { AFFILIATES, DISCLOSURE, affiliateFor } from '../lib/affiliates';
import { tr, ui } from '../i18n/core';

/** Side-panel card: tools that fill gaps in the user's own answers. Shows nothing when no gap or no link is configured. */
export function Recommendations({ answers }: { answers: Answers }) {
  const items = AFFILIATES.filter((a) => a.needed(answers));
  if (!items.length) return null;
  return (
    <aside className="recs" aria-labelledby="recs-title">
      <h2 id="recs-title">{ui('Tools that close your gaps')}</h2>
      <p className="help">{ui('Based on your answers, your policies require these but you do not have them yet.')}</p>
      <ul>
        {items.map((a) => (
          <li key={a.id}>
            <p className="recs__need">{tr(a.need)}</p>
            <a href={a.url} target="_blank" rel="sponsored noopener noreferrer" className="recs__name">
              {a.name}
              <span className="sr-only"> {ui('(affiliate link, opens in a new tab)')}</span>
            </a>
            <p className="recs__blurb">{tr(a.blurb)}</p>
          </li>
        ))}
      </ul>
      <p className="recs__disclosure">
        {tr(DISCLOSURE)} <a href="#privacy">{ui('More about affiliate links')}</a>
      </p>
    </aside>
  );
}

/** One-line suggestion under a question, shown while the answer is blank. */
export function FieldSuggestion({ field, answers }: { field: keyof Answers; answers: Answers }) {
  const a = affiliateFor(field);
  if (!a || !a.needed(answers)) return null;
  return (
    <p className="suggest">
      {ui('Need one?')}{' '}
      <a href={a.url} target="_blank" rel="sponsored noopener noreferrer">
        {a.name}
        <span className="sr-only"> {ui('(opens in a new tab)')}</span>
      </a>{' '}
      <span className="suggest__tag" title={tr(DISCLOSURE)}>
        {ui('Affiliate link')}
      </span>
    </p>
  );
}
