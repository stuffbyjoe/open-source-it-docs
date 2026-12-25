import { useEffect, useRef } from 'react';
import { FAQ, STEPS } from '../content/siteCopy';
import { tr, ui } from '../i18n/core';

export function HowItWorks({ startOpen = false }: { startOpen?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const open = () => ref.current?.showModal();
    if (startOpen || window.location.hash === '#how-it-works') open();
    const onHash = () => window.location.hash === '#how-it-works' && open();
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [startOpen]);

  const close = () => {
    ref.current?.close();
    if (window.location.hash === '#how-it-works') history.replaceState(null, '', window.location.pathname);
  };

  return (
    <>
      <button type="button" className="link howlink" onClick={() => ref.current?.showModal()}>
        {ui('How it works')}
      </button>
      <dialog ref={ref} className="guide how" aria-labelledby="how-title" onClose={close}>
        <div className="guide__head">
          <h2 id="how-title">{ui('How Open Source IT Docs works')}</h2>
          <button type="button" className="btn guide__close" onClick={close}>
            {ui('Close')}
          </button>
        </div>
        <p className="how__lede">
          {ui('This site writes a complete set of IT policies for your business in about an hour. You answer questions in plain English; it produces Word and PDF documents you can hand to a customer, auditor or insurer.')}
        </p>
        <ol className="how__steps">
          {STEPS.map(([title, d]) => (
            <li key={title}>
              <h3>{tr(title)}</h3>
              <p>{tr(d)}</p>
            </li>
          ))}
        </ol>
        <h3 className="how__faqhead">{ui('Common questions')}</h3>
        <dl className="how__faq">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt>{tr(q)}</dt>
              <dd>{tr(a)}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className="btn btn--primary" onClick={close}>
          {ui('Got it')}
        </button>
      </dialog>
    </>
  );
}
