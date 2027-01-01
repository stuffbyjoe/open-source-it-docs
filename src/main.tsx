import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/schibsted-grotesk/400.css';
import '@fontsource/schibsted-grotesk/500.css';
import '@fontsource/schibsted-grotesk/700.css';
import '@fontsource/schibsted-grotesk/800.css';
import 'accessibility-menu/menu.css';
import 'accessibility-menu/settings.css';
import 'site-translation/menu.css';
import './styles/global.css';
import App from './App';
import 'accessibility-menu';
import { startLanguages } from './i18n/core';

// The pre-built English page shows while another language loads. If it cannot load, the site opens in English.
startLanguages({ storageKey: 'ositd.lang' }).then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  ),
);
