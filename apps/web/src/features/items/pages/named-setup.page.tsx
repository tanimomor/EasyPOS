import { NamedSetup } from '@/shared/ui/named-setup';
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
  unit: {
    title: 'Unit Setup',
    description: 'Manage all unit here',
    rightTitle: 'Recently added Unit list',
    primary: 'Submit',
    hint: '* Rename করার আগে ডান পাশের লিস্ট থেকে Unit সিলেক্ট করুন। Rename করলে এই Unit যুক্ত সব পণ্যে (Item) Unit নাম পরিবর্তন হবে।',
  },
};

/** Category, Company, Department and Unit: one screen with four sets of words. */
export function NamedSetupPage({ kind }: { kind: NamedKind }) {
  const words = WORDS[kind];
  const groups = useGroups();
  const list = groups[NAMED_LISTS[kind]];
  const { add, rename, remove } = groups;
  return (
    <NamedSetup
      title={words.title}
      description={words.description}
      label={NAMED_LABEL[kind]}
      rightTitle={words.rightTitle}
      primary={words.primary}
      hint={words.hint}
      list={list}
      guide={kind === 'category'}
      listState={{ loading: groups.status === 'loading' || groups.status === 'idle', error: groups.status === 'error' ? groups.error : '' }}
      onAdd={(name) => add(kind, name)}
      onRename={(id, name) => rename(kind, id, name)}
      onRemove={(id) => remove(kind, id)}
    />
  );
}
