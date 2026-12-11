import type { BranchInfoDto, ProjectSettingsDto, UpdateBranchInfoDto } from '@easypos/shared';
import { useEffect } from 'react';
import { create } from 'zustand';
import { onSessionEnd } from '@/shared/api/session';
import { branchInfoApi, projectSettingsApi } from './security-api';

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

/** Project Settings: the General tab's toggles and working hours, kept in `settings` under its own key. */
export type ProjectSettings = ProjectSettingsDto;

interface ProjectSettingsState {
  settings: ProjectSettings | null;
  status: 'idle' | 'loading' | 'ready' | 'error';
  load: () => Promise<void>;
  save: (input: ProjectSettings) => Promise<ProjectSettings>;
}

export const useProjectSettingsStore = create<ProjectSettingsState>((set, get) => ({
  settings: null,
  status: 'idle',
  load: async () => {
    if (get().status === 'loading') return;
    set({ status: 'loading' });
    try {
      set({ settings: await projectSettingsApi.get(), status: 'ready' });
    } catch {
      set({ status: 'error' });
    }
  },
  save: async (input) => {
    const settings = await projectSettingsApi.save(input);
    set({ settings });
    return settings;
  },
}));

export const resetProjectSettingsStore = () => useProjectSettingsStore.setState({ settings: null, status: 'idle' });
onSessionEnd(resetProjectSettingsStore);

/** The project's settings, loading them the first time a screen asks. */
export function useProjectSettings() {
  const { settings, status, load, save } = useProjectSettingsStore();
  useEffect(() => {
    if (status === 'idle') void load();
  }, [status, load]);
  return { settings, status, save };
}
