import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { NAMED_LABEL, useGroupsStore } from '../groups-store';
import type { Named, NamedKind } from '../types';

/** The "+" beside a drop-down: add a new category, company, department or unit without leaving the form. */
export function QuickAddModal({ kind, parentId, onClose, onAdded }: { kind: NamedKind; /** For a sub category: its category. */ parentId?: string; onClose: () => void; onAdded: (created: Named) => void }) {
  const add = useGroupsStore((s) => s.add);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const label = NAMED_LABEL[kind];

  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    const result = kind === 'subcategory' && !parentId ? { ok: false as const, error: 'Choose the category first.' } : await add(kind, name, parentId);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    onAdded(result.value);
    onClose();
  };

  return (
    <Modal
      title={`Add ${label}`}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="dark" disabled={busy} onClick={() => void save()}>
            Add
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label={`${label} Name`} required>
          {(id) => (
            <TextInput
              id={id}
              autoFocus
              value={name}
              placeholder={`${label} Name`}
              aria-invalid={error ? true : undefined}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
            />
          )}
        </Field>
        {error && (
          <p role="alert" className="field__hint" style={{ color: 'var(--color-danger)', marginTop: 'var(--space-3)' }}>
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
