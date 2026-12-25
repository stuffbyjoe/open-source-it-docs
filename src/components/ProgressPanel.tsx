import { useState } from 'react';
import { FIELD_LABELS, SECTIONS } from '../model/questions';
import { getLang, standIn, t, tr, ui } from '../i18n/core';
import { Rich, strong } from '../i18n/react';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

const time = (d: Date) => d.toLocaleTimeString(getLang() === 'en' ? [] : getLang(), { hour: '2-digit', minute: '2-digit' });

export function SaveLine({ state, error, savedAt }: { state: SaveState; error: string; savedAt: Date | null }) {
  return (
    <p className={`savestate savestate--${state}`} aria-live="polite">
      {state === 'saving' && ui('Saving…')}
      {state === 'saved' && savedAt && ui`Saved in this browser at ${time(savedAt)}`}
      {state === 'error' && error}
    </p>
  );
}

const sectionOf = (key: string) => SECTIONS.find((s) => s.fields.some((f) => f.key === key))?.title ?? '';

interface Props {
  state: SaveState;
  error: string;
  savedAt: Date | null;
  toCheck: string[];
  onSaveNow: () => void;
  onUncheck: (key: string) => void;
  onExport: () => void;
}

export function ProgressPanel({ state, error, savedAt, toCheck, onSaveNow, onUncheck, onExport }: Props) {
  const [done, setDone] = useState(false);

  const saveAndLeave = () => {
    onSaveNow();
    setDone(true);
  };

  const jump = (key: string) => {
    const el = document.getElementById(`f-${key}`) ?? document.querySelector<HTMLElement>(`[name="f-${key}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el?.focus({ preventScroll: true });
  };

  return (
    <div className="progress">
      <div className="progress__row">
        <h2>{ui('Your progress')}</h2>
        <SaveLine state={state} error={error} savedAt={savedAt} />
      </div>
      <p className="help">
        {ui('Every answer saves as you type in this browser.')}{' '}
        <Rich text={ui('Not sure of an answer? Use <b>Check later</b> under the question and it will be listed here.')} tags={{ b: strong }} />
      </p>

      {toCheck.length > 0 && (
        <div className="tocheck">
          <p>
            <strong>
              {ui`${toCheck.length} ${toCheck.length === 1 ? t('question') : t('questions')} to check`}
            </strong>
          </p>
          <ul>
            {toCheck.map((k) => (
              <li key={k}>
                <button type="button" className="link" onClick={() => jump(k)}>
                  {tr(FIELD_LABELS[k] ?? k)}
                </button>
                <span className="tocheck__sec">{sectionOf(k)}</span>
                <button type="button" className="link tocheck__done" onClick={() => onUncheck(k)} aria-label={ui`Mark “${standIn(FIELD_LABELS[k] ?? k)}” as checked`}>
                  {ui('Done')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {done && state !== 'error' ? (
        <div className="progress__done" role="status">
            <p>
              <Rich
                text={ui('<b>Your answers are saved in this browser.</b> Come back on this computer and they will be here. To carry on somewhere else, <a>save a progress file</a> and open it there with <b>Open saved progress</b> at the top of the page.')}
                tags={{
                  b: strong,
                  a: (s) => (
                    <button type="button" className="link" onClick={onExport}>
                      {s}
                    </button>
                  ),
                }}
              />
            </p>
          <button type="button" className="link" onClick={() => setDone(false)}>
            {ui('Keep working')}
          </button>
        </div>
      ) : (
        <button type="button" className="btn" onClick={saveAndLeave} disabled={state === 'saving'}>
          {ui('Save and finish later')}
        </button>
      )}
    </div>
  );
}
