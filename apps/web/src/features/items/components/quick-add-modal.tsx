import { fail } from '@/shared/lib/result';
import { AddNameModal } from '@/shared/ui/add-name-modal';
import { NAMED_LABEL, useGroupsStore } from '../groups-store';
import type { Named, NamedKind } from '../types';

/** Add a new category, company, department or unit without leaving the form. */
export function QuickAddModal({ kind, parentId, onClose, onAdded }: { kind: NamedKind; /** For a sub category: its category. */ parentId?: string; onClose: () => void; onAdded: (created: Named) => void }) {
  const add = useGroupsStore((s) => s.add);
  return (
    <AddNameModal
      label={NAMED_LABEL[kind]}
      onSave={async (name) => (kind === 'subcategory' && !parentId ? fail('Choose the category first.') : add(kind, name, parentId))}
      onAdded={onAdded}
      onClose={onClose}
    />
  );
}
