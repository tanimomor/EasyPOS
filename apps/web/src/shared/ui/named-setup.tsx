import { Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { cx } from '../lib/cx';
import type { Result } from '../lib/result';
import { Button } from './button';
import { Card } from './card';
import { Field, TextInput } from './field';
import { PageHeader } from './page-header';
import { toast, toastError } from './toast';

export interface NamedSetupProps {
  title: string;
  description: string;
  /** "Category": the box is "Category Name", unless `boxLabel` says otherwise. */
  label: string;
  boxLabel?: string;
  rightTitle: string;
  primary: string;
  hint: string;
  list: Array<{ id: string; name: string }>;
  guide?: boolean;
  onAdd: (name: string) => Result<unknown>;
  onRename: (id: string, name: string) => Result;
  onRemove: (id: string) => Result;
}

/**
 * A setup screen with one name box: Add or Submit, Delete, New, and the list of names.
 * Choosing a name in the list puts it in the box; saving then renames it instead of adding.
 * Category, Company, Department, Unit and Road are all this screen.
 */
export function NamedSetup({ title, description, label, boxLabel, rightTitle, primary, hint, list, guide, onAdd, onRename, onRemove }: NamedSetupProps) {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const box = boxLabel ?? `${label} Name`;

  const reset = () => {
    setName('');
    setSelected(null);
    setError('');
  };

  const save = () => {
    const result = selected ? onRename(selected, name) : onAdd(name);
    if (!result.ok) return setError(result.error);
    toast(selected ? `${label} renamed.` : `${label} added.`);
    reset();
  };

  const remove = () => {
    if (!selected) return toastError(`Choose a ${label.toLowerCase()} from the list first.`);
    const result = onRemove(selected);
    if (!result.ok) return toastError(result.error);
    toast(`${label} deleted.`);
    reset();
  };

  return (
    <>
      <PageHeader title={title} description={description} guide={guide} />
      <div className="setup">
        <Card>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <Field label={box} required hint={hint}>
              {(id) => (
                <TextInput
                  id={id}
                  autoFocus
                  value={name}
                  placeholder={box}
                  aria-invalid={error ? true : undefined}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError('');
                  }}
                />
              )}
            </Field>
            {error && (
              <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
                {error}
              </p>
            )}
            <div className="row">
              <Button variant="dark" type="submit" icon={<Save size={16} />}>
                {primary}
              </Button>
              <Button variant="soft" icon={<Trash2 size={16} />} onClick={remove}>
                Delete
              </Button>
              <Button variant="success" icon={<Plus size={16} />} onClick={reset}>
                New
              </Button>
            </div>
          </form>
        </Card>

        <Card accent title={rightTitle} bodyClassName="setup__list-body">
          <table className="table">
            <thead>
              <tr>
                <th>{box}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((n) => (
                <tr key={n.id}>
                  <td>
                    <button
                      type="button"
                      className={cx('setup__row', selected === n.id && 'setup__row--selected')}
                      aria-pressed={selected === n.id}
                      onClick={() => {
                        setSelected(n.id);
                        setName(n.name);
                        setError('');
                      }}
                    >
                      {n.name}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </>
  );
}
