import { ListFilter, RefreshCw, Search, CalendarSearch } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from './button';
import { Field, TextInput } from './field';

export interface Applied {
  text: string;
  /** "YYYY-MM-DD", or empty for no limit. */
  from: string;
  to: string;
}
export const NO_FILTER: Applied = { text: '', from: '', to: '' };

/** Does a record's date (YYYY-MM-DD) fall inside the dates that were set? */
export const inRange = (date: string, a: Applied) => (!a.from || date >= a.from) && (!a.to || date <= a.to);

interface ListFiltersProps {
  placeholder: string;
  /** "Search (Multiple)" */
  label?: string;
  dates?: boolean;
  /** Draw "OR" between the box and the dates, as the order lists do. */
  or?: boolean;
  submitLabel?: string;
  showAll?: boolean;
  reset?: boolean;
  onApply: (a: Applied) => void;
  /** What the boxes start with. */
  initial?: Applied;
  /** Called after the boxes are emptied by Show All or Reset. */
  onClear?: () => void;
  /** A row under the main one: drop-downs, badges. */
  children?: ReactNode;
}

/** The search card on top of every list: one box that looks in several columns, optional dates, and the buttons. */
export function ListFilters({ placeholder, label = 'Search (Multiple)', dates, or, submitLabel = 'Search', showAll, reset, onApply, onClear, children, initial = NO_FILTER }: ListFiltersProps) {
  const [a, setA] = useState<Applied>(initial);
  const clear = () => {
    setA(NO_FILTER);
    onApply(NO_FILTER);
    onClear?.();
  };
  return (
    <section className="card">
      <form
        className="card__body stack"
        onSubmit={(e) => {
          e.preventDefault();
          onApply(a);
        }}
      >
        <div className="lf__row">
          <Field label={label} className="lf__text">
            {(id) => <TextInput id={id} value={a.text} placeholder={placeholder} onChange={(e) => setA({ ...a, text: e.target.value })} />}
          </Field>
          {or && <span className="lf__or">OR</span>}
          {dates && (
            <>
              <Field label="From Date">{(id) => <TextInput id={id} type="date" value={a.from} onChange={(e) => setA({ ...a, from: e.target.value })} />}</Field>
              <Field label="To Date">{(id) => <TextInput id={id} type="date" value={a.to} onChange={(e) => setA({ ...a, to: e.target.value })} />}</Field>
            </>
          )}
          <div className="lf__buttons">
            <Button variant="primary" type="submit" icon={submitLabel === 'Search' ? <Search size={16} /> : <CalendarSearch size={16} />}>
              {submitLabel}
            </Button>
            {showAll && (
              <Button variant="brand-outline" icon={<ListFilter size={16} />} onClick={clear}>
                Show All
              </Button>
            )}
            {reset && (
              <Button variant="outline" icon={<RefreshCw size={16} />} onClick={clear}>
                Reset
              </Button>
            )}
          </div>
        </div>
        {children}
      </form>
    </section>
  );
}
