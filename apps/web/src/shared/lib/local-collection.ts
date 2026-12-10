import { create } from 'zustand';
import { onSessionEnd } from '../api/session';
import { isoDate } from './format';

export interface HasId {
  id: string;
}

/**
 * A list of records kept in this browser. The screens of Employee, Bank and Others use it until their API routes exist;
 * each feature keeps its collections in one `*-data.ts` file, so moving a screen to the API means changing that file only.
 */
export function createCollection<T extends HasId>(name: string) {
  const key = `easypos.local.${name}`;
  const read = (): T[] => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T[]) : [];
    } catch {
      return [];
    }
  };
  const write = (rows: T[]) => {
    try {
      localStorage.setItem(key, JSON.stringify(rows));
    } catch {
      /* blocked storage: the records last until the tab closes */
    }
  };

  interface State {
    rows: T[];
    add: (row: Omit<T, 'id'>) => T;
    update: (id: string, patch: Partial<T>) => void;
    remove: (id: string) => void;
  }

  const useRows = create<State>((set, get) => ({
    rows: read(),
    add: (row) => {
      const made = { ...row, id: crypto.randomUUID() } as T;
      const rows = [made, ...get().rows];
      write(rows);
      set({ rows });
      return made;
    },
    update: (id, patch) => {
      const rows = get().rows.map((r) => (r.id === id ? { ...r, ...patch } : r));
      write(rows);
      set({ rows });
    },
    remove: (id) => {
      const rows = get().rows.filter((r) => r.id !== id);
      write(rows);
      set({ rows });
    },
  }));

  /** Empty the list (a new session, or a test). */
  const reset = () => {
    write([]);
    useRows.setState({ rows: [] });
  };
  onSessionEnd(reset);

  return {
    name,
    useRows,
    reset,
    /** The records now, for code outside a component. */
    all: () => useRows.getState().rows,
    find: (id: string) => useRows.getState().rows.find((r) => r.id === id),
    /** Already current for a local collection; an API-backed one re-fetches. */
    reload: () => undefined,
  };
}

export type Collection<T extends HasId> = ReturnType<typeof createCollection<T>>;

/** "EMP-202612.3.1": the prefix, the month, and the next running number of a collection. */
export function nextRef(prefix: string, count: number, today = isoDate()) {
  return `${prefix}-${today.slice(0, 7).replace('-', '')}.${count + 1}.1`;
}

/** The first of this month, for the default "from" date of a list. */
export const monthStart = (today = isoDate()) => `${today.slice(0, 7)}-01`;
