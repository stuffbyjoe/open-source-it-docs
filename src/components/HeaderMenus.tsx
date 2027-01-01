import { useEffect, useRef } from 'react';
import type { AccessibilityMenu } from 'accessibility-menu/react';
import type { LanguageMenu } from 'site-translation';
import { ui } from '../i18n/core';
import { useLang } from '../i18n/react';

/*
 * The two menus come from their own repos: github.com/stuffbyjoe/site-translation and
 * github.com/stuffbyjoe/accessibility-menu. Their wording is passed in from here, so it is
 * translated with the rest of the site. Their look is in global.css under "header menus".
 */

/** Hidden while English is the only language that is ready. */
export function LanguageSwitcher() {
  const lang = useLang();
  const menu = useRef<LanguageMenu>(null);
  useEffect(() => {
    if (!menu.current) return;
    menu.current.labels = {
      title: ui('Language'),
      failed: ui('That language could not be loaded. Check your connection and try again.'),
    };
  }, [lang]);
  return <language-menu ref={menu} />;
}

/** Accessibility settings. public/theme-init.js applies saved ones before the page draws. */
export function Readability() {
  const lang = useLang();
  const menu = useRef<AccessibilityMenu>(null);
  useEffect(() => {
    if (!menu.current) return;
    menu.current.labels = {
      title: ui('Accessibility settings'),
      reading: ui('Reading'),
      large: ui('Larger text'),
      spacing: ui('More space between lines'),
      dyslexia: ui('Dyslexia-friendly font'),
      color: ui('Color'),
      dark: ui('Dark mode'),
      contrast: ui('High contrast'),
      grey: ui('Grayscale'),
      finding: ui('Finding your way'),
      links: ui('Highlight links'),
      focus: ui('Highlight the selected field or button'),
      still: ui('Stop animations'),
      reset: ui('Reset'),
    };
  }, [lang]);
  return <accessibility-menu ref={menu} storage-key="ositd" options="large spacing dyslexia dark contrast grey links focus still" />;
}
