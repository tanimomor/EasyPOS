import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  title: string;
  onClose: () => void;
  footer: ReactNode;
  children: ReactNode;
  /** For a document, which needs more room than a question. */
  wide?: boolean;
}

export function Modal({ title, onClose, footer, children, wide }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={wide ? 'card modal modal--wide' : 'card modal'} role="dialog" aria-modal="true" aria-label={title}>
        <header className="card__head">
          <h2 style={{ fontSize: 'var(--text-strong)', fontWeight: 700 }}>{title}</h2>
        </header>
        <div className="card__body">{children}</div>
        <div className="modal__foot">{footer}</div>
      </section>
    </div>
  );
}
