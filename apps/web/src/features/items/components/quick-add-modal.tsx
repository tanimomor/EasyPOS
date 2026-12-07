import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Field, TextInput } from '@/shared/ui/field';
import { Modal } from '@/shared/ui/modal';
import { NAMED_LABEL, useItemsStore } from '../items-store';
import type { Named, NamedKind } from '../types';

/** The "+" beside a drop-down: add a new category, company, department or unit without leaving the form. */
export function QuickAddModal({ kind, onClose, onAdded }: { kind: NamedKind; onClose: () => void; onAdded: (created: Named) => void }) {
  const addNamed = useItemsStore((s) => s.addNamed);
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const label = NAMED_LABEL[kind];

  const save = () => {
    const result = addNamed(kind, name);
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
          <Button variant="dark" onClick={save}>
            Add
          </Button>
        </>
      }
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          save();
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
