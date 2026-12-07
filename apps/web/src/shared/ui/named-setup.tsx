import { Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { cx } from '../lib/cx';
import type { Result } from '../lib/result';
import { Button } from './button';
import { Card } from './card';
import { Field, Select, TextInput, type Option } from './field';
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
  list: Array<{ id: string; name: string; /** Muted text after the name, like the category of a sub category. */ note?: string }>;
  /** A drop-down above the name box, for a list that belongs to another one (sub category → category). */
  parent?: { label: string; value: string; options: Option[]; onChange: (value: string) => void; onCreate?: () => void };
  /** Called when an entry of the list is chosen. */
  onSelect?: (id: string) => void;
  guide?: boolean;
  onAdd: (name: string) => Result<unknown> | Promise<Result<unknown>>;
  onRename: (id: string, name: string) => Result | Promise<Result>;
  onRemove: (id: string) => Result | Promise<Result>;
  /** Shown instead of the list while it loads, or when it could not load. */
  listState?: { loading?: boolean; error?: string };
}

/**
 * A setup screen with one name box: Add or Submit, Delete, New, and the list of names.
 * Choosing a name in the list puts it in the box; saving then renames it instead of adding.
 * Category, Company, Department, Unit and Road are all this screen.
 */
export function NamedSetup({ title, description, label, boxLabel, rightTitle, primary, hint, list, guide, parent, onSelect, onAdd, onRename, onRemove, listState }: NamedSetupProps) {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const box = boxLabel ?? `${label} Name`;

  const reset = () => {
    setName('');
    setSelected(null);
    setError('');
  };

  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (busy) return;
    setBusy(true);
    const result = await (selected ? onRename(selected, name) : onAdd(name));
    setBusy(false);
    if (!result.ok) return setError(result.error);
    toast(selected ? `${label} renamed.` : `${label} added.`);
    reset();
  };

  const remove = async () => {
    if (!selected) return toastError(`Choose a ${label.toLowerCase()} from the list first.`);
    const result = await onRemove(selected);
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
              void save();
            }}
          >
            {parent && (
              <Field label={parent.label} required>
                {(id) => <Select id={id} placeholder="Select" value={parent.value} options={parent.options} onCreate={parent.onCreate} onChange={(e) => parent.onChange(e.target.value)} />}
              </Field>
            )}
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
              <Button variant="dark" type="submit" disabled={busy} icon={<Save size={16} />}>
                {primary}
              </Button>
              <Button variant="soft" icon={<Trash2 size={16} />} onClick={() => void remove()}>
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
              {listState?.loading && (
                <tr>
                  <td className="table__empty" role="status">
                    Loading...
                  </td>
                </tr>
              )}
              {listState?.error && (
                <tr>
                  <td className="table__empty" role="alert">
                    {listState.error}
                  </td>
                </tr>
              )}
              {!listState?.loading && !listState?.error && list.length === 0 && (
                <tr>
                  <td className="table__empty">Nothing added yet</td>
                </tr>
              )}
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
                        onSelect?.(n.id);
                        setError('');
                      }}
                    >
                      {n.name}
                      {n.note && <span className="muted"> · {n.note}</span>}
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
