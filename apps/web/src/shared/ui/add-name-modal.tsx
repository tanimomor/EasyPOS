import { useState } from 'react';
import type { Result } from '../lib/result';
import { Button } from './button';
import { Field, TextInput } from './field';
import { Modal } from './modal';
import { toast } from './toast';

interface Props<T> {
  /** "Category", "Road": the box is "<label> Name". */
  label: string;
  onSave: (name: string) => Promise<Result<T>>;
  onAdded: (created: T) => void;
  onClose: () => void;
}

/** "+ Create new" from a drop-down: add a name without leaving the form, so what is typed there stays. */
export function AddNameModal<T>({ label, onSave, onAdded, onClose }: Props<T>) {
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    if (!name.trim()) return setError(`${label} Name is required.`);
    setBusy(true);
    const result = await onSave(name.trim());
    setBusy(false);
    if (!result.ok) return setError(result.error);
    toast(`${label} added.`);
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
