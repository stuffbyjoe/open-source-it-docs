import { useMemo, useState } from 'react';
import type { Workspace } from '../model/types';
import { assemble } from '../content/policySet';
import { NOT_COVERED } from '../content/seo';
import { suggestedKeys } from '../model/questions';
import { PLAIN, fmtDate } from '../generate/meta';
import { tr, ui, withLang } from '../i18n/core';
import { useLang } from '../i18n/react';

export interface Formats {
  docx: boolean;
  pdf: boolean;
}

interface Props {
  ws: Workspace;
  /** When the last set was made, here or in an older version of the site */
  lastIssued?: string;
  /** How many versions an older saved file holds */
  earlierCount: number;
  busy: boolean;
  progress: string;
  error: string;
  toCheckCount: number;
  onDownload: (f: Formats) => void;
  onPlainLook: () => void;
}

export function PolicyPanel({ ws, lastIssued, earlierCount, busy, progress, error, toCheckCount, onDownload, onPlainLook }: Props) {
  const lang = useLang();
  const [docx, setDocx] = useState(true);
  const [pdf, setPdf] = useState(true);
  // Titles are listed in English, as they are in the download.
  const docs = useMemo(() => withLang('en', () => assemble(ws.answers).docs), [ws.answers]);
  const suggestedCount = useMemo(() => suggestedKeys(ws.answers, ws.confirmed).length, [ws.answers, ws.confirmed]);
  const noFormat = !docx && !pdf;
  const saved = { ...PLAIN, ...ws.branding };
  const ownLook = Boolean(saved.logo) || saved.primaryColor !== PLAIN.primaryColor || saved.accentColor !== PLAIN.accentColor || saved.docFont !== PLAIN.docFont;
  const otherPack = Boolean(ws.selectedPack && ws.selectedPack !== 'general');

  return (
    <div className="panel">
      <h2>{ui('Your policy set')}</h2>
      <p className="help">{ui('The core set every business should have, in Word and PDF.')}</p>
      {lang !== 'en' && <p className="help">{ui('The documents are in English.')}</p>}

      <details className="doclist limits">
        <summary>{ui('What this set won’t do for you')}</summary>
        <ul>
          {NOT_COVERED.map((l) => (
            <li key={l.slice(0, 40)}>{tr(l)}</li>
          ))}
        </ul>
      </details>

      <details className="doclist">
        <summary>{ui`${docs.length} documents in this set`}</summary>
        <ol lang="en">
          {docs.map((d) => (
            <li key={d.id}>{d.title}</li>
          ))}
        </ol>
      </details>

      {otherPack && (
        <p className="warn">
          {ui('Your saved work was made for a named framework. This site creates the General set only. Your framework answers are kept in your progress file.')}
        </p>
      )}
      {Boolean(ws.branding?.wordTemplate) && <p className="help">{ui('Word templates are not used on this site. Yours is kept in your progress file.')}</p>}
      {ownLook && (
        <p className="help">
          {ui('Your documents still use the logo, colours and font you saved before.')}{' '}
          <button type="button" className="link" onClick={onPlainLook}>
            {ui('Use the plain design')}
          </button>
        </p>
      )}
      {earlierCount > 0 && <p className="help">{ui('Your earlier versions are kept in your progress file. Those of the General set are also listed at the end of each document.')}</p>}

      <div className="status" aria-live="polite">
        <p>{lastIssued ? ui`You last downloaded this set on ${fmtDate(lastIssued)}.` : ui('You have not downloaded this set yet.')}</p>
      </div>

      <fieldset className="formats">
        <legend>{ui('Download as')}</legend>
        <label className="check">
          <input type="checkbox" checked={docx} onChange={(e) => setDocx(e.target.checked)} />
          <span>{ui('Word (.docx), editable')}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={pdf} onChange={(e) => setPdf(e.target.checked)} />
          <span>{ui('PDF')}</span>
        </label>
      </fieldset>

      {suggestedCount > 0 && (
        <p className="warn">
          {suggestedCount === 1
            ? ui('One answer is still the one we suggested, marked “Suggested” in the form. Your policies state it as fact, and a policy that says you do something you don’t can count against you with a customer, auditor or insurer. Check it is true.')
            : ui`${suggestedCount} answers are still the ones we suggested, marked “Suggested” in the form. Your policies state them as fact, and a policy that says you do something you don’t can count against you with a customer, auditor or insurer. Check each one is true.`}
        </p>
      )}

      {toCheckCount > 0 && (
        <p className="warn">
          {toCheckCount === 1
            ? ui('One question is marked to check. Your documents will use the answers as they are now.')
            : ui`${toCheckCount} questions are marked to check. Your documents will use the answers as they are now.`}
        </p>
      )}

      <button type="button" className="btn btn--primary" disabled={busy || noFormat} onClick={() => onDownload({ docx, pdf })}>
        {busy ? progress || ui('Working…') : ui('Download my policies')}
      </button>
      {noFormat && <p className="error">{ui('Choose Word, PDF or both.')}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <p className="help small">{ui('Documents are built in your browser. The text of your policies is never sent to our server.')}</p>
    </div>
  );
}
