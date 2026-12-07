import type { ListKind, ListOptionDto } from '@easypos/shared';
import { useCallback, useEffect } from 'react';
import { create } from 'zustand';
import { http, messageOf } from '../api/http';
import { onSessionEnd } from '../api/session';
import { fail, ok, type Result } from './result';

/** The names every shop starts with. */
const BUILT_IN: Partial<Record<ListKind, string[]>> = {
  'customer-category': ['Retail', 'Wholesale', 'Corporate'],
  district: ['Dhaka', 'Chattogram', 'Barguna', 'Feni', 'Gazipur', 'Khulna'],
  color: ['Red', 'Blue', 'Black', 'White', 'Green'],
  size: ['S', 'M', 'L', 'XL'],
};
const BUILT_IN_THANAS: Record<string, string[]> = {
  Dhaka: ['Mirpur', 'Gulshan', 'Dhanmondi', 'Uttara', 'Tajpur'],
  Chattogram: ['Kotwali', 'Pahartali'],
  Barguna: ['Barguna Sadar', 'Amtali', 'Patharghata'],
  Feni: ['Chhagalnaiya', 'Feni Sadar'],
  Gazipur: ['Tongi'],
  Khulna: ['Sonadanga'],
};

/** The built-in names, then the shop's own. A thana list belongs to a district; without one, every thana. */
export function namesOf(added: ListOptionDto[], kind: ListKind, parent?: string): string[] {
  const builtIn = kind !== 'thana' ? (BUILT_IN[kind] ?? []) : parent === undefined ? Object.values(BUILT_IN_THANAS).flat() : (BUILT_IN_THANAS[parent] ?? []);
  const own = added.filter((o) => o.kind === kind && (parent === undefined || o.parent === parent)).map((o) => o.name);
  return [...new Set([...builtIn, ...own])];
}

interface State {
  added: ListOptionDto[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  add: (kind: ListKind, name: string, parent?: string) => Promise<Result<string>>;
}

const idle = () => ({ added: [] as ListOptionDto[], status: 'idle' as const });

export const useListOptionsStore = create<State>((set, get) => ({
  ...idle(),

  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      set({ added: await http.get<ListOptionDto[]>('/settings/list-options'), status: 'ready' });
    } catch {
      // The built-in names still work.
      set({ status: 'error' });
    }
  },

  add: async (kind, name, parent) => {
    // A name that is already there is simply chosen.
    const there = namesOf(get().added, kind, parent).find((n) => n.toLowerCase() === name.toLowerCase());
    if (there) return ok(there);
    try {
      const option = await http.post<ListOptionDto>('/settings/list-options', { kind, name, parent: parent ?? '' });
      set((s) => ({ added: [...s.added, option] }));
      return ok(option.name);
    } catch (err) {
      return fail(messageOf(err));
    }
  },
}));

export const resetListOptionsStore = () => useListOptionsStore.setState(idle());
onSessionEnd(resetListOptionsStore);

/** The lists, loading the shop's own names the first time a screen asks. */
export function useListOptions() {
  const { added, status, load, add } = useListOptionsStore();
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  const names = useCallback((kind: ListKind, parent?: string) => namesOf(added, kind, parent), [added]);
  return { names, add, added };
}
