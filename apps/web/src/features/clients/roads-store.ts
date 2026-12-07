import type { RoadDto } from '@easypos/shared';
import { useEffect } from 'react';
import { create } from 'zustand';
import { messageOf } from '@/shared/api/http';
import { onSessionEnd } from '@/shared/api/session';
import { fail, ok, type Result } from '@/shared/lib/result';
import { roadsApi } from './clients-api';

interface RoadsState {
  roads: RoadDto[];
  status: 'idle' | 'loading' | 'ready' | 'error';
  error: string;
  load: () => Promise<void>;
  add: (name: string) => Promise<Result<RoadDto>>;
  rename: (id: string, name: string) => Promise<Result>;
  remove: (id: string) => Promise<Result>;
}

const idle = () => ({ roads: [] as RoadDto[], status: 'idle' as const, error: '' });

/** The road list, loaded once after sign-in and kept up to date by the Road Setup screen. */
export const useRoadsStore = create<RoadsState>((set, get) => ({
  ...idle(),

  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading', error: '' });
    try {
      set({ roads: await roadsApi.list(), status: 'ready' });
    } catch (err) {
      set({ status: 'error', error: messageOf(err) });
    }
  },

  add: async (name) => {
    try {
      const road = await roadsApi.create(name);
      set((s) => ({ roads: [road, ...s.roads] }));
      return ok(road);
    } catch (err) {
      return fail(messageOf(err));
    }
  },

  rename: async (id, name) => {
    try {
      const road = await roadsApi.rename(id, name);
      set((s) => ({ roads: s.roads.map((r) => (r.id === id ? road : r)) }));
      return ok(undefined);
    } catch (err) {
      return fail(messageOf(err));
    }
  },

  remove: async (id) => {
    try {
      await roadsApi.remove(id);
      set((s) => ({ roads: s.roads.filter((r) => r.id !== id) }));
      return ok(undefined);
    } catch (err) {
      return fail(messageOf(err));
    }
  },
}));

export const resetRoadsStore = () => useRoadsStore.setState(idle());
onSessionEnd(resetRoadsStore);

/** The list, loading it the first time a screen asks. */
export function useRoads() {
  const state = useRoadsStore();
  const { status, load } = state;
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  return state;
}
