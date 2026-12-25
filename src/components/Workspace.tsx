import { useCallback, useEffect, useRef, useState } from 'react';
import type { Answers, Workspace as WS } from '../model/types';
import { deleteEverything, loadEarlierVersions, loadWorkspace, saveWorkspace } from '../lib/store';
import { progressFileName, serializeProgress } from '../lib/progressFile';
import { downloadBytes } from '../lib/download';
import { FIELD_LABELS } from '../model/questions';
import { FormSheet } from './FormSheet';
import { PolicyPanel, type Formats } from './PolicyPanel';
import { Recommendations } from './Recommendations';
import { ProgressPanel, SaveLine } from './ProgressPanel';
import { ReminderSignup } from './ReminderSignup';
import { remindersEnabled } from '../lib/config';
import { ui } from '../i18n/core';
import { useLang } from '../i18n/react';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function Workspace({ onOpenFile }: { onOpenFile: () => void }) {
  useLang();
  const [ws, setWs] = useState<WS>(loadWorkspace);
  const [earlier] = useState(loadEarlierVersions);
  const [save, setSave] = useState<SaveState>('idle');
  const [saveError, setSaveError] = useState('');
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const latestWs = useRef(ws);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [genError, setGenError] = useState('');
  const [errors, setErrors] = useState<Partial<Record<keyof Answers, string>>>({});
  const timer = useRef<number | undefined>(undefined);
  const dirty = useRef(false);
  // An older file can have framework questions marked, which are not in this form.
  const toCheck = (ws.toCheck ?? []).filter((k) => k in FIELD_LABELS);

  const lastIssued = ws.lastIssued ?? earlier.filter((v) => v.pack === 'general').map((v) => v.createdAt).sort().at(-1);

  const persist = useCallback((w: WS) => {
    try {
      saveWorkspace(w);
      dirty.current = false;
      setSave('saved');
      setSavedAt(new Date());
      setSaveError('');
    } catch (e) {
      setSave('error');
      setSaveError((e as Error).message);
    }
  }, []);

  // Autosave shortly after the last edit.
  useEffect(() => {
    latestWs.current = ws;
    if (!dirty.current) return;
    window.clearTimeout(timer.current);
    setSave('saving');
    timer.current = window.setTimeout(() => persist(ws), 700);
    return () => window.clearTimeout(timer.current);
  }, [ws, persist]);

  // Warn before closing the tab while a change is still being saved.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (dirty.current) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onLeave);
    return () => window.removeEventListener('beforeunload', onLeave);
  }, []);

  const saveNow = useCallback(() => {
    window.clearTimeout(timer.current);
    persist(latestWs.current);
  }, [persist]);

  const update = useCallback((fn: (w: WS) => WS) => {
    dirty.current = true;
    setWs((w) => ({ ...fn(w), updatedAt: new Date().toISOString() }));
  }, []);

  const onAnswer = useCallback(
    <K extends keyof Answers>(key: K, value: Answers[K]) => {
      setErrors((e) => ({ ...e, [key]: undefined }));
      update((w) => ({ ...w, answers: { ...w.answers, [key]: value } }));
    },
    [update],
  );
  const onConfirm = useCallback((key: string) => update((w) => ({ ...w, confirmed: [...new Set([...(w.confirmed ?? []), key])] })), [update]);
  const onToggleCheck = useCallback(
    (key: string) =>
      update((w) => {
        const cur = w.toCheck ?? [];
        return { ...w, toCheck: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] };
      }),
    [update],
  );

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!ws.answers.companyName.trim()) e.companyName = ui('Enter your business name. It appears on every document.');
    if (!ws.answers.policyOwner.trim()) e.policyOwner = ui('Enter the name of the person who keeps these policies up to date.');
    if (ws.answers.securityEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ws.answers.securityEmail)) e.securityEmail = ui('Enter a full email address, like security@yourbusiness.com.');
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return !first;
  };

  const onDownload = async (formats: Formats) => {
    if (!validate()) {
      setGenError(ui('Some answers need attention before we can create your documents.'));
      return;
    }
    setBusy(true);
    setGenError('');
    setProgress(ui('Loading document tools…'));
    try {
      const [{ buildBundle }, { renderPdf }] = await Promise.all([import('../generate/bundle'), import('../lib/pdfBrowser')]);
      const issued = new Date().toISOString();
      const res = await buildBundle({
        answers: ws.answers,
        issued,
        formats,
        branding: ws.branding,
        versions: earlier,
        progress: { fileName: progressFileName(ws), json: serializeProgress({ ...ws, lastIssued: issued }, earlier) },
        renderPdf,
        onProgress: (d, t) => setProgress(ui`Building ${d} of ${t}…`),
      });
      update((w) => ({ ...w, lastIssued: issued }));
      downloadBytes(res.blob, res.fileName, 'application/zip');
    } catch (e) {
      setGenError((e as Error).message);
    } finally {
      setBusy(false);
      setProgress('');
    }
  };

  const exportData = () => downloadBytes(serializeProgress(ws, earlier), progressFileName(ws), 'application/json');

  const deleteAll = () => {
    if (!window.confirm(ui('Delete your answers from this browser? This cannot be undone. Documents you have already downloaded are not affected.'))) return;
    window.clearTimeout(timer.current);
    dirty.current = false;
    deleteEverything();
    window.location.reload();
  };

  return (
    <>
      <div className="workspace">
        <div className="workspace__form">
          <div className="formhead">
            <h1>{ws.answers.companyName.trim() || ui('Your IT policies')}</h1>
            <SaveLine state={save} error={saveError} savedAt={savedAt} />
          </div>
          <FormSheet answers={ws.answers} errors={errors} toCheck={toCheck} confirmed={ws.confirmed ?? []} onConfirm={onConfirm} onToggleCheck={onToggleCheck} onAnswer={onAnswer} />
        </div>
        <aside className="workspace__side">
          <ProgressPanel state={save} error={saveError} savedAt={savedAt} toCheck={toCheck} onSaveNow={saveNow} onUncheck={onToggleCheck} onExport={exportData} />
          <PolicyPanel
            ws={ws}
            lastIssued={lastIssued}
            earlierCount={earlier.length}
            busy={busy}
            progress={progress}
            error={genError}
            toCheckCount={toCheck.length}
            onDownload={onDownload}
            onPlainLook={() => update((w) => ({ ...w, branding: { wordTemplate: w.branding?.wordTemplate } }))}
          />
          {remindersEnabled && <ReminderSignup lastIssued={lastIssued} />}
          <Recommendations answers={ws.answers} />
        </aside>
      </div>
      <div className="datatools">
        <button type="button" className="link" onClick={exportData}>
          {ui('Save progress file')}
        </button>
        <button type="button" className="link" onClick={onOpenFile}>
          {ui('Open saved progress')}
        </button>
        <button type="button" className="link link--danger" onClick={deleteAll}>
          {ui('Delete my data')}
        </button>
      </div>
    </>
  );
}
