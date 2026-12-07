import { useState } from 'react';
import { NamedSetup } from '@/shared/ui/named-setup';
import { QuickAddModal } from '../components/quick-add-modal';
import { NAMED_LABEL, NAMED_LISTS, useGroups } from '../groups-store';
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
  subcategory: {
    title: 'Sub Category Setup',
    description: 'Manage sub categories of a category here',
    rightTitle: 'Recently added sub categories',
    primary: 'Submit',
    hint: '* আগে Category বেছে নিন। Rename করার আগে ডান পাশের লিস্ট থেকে Sub Category সিলেক্ট করুন। Rename করলে এই Sub Category যুক্ত সব পণ্যে (Item) নাম পরিবর্তন হবে।',
  },
  supplier: {
    title: 'Purchase From Setup',
    description: 'Manage the places you buy from, like ABC House',
    rightTitle: 'Recently added purchase from list',
    primary: 'Submit',
    hint: '* কোথা থেকে পণ্য কেনা হয় (যেমন ABC House) তার নাম। Rename করার আগে ডান পাশের লিস্ট থেকে সিলেক্ট করুন। Rename করলে এই নাম যুক্ত সব পণ্যে (Item) নাম পরিবর্তন হবে।',
  },
  unit: {
    title: 'Unit Setup',
    description: 'Manage all unit here',
    rightTitle: 'Recently added Unit list',
    primary: 'Submit',
    hint: '* Rename করার আগে ডান পাশের লিস্ট থেকে Unit সিলেক্ট করুন। Rename করলে এই Unit যুক্ত সব পণ্যে (Item) Unit নাম পরিবর্তন হবে।',
  },
};

/** Category, Sub Category, Company, Department, Unit and Purchase From: one screen with six sets of words. */
export function NamedSetupPage({ kind }: { kind: NamedKind }) {
  const words = WORDS[kind];
  const groups = useGroups();
  const [parentId, setParentId] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);
  const list = groups[NAMED_LISTS[kind]];
  const { add, rename, remove } = groups;
  const categoryName = (id?: string | null) => groups.categories.find((c) => c.id === id)?.name ?? '';
  return (
    <>
    <NamedSetup
      title={words.title}
      description={words.description}
      label={NAMED_LABEL[kind]}
      rightTitle={words.rightTitle}
      primary={words.primary}
      hint={words.hint}
      list={kind === 'subcategory' ? list.map((n) => ({ ...n, note: categoryName(n.parentId) })) : list}
      guide={kind === 'category'}
      parent={kind === 'subcategory' ? { label: 'Category', value: parentId, options: groups.categories.map((c) => ({ value: c.id, label: c.name })), onChange: setParentId, onCreate: () => setAddingCategory(true) } : undefined}
      onSelect={kind === 'subcategory' ? (id) => setParentId(list.find((n) => n.id === id)?.parentId ?? '') : undefined}
      listState={{ loading: groups.status === 'loading' || groups.status === 'idle', error: groups.status === 'error' ? groups.error : '' }}
      onAdd={(name) => (kind === 'subcategory' && !parentId ? { ok: false as const, error: 'Choose the category first.' } : add(kind, name, kind === 'subcategory' ? parentId : undefined))}
      onRename={(id, name) => rename(kind, id, name)}
      onRemove={(id) => remove(kind, id)}
    />
    {addingCategory && <QuickAddModal kind="category" onClose={() => setAddingCategory(false)} onAdded={(c) => setParentId(c.id)} />}
    </>
  );
}
