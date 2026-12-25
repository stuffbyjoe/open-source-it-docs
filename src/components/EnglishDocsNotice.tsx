import { ui } from '../i18n/core';
import { languageName, useLang } from '../i18n/react';

/** Says up front that only the site is translated. Shown on every screen while a language other than English is chosen. */
export function EnglishDocsNotice() {
  const lang = useLang();
  return (
    <div role="status">
      {lang !== 'en' && (
        <div className="docslang">
          <p className="docslang__main">{ui('Your policy documents will be in English.')}</p>
          <p>{ui`Only this website is in the language you chose (${languageName(lang)}). Please type your answers in English too, because they appear in the documents exactly as you write them.`}</p>
        </div>
      )}
    </div>
  );
}
