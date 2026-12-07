import { useEffect } from 'react';
import { create } from 'zustand';
import { messageOf } from '@/shared/api/http';
import { onSessionEnd } from '@/shared/api/session';
import { fail, ok, type Result } from '@/shared/lib/result';
import { labelDesignApi } from './items-api';
import type { LabelDesign } from './types';

interface State {
  design: LabelDesign | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  save: (design: LabelDesign) => Promise<Result>;
}

/** How a label looks, saved for the shop. Loaded the first time a screen needs it. */
export const useLabelDesignStore = create<State>((set, get) => ({
  design: null,
  status: 'idle',
  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      set({ design: await labelDesignApi.get(), status: 'ready' });
    } catch {
      set({ status: 'error' });
    }
  },
  save: async (design) => {
    try {
      set({ design: await labelDesignApi.save(design) });
      return ok(undefined);
    } catch (err) {
      return fail(messageOf(err));
    }
  },
}));

export const resetLabelDesignStore = () => useLabelDesignStore.setState({ design: null, status: 'idle' });
onSessionEnd(resetLabelDesignStore);

export function useLabelDesign() {
  const state = useLabelDesignStore();
  const { status, load } = state;
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  return state;
}
