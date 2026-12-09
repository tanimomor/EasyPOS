import { useEffect } from 'react';
import { create } from 'zustand';
import { messageOf } from '@/shared/api/http';
import { onSessionEnd } from '@/shared/api/session';
import { employeesApi } from './employee-api';
import type { Employee } from './employee-data';

interface State {
  employees: Employee[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string;
  load: () => Promise<void>;
}

const idle = () => ({ employees: [] as Employee[], status: 'idle' as const, error: '' });

/** Every employee, for the drop-downs of salary, attendance and honorarium. Loaded once after sign-in, a page of 100 at a time. */
export const useEmployeesStore = create<State>((set, get) => ({
  ...idle(),
  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading', error: '' });
    try {
      const all: Employee[] = [];
      for (let page = 1; ; page++) {
        const p = await employeesApi.list({ page, limit: 100 });
        all.push(...p.items);
        if (page >= p.pages) break;
      }
      set({ employees: all, status: 'ready' });
    } catch (err) {
      set({ status: 'error', error: messageOf(err) });
    }
  },
}));

export const resetEmployeesStore = () => useEmployeesStore.setState(idle());
onSessionEnd(resetEmployeesStore);

/** The employees, loading them the first time a screen asks. */
export function useEmployees(): Employee[] {
  const { employees, status, load } = useEmployeesStore();
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  return employees;
}
