import { useEffect, useRef, useState, type ReactNode } from 'react';

/** A small button in the header that opens a panel. Closes on Escape, on a click elsewhere, or when focus moves on. */
export function HeaderMenu({ name, face, label, children }: { name: string; face: ReactNode; label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };

  return (
    <div className={`hmenu hmenu--${name}`} ref={box}>
      <button ref={button} type="button" className="hmenu__btn" aria-expanded={open} aria-controls={`hmenu-${name}`} aria-label={label} title={label} onClick={() => setOpen(!open)}>
        {face}
      </button>
      <div className="hmenu__panel" id={`hmenu-${name}`} hidden={!open}>
        {children(close)}
      </div>
    </div>
  );
}
