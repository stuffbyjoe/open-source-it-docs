import { useEffect, useRef, useState } from 'react';
import { config } from './lib/config';
import { hasSavedWork, importAll } from './lib/store';
import { Landing } from './components/Landing';
import { Workspace } from './components/Workspace';
import { HowItWorks } from './components/HowItWorks';
import { SecurityInfo } from './components/SecurityInfo';
import { PrivacyInfo } from './components/PrivacyInfo';
import { EnglishDocsNotice } from './components/EnglishDocsNotice';
import { LanguageSwitcher } from './components/LanguageSwitcher';
import { Readability } from './components/Readability';
import { readProgressFile } from './lib/progressFile';
import { t, ui } from './i18n/core';
import { Rich, useLang } from './i18n/react';

const STARTED_KEY = 'ositd.started';

function startedLocally(): boolean {
  try {
    return window.localStorage.getItem(STARTED_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  useLang(); // redraws everything below when the language changes
  const [started, setStarted] = useState(startedLocally);
  // Bumped after opening a progress file so the workspace reloads from storage.
  const [workspaceKey, setWorkspaceKey] = useState(0);
  const [opening, setOpening] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  // Shows the start page on top of the workspace. The workspace stays mounted underneath,
  // so nothing typed in the last moment before switching is lost.
  const [intro, setIntro] = useState(() => window.location.hash === '#start');

  // Links from the pre-built pages: /?start=1. Older links may also name a framework, which is ignored.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('framework') && !params.has('start')) return;
    if (params.get('start') === '1') start();
    history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const onHash = () => window.location.hash === '#start' && setIntro(true);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const showStart = (e?: React.MouseEvent) => {
    e?.preventDefault();
    setIntro(true);
    window.scrollTo({ top: 0 });
  };

  const backToWork = () => {
    setIntro(false);
    if (window.location.hash === '#start') history.replaceState(null, '', window.location.pathname);
    window.scrollTo({ top: 0 });
  };

  const start = () => {
    try {
      window.localStorage.setItem(STARTED_KEY, '1');
    } catch {
      /* private mode: still works for this visit */
    }
    setStarted(true);
    backToWork();
  };

  const chooseFile = () => {
    setNotice(null);
    fileInput.current?.click();
  };

  const openProgress = async (file: File | undefined) => {
    if (fileInput.current) fileInput.current.value = '';
    if (!file) return;
    try {
      const data = await readProgressFile(file);
      if (hasSavedWork()) {
        const ok = window.confirm(
          `${ui('Opening this file replaces the answers saved in this browser. Save a progress file first if you want to keep them.')}\n\n${ui('Open the file now?')}`,
        );
        if (!ok) return;
      }
      // Unmount the workspace first so a pending autosave cannot overwrite the file we are opening.
      setOpening(true);
      await new Promise((r) => setTimeout(r, 0));
      importAll(data.workspace, data.versions);
      try {
        window.localStorage.setItem(STARTED_KEY, '1');
      } catch {
        /* private mode */
      }
      setStarted(true);
      setIntro(false);
      setWorkspaceKey((k) => k + 1);
      const name = data.workspace.answers.companyName?.trim();
      setNotice({
        kind: 'ok',
        text: ui`Opened saved progress${name ? t` for ${name}` : ''}. Change any answers, then download your new set.`,
      });
      window.scrollTo({ top: 0 });
    } catch (e) {
      setNotice({ kind: 'error', text: (e as Error).message });
    } finally {
      setOpening(false);
    }
  };

  return (
    <>
      <input ref={fileInput} type="file" accept=".json,.zip,application/json,application/zip" hidden onChange={(e) => openProgress(e.target.files?.[0])} />
      <a href="#main" className="skip">
        {ui('Skip to content')}
      </a>
      <header className="site">
        <a className="wordmark" href="#start" onClick={showStart} aria-label={ui('Open Source IT Docs start page')}>
          <img className="logo-light" src="/brand/logo.svg" alt="Open Source IT Docs" width="281" height="64" />
          <img className="logo-dark" src="/brand/logo-white.svg" alt="Open Source IT Docs" width="281" height="64" />
        </a>
        <nav aria-label={ui('Site')}>
          {started && !intro && (
            <a href="#start" className="howlink navlink" onClick={showStart}>
              {ui('Start page')}
            </a>
          )}
          <button type="button" className="btn btn--small" onClick={chooseFile}>
            {ui('Open saved progress')}
          </button>
          <HowItWorks />
          <SecurityInfo />
          <LanguageSwitcher />
          <Readability />
          {config.donateUrl && (
            <a className="donate" href={config.donateUrl} target="_blank" rel="noopener noreferrer">
              {ui('Donate')}
            </a>
          )}
        </nav>
      </header>

      <EnglishDocsNotice />

      {started && !intro && (
        <p className="banner" role="note">
          {ui('Your answers are saved in this browser only. Every download includes a progress file, so you can carry on later from any computer.')}
        </p>
      )}

      {notice && (
        <div className={`notice notice--${notice.kind}`} role={notice.kind === 'error' ? 'alert' : 'status'}>
          <p>{notice.text}</p>
          <button type="button" className="link" onClick={() => setNotice(null)}>
            {ui('Dismiss')}
          </button>
        </div>
      )}

      {opening ? (
        <p className="loading">{ui('Opening your saved progress…')}</p>
      ) : started ? (
        <>
          {intro && <Landing returning onStart={backToWork} onOpenFile={chooseFile} />}
          <main id={intro ? undefined : 'main'} hidden={intro}>
            <Workspace key={workspaceKey} onOpenFile={chooseFile} />
          </main>
        </>
      ) : (
        <Landing onStart={start} onOpenFile={chooseFile} />
      )}

      <footer className="site">
        <div className="footer__cols">
          <p>
            {ui('Free and open source. The code is MIT licensed and the policy templates are CC BY 4.0.')}
            {config.repoUrl && (
              <>
                {' '}
                <a href={config.repoUrl} target="_blank" rel="noopener noreferrer">
                  {ui('View the source')}
                </a>
              </>
            )}
          </p>
          <p>
            <a href="#security">{ui('How we keep your information safe')}</a>
          </p>
          <p>
            <PrivacyInfo />
          </p>
          <p>{ui('These templates are not legal advice. Have your policies reviewed by a qualified adviser before relying on them.')}</p>
          {config.donateUrl && (
            <p>
              <Rich
                text={ui('If this saved you a few days of work, <a>a donation keeps it free</a>.')}
                tags={{
                  a: (s) => (
                    <a href={config.donateUrl} target="_blank" rel="noopener noreferrer">
                      {s}
                    </a>
                  ),
                }}
              />
            </p>
          )}
        </div>
      </footer>
    </>
  );
}
