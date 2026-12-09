import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { messageOf } from '@/shared/api/http';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { clientsApi } from '../clients-api';
import type { Client } from '../types';
import { QuickAddClientModal } from './quick-add-client-modal';

interface ClientPickerProps {
  kind: 'customer' | 'supplier';
  value: Client | null;
  onChange: (client: Client | null) => void;
  label?: string;
  /** Shown while nobody is chosen, like "Cash" for a customer who just walks in. */
  emptyText?: string;
  required?: boolean;
}

/** "Search Customer" / "Search Supplier" with "+ Add New": find a client by name, mobile or id, or add one on the spot. */
export function ClientPicker({ kind, value, onChange, label, emptyText, required }: ClientPickerProps) {
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const [results, setResults] = useState<Client[]>([]);
  const [problem, setProblem] = useState('');
  const asked = useRef(0);
  const selected = value;
  const word = kind === 'customer' ? 'Customer' : 'Supplier';

  // Typing waits a moment, then asks for the few best matches. An older answer never replaces a newer one.
  useEffect(() => {
    const q = query.trim();
    const id = ++asked.current;
    setProblem('');
    if (!q) {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      clientsApi
        .list({ page: 1, limit: 8, search: q, kind, active: true })
        .then((p) => id === asked.current && setResults(p.items))
        .catch((err) => id === asked.current && setProblem(messageOf(err)));
    }, 250);
    return () => clearTimeout(timer);
  }, [query, kind]);

  const pick = (c: Client) => {
    setQuery('');
    onChange(c);
  };

  return (
    <>
      <Field label={label ?? `Search ${word}`} required={required}>
        {(id) => (
          <div className="picker">
            <div className="input-group">
              <input
                id={id}
                className="input"
                value={selected ? selected.name : query}
                placeholder={emptyText ?? `Search ${word.toLowerCase()} by name, mobile or ID`}
                onChange={(e) => {
                  if (selected) onChange(null);
                  setQuery(e.target.value);
                }}
              />
              <Button variant="brand-outline" icon={<Plus size={16} />} onClick={() => setAdding(true)}>
                Add New
              </Button>
            </div>
            {!selected && query.trim() && (results.length > 0 || problem) && (
              <ul className="picker__list" role="listbox" aria-label={`Matching ${word.toLowerCase()}s`}>
                {problem && (
                  <li className="picker__note" role="alert">
                    {problem}
                  </li>
                )}
                {results.map((c) => (
                  <li key={c.id} role="option" aria-selected={false}>
                    <button type="button" onClick={() => pick(c)}>
                      <b>{c.name}</b>
                      <span className="muted">
                        {c.mobile || 'no mobile'} · {c.code}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Field>
      {adding && (
        <QuickAddClientModal
          kind={kind}
          onClose={() => setAdding(false)}
          onAdded={(c) => {
            setAdding(false);
            pick(c);
          }}
        />
      )}
    </>
  );
}
