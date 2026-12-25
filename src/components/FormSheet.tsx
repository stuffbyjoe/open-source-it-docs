import type { Answers } from '../model/types';
import { SECTIONS, suggestedKeys, type Field } from '../model/questions';
import { FieldSuggestion } from './Recommendations';
import { tr, ui } from '../i18n/core';
import { Rich } from '../i18n/react';

interface Props {
  answers: Answers;
  errors: Partial<Record<keyof Answers, string>>;
  toCheck: string[];
  confirmed: string[];
  onConfirm: (key: string) => void;
  onToggleCheck: (key: string) => void;
  onAnswer: <K extends keyof Answers>(key: K, value: Answers[K]) => void;
}

export function FormSheet({ answers, errors, toCheck, confirmed, onToggleCheck, onConfirm, onAnswer }: Props) {
  const suggested = new Set(suggestedKeys(answers, confirmed));
  return (
    <>
    <nav className="jump" aria-label={ui('Form sections')}>
      {SECTIONS.map((s) => (
        <a key={s.id} href={`#sec-${s.id}`}>
          {tr(s.nav)}
        </a>
      ))}
    </nav>
    <div className="sheet">
      {SECTIONS.map((s) => (
        <section key={s.id} className="sheet__section" aria-labelledby={`sec-${s.id}`}>
          <h2 id={`sec-${s.id}`}>{tr(s.title)}</h2>
          <p className="sheet__intro">{tr(s.intro)}</p>
          {(() => {
            const here = s.fields.filter((x) => suggested.has(x.key as string)).map((x) => x.key as string);
            return here.length > 1 ? (
              <p className="sheet__suggested">
                <Rich
                  text={ui`${here.length} answers in this section are marked Suggested: we filled them in for you. Click Suggested to confirm one, or <a>confirm all of them if you have checked they are true</a>`}
                  tags={{
                    a: (x) => (
                      <button type="button" className="link" onClick={() => here.forEach(onConfirm)}>
                        {x}
                      </button>
                    ),
                  }}
                />
              </p>
            ) : null;
          })()}
          <div className={s.id === 'data' ? 'checks' : 'grid'}>
            {s.fields
              .filter((f) => !f.when || f.when(answers))
              .map((f) => (
                <FieldInput key={f.key} field={f} answers={answers} error={errors[f.key]} flagged={toCheck.includes(f.key)} suggested={suggested.has(f.key)} onConfirm={onConfirm} onToggleCheck={onToggleCheck} onAnswer={onAnswer} />
              ))}
          </div>
        </section>
      ))}
    </div>
    </>
  );
}

function FieldInput({
  field: f,
  answers,
  error,
  flagged,
  suggested,
  onConfirm,
  onToggleCheck,
  onAnswer,
}: {
  field: Field;
  answers: Answers;
  error?: string;
  flagged: boolean;
  suggested: boolean;
  onConfirm: (key: string) => void;
  onToggleCheck: (key: string) => void;
  onAnswer: Props['onAnswer'];
}) {
  const id = `f-${f.key}`;
  const helpId = f.help ? `${id}-help` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [helpId, errId].filter(Boolean).join(' ') || undefined;
  const value = answers[f.key];
  const set = (v: string | boolean) => onAnswer(f.key, v as never);
  const later = (
    <div className="field__marks">
    {suggested && (
      <button
        type="button"
        className="suggested"
        title={ui('We filled in this answer for you. Change it if it is not what you actually do, or click here to confirm it is true.')}
        aria-label={ui('Suggested answer. Click to confirm it is true.')}
        onClick={() => onConfirm(f.key)}
      >
        {ui('Suggested')}
      </button>
    )}
    <button type="button" className={`later${flagged ? ' later--on' : ''}`} aria-pressed={flagged} onClick={() => onToggleCheck(f.key)}>
      {flagged ? ui('Marked to check') : ui('Check later')}
    </button>
    </div>
  );
  // Hints sit under the answer, so labels and boxes that are side by side stay in line.
  const foot = (
    <div className="field__foot">
      {error && (
        <p id={errId} className="error">
          {error}
        </p>
      )}
      {f.help && (
        <p id={helpId} className="help">
          {tr(f.help)}
        </p>
      )}
      {later}
      <FieldSuggestion field={f.key} answers={answers} />
    </div>
  );
  const flagClass = flagged ? ' field--flagged' : '';

  if (f.type === 'yesno') {
    return (
      <div className={`field yesno${flagClass}`} role="radiogroup" aria-labelledby={`${id}-label`} aria-describedby={describedBy}>
        <div className="labelrow">
          <span id={`${id}-label`} className="labelrow__text">
            {tr(f.label)}
          </span>
        </div>
        <div className="yesno__opts">
          {[
            ['yes', true],
            ['no', false],
          ].map(([label, v]) => (
            <label key={String(label)} className="check">
              <input type="radio" name={id} checked={value === v} onChange={() => set(v as boolean)} />
              <span>{label === 'yes' ? ui('Yes') : ui('No')}</span>
            </label>
          ))}
        </div>
        {foot}
      </div>
    );
  }

  if (f.type === 'number') {
    return (
      <div className={`field${error ? ' field--error' : ''}${flagClass}`}>
        <div className="labelrow">
          <label htmlFor={id}>{tr(f.label)}</label>
        </div>
        <div className="num">
          <input
            id={id}
            type="number"
            inputMode="numeric"
            min={f.min}
            max={f.max}
            step={1}
            value={Number.isFinite(value as number) ? String(value) : ''}
            onChange={(e) => onAnswer(f.key, (e.target.value === '' ? NaN : Number(e.target.value)) as never)}
            onBlur={(e) => {
              const n = Math.round(Number(e.target.value));
              const lo = f.min ?? 0;
              const hi = f.max ?? 100000;
              if (!Number.isFinite(n) || e.target.value === '') onAnswer(f.key, lo as never);
              else if (n < lo || n > hi || n !== Number(e.target.value)) onAnswer(f.key, Math.min(hi, Math.max(lo, n)) as never);
            }}
            aria-describedby={describedBy}
          />
          <span>{f.unit && tr(f.unit)}</span>
        </div>
        {foot}
      </div>
    );
  }

  if (f.type === 'check') {
    return (
      <label className="check" htmlFor={id}>
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => set(e.target.checked)} />
        <span>{tr(f.label)}</span>
      </label>
    );
  }

  return (
    <div className={`field${f.type === 'textarea' ? ' field--wide' : ''}${error ? ' field--error' : ''}${flagClass}`}>
      <div className="labelrow">
        <label htmlFor={id}>
          {tr(f.label)}
          {f.required && <span className="req"> {ui('(required)')}</span>}
        </label>
      </div>
      {f.type === 'select' ? (
        <select id={id} value={String(value)} onChange={(e) => set(e.target.value)} aria-describedby={describedBy}>
          {f.options!.map((o) => (
            <option key={o.value} value={o.value}>
              {tr(o.label)}
            </option>
          ))}
        </select>
      ) : f.type === 'textarea' ? (
        <textarea id={id} rows={2} value={String(value)} onChange={(e) => set(e.target.value)} aria-describedby={describedBy} />
      ) : (
        <input
          id={id}
          type={f.type}
          value={String(value)}
          placeholder={f.placeholder && tr(f.placeholder)}
          onChange={(e) => set(e.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          autoComplete="off"
        />
      )}
      {foot}
    </div>
  );
}
