import { useState } from 'react';
import { ui } from '../i18n/core';
import { AVAILABLE, chooseLang, languageName, multilingual, useLang } from '../i18n/react';
import { HeaderMenu } from './HeaderMenu';

/** Adapted from the Techwardens website. Hidden while English is the only language that is ready. */
export function LanguageSwitcher() {
  const lang = useLang();
  const [failed, setFailed] = useState(false);
  if (!multilingual) return null;

  const pick = async (code: string, close: () => void) => {
    setFailed(false);
    try {
      await chooseLang(code);
      close();
    } catch {
      setFailed(true);
    }
  };

  return (
    <HeaderMenu
      name="lang"
      label={`${ui('Language')}: ${languageName(lang)}`}
      face={
        <>
          <span>{lang.toUpperCase()}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </>
      }
    >
      {(close) => (
        <>
          <ul className="langs">
            {AVAILABLE.map((l) => (
              <li key={l.code}>
                <button type="button" lang={l.code} aria-current={l.code === lang ? 'true' : undefined} onClick={() => pick(l.code, close)}>
                  {l.name}
                </button>
              </li>
            ))}
          </ul>
          {failed && (
            <p className="error" role="alert">
              {ui('That language could not be loaded. Check your connection and try again.')}
            </p>
          )}
        </>
      )}
    </HeaderMenu>
  );
}
