import { useEffect } from 'react';
import { create } from 'zustand';
import { messageOf } from '../api/http';
import { onSessionEnd } from '../api/session';
import { toastError } from '../ui/toast';
import type { Collection, HasId } from './local-collection';

interface Page<T> {
  items: T[];
  pages: number;
}

const PAGE_SIZE = 100;
/** The most rows kept in the browser at once, so a very long history never runs on and on. */
const ROW_LIMIT = 5000;

export interface ApiCollectionOptions<T extends HasId> {
  list: (page: number, limit: number) => Promise<Page<T>>;
  /** Left out when the resource is only ever created through its own batch route (a `reload` follows instead). */
  create?: (row: Omit<T, 'id'>) => Promise<T>;
  /** Left out when the resource has no change route. */
  update?: (id: string, patch: Partial<T>) => Promise<T>;
  /** Left out when the resource has no delete route. */
  remove?: (id: string) => Promise<void>;
}

interface State<T> {
  rows: T[];
  status: 'idle' | 'loading' | 'ready' | 'error';
}

/**
 * A `Collection` backed by the API instead of `localStorage`, with the same shape (`useRows`, `all`, `find`),
 * so a screen built on `local-collection` keeps working once its `*-data.ts` file switches to this.
 *
 * Loads every row the first time a screen asks for it. A change is shown at once (the server has not
 * answered yet) and sent right away; if the server refuses it, the change is rolled back with a toast.
 */
export function createApiCollection<T extends HasId>(name: string, api: ApiCollectionOptions<T>): Collection<T> {
  const base = create<State<T>>(() => ({ rows: [], status: 'idle' }));

  const load = async (force = false) => {
    if (base.getState().status === 'loading') return;
    if (!force && base.getState().status === 'ready') return;
    base.setState({ status: 'loading' });
    try {
      const rows: T[] = [];
      for (let page = 1; ; page++) {
        const result = await api.list(page, PAGE_SIZE);
        rows.push(...result.items);
        if (page >= result.pages || rows.length >= ROW_LIMIT) break;
      }
      // Keep a row added while this fetch was in flight (it is not in `rows` yet, the server has not been asked to save it).
      base.setState((s) => ({ rows: [...s.rows.filter((r) => String(r.id).startsWith('temp-')), ...rows], status: 'ready' }));
    } catch {
      base.setState({ status: 'error' });
    }
  };

  const mutators = {
    add: (row: Omit<T, 'id'>): T => {
      const temp = { ...row, id: `temp-${crypto.randomUUID()}` } as T;
      base.setState((s) => ({ rows: [temp, ...s.rows] }));
      if (!api.create) return temp;
      api.create(row).then(
        (saved) => base.setState((s) => ({ rows: s.rows.map((r) => (r.id === temp.id ? saved : r)) })),
        (err: unknown) => {
          base.setState((s) => ({ rows: s.rows.filter((r) => r.id !== temp.id) }));
          toastError(messageOf(err));
        },
      );
      return temp;
    },
    update: (id: string, patch: Partial<T>): void => {
      const before = base.getState().rows;
      base.setState((s) => ({ rows: s.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)) }));
      if (!api.update) return;
      api.update(id, patch).then(
        (saved) => base.setState((s) => ({ rows: s.rows.map((r) => (r.id === id ? saved : r)) })),
        (err: unknown) => {
          base.setState({ rows: before });
          toastError(messageOf(err));
        },
      );
    },
    remove: (id: string): void => {
      const before = base.getState().rows;
      base.setState((s) => ({ rows: s.rows.filter((r) => r.id !== id) }));
      if (!api.remove) return;
      api.remove(id).catch((err: unknown) => {
        base.setState({ rows: before });
        toastError(messageOf(err));
      });
    },
  };

  function useRows<U>(selector: (s: { rows: T[] }) => U): U {
    const status = base((s) => s.status);
    useEffect(() => {
      if (status === 'idle') void load();
    }, [status]);
    return base(selector);
  }
  useRows.getState = () => ({ ...base.getState(), ...mutators });

  const reset = () => base.setState({ rows: [], status: 'idle' });
  onSessionEnd(reset);

  return {
    name,
    useRows: useRows as unknown as Collection<T>['useRows'],
    reset,
    all: () => base.getState().rows,
    find: (id: string) => base.getState().rows.find((r) => r.id === id),
    /** Re-fetches the whole list, for a change made outside the usual add/update/remove (a batch create). */
    reload: () => void load(true),
  };
}
