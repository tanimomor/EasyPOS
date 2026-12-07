import { useEffect } from 'react';
import { create } from 'zustand';
import { messageOf } from '@/shared/api/http';
import { onSessionEnd } from '@/shared/api/session';
import { fail, ok, type Result } from '@/shared/lib/result';
import { itemGroupsApi } from './items-api';
import type { Named, NamedKind } from './types';

export const NAMED_LISTS = { category: 'categories', subcategory: 'subcategories', department: 'departments', company: 'companies', unit: 'units', supplier: 'suppliers' } as const;
export const NAMED_LABEL: Record<NamedKind, string> = { category: 'Category', subcategory: 'Sub Category', department: 'Department', company: 'Company', unit: 'Unit', supplier: 'Purchase From' };

interface Lists {
  categories: Named[];
  subcategories: Named[];
  suppliers: Named[];
  departments: Named[];
  companies: Named[];
  units: Named[];
}

interface GroupsState extends Lists {
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string;
  load: () => Promise<void>;
  add: (kind: NamedKind, name: string, parentId?: string) => Promise<Result<Named>>;
  rename: (kind: NamedKind, id: string, name: string) => Promise<Result>;
  remove: (kind: NamedKind, id: string) => Promise<Result>;
}

const empty = (): Lists => ({ categories: [], subcategories: [], suppliers: [], departments: [], companies: [], units: [] });
const idle = () => ({ ...empty(), status: 'idle' as const, error: '' });

/** The four lists an item belongs to, loaded once after sign-in and kept up to date by the screens that change them. */
export const useGroupsStore = create<GroupsState>((set, get) => ({
  ...idle(),

  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading', error: '' });
    try {
      const all = await itemGroupsApi.list();
      const pick = (kind: NamedKind) => all.filter((g) => g.kind === kind).map((g) => ({ id: g.id, name: g.name, parentId: g.parentId }));
      set({ categories: pick('category'), subcategories: pick('subcategory'), suppliers: pick('supplier'), departments: pick('department'), companies: pick('company'), units: pick('unit'), status: 'ready' });
    } catch (err) {
      set({ status: 'error', error: messageOf(err) });
    }
  },

  add: async (kind, name, parentId) => {
    try {
      const g = await itemGroupsApi.create(kind, name, parentId);
      const created = { id: g.id, name: g.name, parentId: g.parentId };
      const key = NAMED_LISTS[kind];
      set((s) => ({ [key]: [created, ...s[key]] }) as Partial<Lists>);
      return ok(created);
    } catch (err) {
      return fail(messageOf(err));
    }
  },

  rename: async (kind, id, name) => {
    try {
      const g = await itemGroupsApi.rename(id, name);
      const key = NAMED_LISTS[kind];
      set((s) => ({ [key]: s[key].map((n) => (n.id === id ? { ...n, name: g.name } : n)) }) as Partial<Lists>);
      return ok(undefined);
    } catch (err) {
      return fail(messageOf(err));
    }
  },

  remove: async (kind, id) => {
    try {
      await itemGroupsApi.remove(id);
      const key = NAMED_LISTS[kind];
      set((s) => ({ [key]: s[key].filter((n) => n.id !== id) }) as Partial<Lists>);
      return ok(undefined);
    } catch (err) {
      return fail(messageOf(err));
    }
  },
}));

export const resetGroupsStore = () => useGroupsStore.setState(idle());
onSessionEnd(resetGroupsStore);

/** The lists, loading them the first time a screen asks. */
export function useGroups() {
  const state = useGroupsStore();
  const { status, load } = state;
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  return state;
}

export const nameOf = (list: Named[], id: string) => list.find((n) => n.id === id)?.name ?? '';
