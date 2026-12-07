import { Plus, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Field, TextInput } from '@/shared/ui/field';
import { PageHeader } from '@/shared/ui/page-header';
import { toast, toastError } from '@/shared/ui/toast';
import { cx } from '@/shared/lib/cx';
import { NAMED_LABEL, NAMED_LISTS, useItemsStore } from '../items-store';
import type { NamedKind } from '../types';

interface Words {
  title: string;
  description: string;
  rightTitle: string;
  primary: string;
  /** The Bangla and English hint under the box. */
  hint: string;
}

const WORDS: Record<NamedKind, Words> = {
  category: {
    title: 'Category Setup',
    description: 'Manage categories here',
    rightTitle: 'Recently added categories',
    primary: 'Add',
    hint: '* Rename করার আগে ডান পাশের লিস্ট থেকে Category সিলেক্ট করুন। Rename করলে ঐ Category-এর সব পণ্যে (Item) Category নাম পরিবর্তন হবে।',
  },
  company: {
    title: 'Company Setup',
    description: 'Manage all company here',
    rightTitle: 'Recently added company list',
    primary: 'Submit',
    hint: '* Rename করার আগে ডান পাশের লিস্ট থেকে Company সিলেক্ট করুন। Rename করলে এই Company যুক্ত সব পণ্যে (Item) Company নাম পরিবর্তন হবে।',
  },
  department: {
    title: 'Department Setup',
    description: 'Manage all department here.',
    rightTitle: 'Recently added department list',
    primary: 'Submit',
    hint: '* Rename করার আগে ডান পাশের লিস্ট থেকে Department সিলেক্ট করুন। Rename করলে এই Department যুক্ত সব পণ্যে (Item) Department নাম পরিবর্তন হবে।',
  },
  unit: {
    title: 'Unit Setup',
    description: 'Manage all unit here',
    rightTitle: 'Recently added Unit list',
    primary: 'Submit',
    hint: '* Rename করার আগে ডান পাশের লিস্ট থেকে Unit সিলেক্ট করুন। Rename করলে এই Unit যুক্ত সব পণ্যে (Item) Unit নাম পরিবর্তন হবে।',
  },
};

/**
 * Category, Company, Department and Unit are one screen with four sets of words:
 * a name box, Add or Submit, Delete, New, and the list of names. Choosing a name in
 * the list puts it in the box; saving then renames it instead of adding.
 */
export function NamedSetupPage({ kind }: { kind: NamedKind }) {
  const words = WORDS[kind];
  const label = NAMED_LABEL[kind];
  const list = useItemsStore((s) => s[NAMED_LISTS[kind]]);
  const { addNamed, renameNamed, removeNamed } = useItemsStore();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');

  const reset = () => {
    setName('');
    setSelected(null);
    setError('');
  };

  const save = () => {
    const result = selected ? renameNamed(kind, selected, name) : addNamed(kind, name);
    if (!result.ok) return setError(result.error);
    toast(selected ? `${label} renamed.` : `${label} added.`);
    reset();
  };

  const remove = () => {
    if (!selected) return toastError(`Choose a ${label.toLowerCase()} from the list first.`);
    const result = removeNamed(kind, selected);
    if (!result.ok) return toastError(result.error);
    toast(`${label} deleted.`);
    reset();
  };

  return (
    <>
      <PageHeader title={words.title} description={words.description} guide={kind === 'category'} />
      <div className="setup">
        <Card>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <Field label={`${label} Name`} required hint={words.hint}>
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
              <p role="alert" style={{ color: 'var(--color-danger)', fontWeight: 600 }}>
                {error}
              </p>
            )}
            <div className="row">
              <Button variant="dark" type="submit" icon={<Save size={16} />}>
                {words.primary}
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

        <Card accent title={words.rightTitle} bodyClassName="setup__list-body">
          <table className="table">
            <thead>
              <tr>
                <th>{label} Name</th>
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
