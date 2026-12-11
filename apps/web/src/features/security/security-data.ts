import type { BranchInfoDto, UpdateBranchInfoDto } from '@easypos/shared';
import { useEffect } from 'react';
import { create } from 'zustand';
import { onSessionEnd } from '@/shared/api/session';
import { branchInfoApi } from './security-api';

export { uploadImage, uploadLogo } from './security-api';

/** Branch Information: one row per shop, kept in `settings` under its own key. */
export type Branch = BranchInfoDto;

interface BranchInfoState {
  info: Branch | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  save: (input: UpdateBranchInfoDto) => Promise<Branch>;
}

export const useBranchInfoStore = create<BranchInfoState>((set, get) => ({
  info: null,
  status: 'idle',
  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      set({ info: await branchInfoApi.get(), status: 'ready' });
    } catch {
      set({ status: 'error' });
    }
  },
  save: async (input) => {
    const info = await branchInfoApi.save(input);
    set({ info });
    return info;
  },
}));

export const resetBranchInfoStore = () => useBranchInfoStore.setState({ info: null, status: 'idle' });
onSessionEnd(resetBranchInfoStore);

/** The branch, loading it the first time a screen asks. */
export function useBranchInfo() {
  const { info, status, load, save } = useBranchInfoStore();
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  return { info, status, save };
}
