import { ChevronDown, ListFilter } from 'lucide-react';
import { useState, type ReactNode } from 'react';

/** A card whose body opens and closes, like "Invoice Information" and "Transfer Information". */
export function CollapseSection({ title, children, defaultOpen = true }: { title: string; children: ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="card">
      <button type="button" className="collapse__head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="lead">
          <ListFilter size={16} aria-hidden="true" />
          {title}
        </span>
        <ChevronDown size={18} aria-hidden="true" style={{ transform: open ? 'rotate(180deg)' : undefined }} />
      </button>
      {open && <div className="card__body" style={{ borderTop: '1px solid var(--color-border-soft)' }}>{children}</div>}
    </section>
  );
}
