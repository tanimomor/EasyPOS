import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { clientsOf, useClientsStore } from '../clients-store';
import type { Client } from '../types';
import { QuickAddClientModal } from './quick-add-client-modal';

interface ClientPickerProps {
  kind: 'customer' | 'supplier';
  value: string;
  onChange: (client: Client | null) => void;
  label?: string;
  /** Shown while nobody is chosen, like "Cash" for a customer who just walks in. */
  emptyText?: string;
}

/** "Search Customer" / "Search Supplier" with "+ Add New": find a client by name, mobile or id, or add one on the spot. */
export function ClientPicker({ kind, value, onChange, label, emptyText }: ClientPickerProps) {
  const clients = useClientsStore((s) => s.clients);
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const selected = clients.find((c) => c.id === value);
  const word = kind === 'customer' ? 'Customer' : 'Supplier';

  const q = query.trim().toLowerCase();
  const results = q ? clientsOf(clients, kind).filter((c) => [c.name, c.mobile, c.id].some((t) => t.toLowerCase().includes(q))).slice(0, 8) : [];

  const pick = (c: Client) => {
    setQuery('');
    onChange(c);
  };

  return (
    <>
      <Field label={label ?? `Search ${word}`}>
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
            {!selected && results.length > 0 && (
              <ul className="picker__list" role="listbox" aria-label={`Matching ${word.toLowerCase()}s`}>
                {results.map((c) => (
                  <li key={c.id} role="option" aria-selected={false}>
                    <button type="button" onClick={() => pick(c)}>
                      <b>{c.name}</b>
                      <span className="muted">
                        {c.mobile || 'no mobile'} · {c.id}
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
