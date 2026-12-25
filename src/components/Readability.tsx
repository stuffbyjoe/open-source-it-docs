import { useState } from 'react';
import { msg, tr, ui } from '../i18n/core';
import { HeaderMenu } from './HeaderMenu';
import { useTheme } from './ThemeToggle';

/** Also read by public/theme-init.js, so settings apply before the page draws and on the framework pages. */
const KEY = 'ositd.read';

const GROUPS: { title: string; options: [id: string, label: string][] }[] = [
  {
    title: msg('Reading'),
    options: [
      ['large', msg('Larger text')],
      ['spacing', msg('More space between lines')],
      ['dyslexia', msg('Dyslexia-friendly font')],
    ],
  },
  {
    title: msg('Colour'),
    options: [
      ['dark', msg('Dark mode')],
      ['contrast', msg('High contrast')],
      ['grey', msg('Greyscale')],
    ],
  },
  {
    title: msg('Finding your way'),
    options: [
      ['links', msg('Highlight links')],
      ['focus', msg('Highlight the selected field or button')],
      ['still', msg('Stop animations')],
    ],
  },
];

const current = () => (document.documentElement.getAttribute('data-read') ?? '').split(' ').filter(Boolean);

function apply(on: string[]) {
  document.documentElement.setAttribute('data-read', on.join(' '));
  try {
    if (on.length) window.localStorage.setItem(KEY, on.join(' '));
    else window.localStorage.removeItem(KEY);
  } catch {
    /* private mode: applies for this visit only */
  }
}

/** Accessibility settings, adapted from the WardenAssist widget on the Techwardens website. The styles are in global.css under "Readability". */
export function Readability() {
  const [on, setOn] = useState<string[]>(current);
  const theme = useTheme();
  const change = (next: string[]) => {
    apply(next);
    setOn(next);
  };

  const isOn = (id: string) => (id === 'dark' ? theme.dark : on.includes(id));
  const set = (id: string, value: boolean) => {
    if (id === 'dark') theme.choose(value ? 'dark' : 'light');
    else change(value ? [...on, id] : on.filter((x) => x !== id));
  };
  const reset = () => {
    change([]);
    theme.choose(null);
  };

  return (
    <HeaderMenu name="read" label={ui('Accessibility settings')} face={<span className="aa" aria-hidden="true">Aa</span>}>
      {() => (
        <>
          <h2>{ui('Accessibility settings')}</h2>
          {GROUPS.map((g) => (
            <fieldset key={g.title}>
              <legend>{tr(g.title)}</legend>
              {g.options.map(([id, label]) => (
                <label key={id} className="check">
                  <input type="checkbox" checked={isOn(id)} onChange={(e) => set(id, e.target.checked)} />
                  <span>{tr(label)}</span>
                </label>
              ))}
            </fieldset>
          ))}
          <button type="button" className="link" disabled={!on.length && !theme.chosen} onClick={reset}>
            {ui('Reset')}
          </button>
        </>
      )}
    </HeaderMenu>
  );
}
