import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';
const KEY = 'ositd.theme';

const current = (): Theme => (document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

function saved(): Theme | null {
  try {
    const v = window.localStorage.getItem(KEY);
    return v === 'dark' || v === 'light' ? v : null;
  } catch {
    return null;
  }
}

const device = (): MediaQueryList | undefined => window.matchMedia?.('(prefers-color-scheme: dark)');

/**
 * Light or dark, for the Dark mode setting in the accessibility menu. Until someone
 * chooses, the site follows the device setting, including when it changes.
 */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(current);
  const [chosen, setChosen] = useState(() => saved() !== null);

  const show = (t: Theme) => {
    document.documentElement.setAttribute('data-theme', t);
    setTheme(t);
  };

  useEffect(() => {
    const mq = device();
    if (!mq || chosen) return;
    const onChange = (e: MediaQueryListEvent) => show(e.matches ? 'dark' : 'light');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [chosen]);

  /** Pass null to go back to following the device. */
  const choose = (t: Theme | null) => {
    show(t ?? (device()?.matches ? 'dark' : 'light'));
    setChosen(t !== null);
    try {
      if (t) window.localStorage.setItem(KEY, t);
      else window.localStorage.removeItem(KEY);
    } catch {
      /* private mode: applies for this visit only */
    }
  };

  return { dark: theme === 'dark', chosen, choose };
}
