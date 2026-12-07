import { create } from 'zustand';
import { DEFAULT_FAVORITES } from '@/shell/all-menus';

const KEY = 'easypos.dashboard';

interface Saved {
  favorites: string[];
  hideStart: boolean;
}

const read = (): Saved => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw) as Partial<Saved>;
      return { favorites: Array.isArray(v.favorites) ? v.favorites : DEFAULT_FAVORITES, hideStart: v.hideStart === true };
    }
  } catch {
    /* private window or blocked storage: start from the defaults */
  }
  return { favorites: DEFAULT_FAVORITES, hideStart: false };
};
const write = (s: Saved) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    /* the choice lasts until the page is closed */
  }
};

interface Prefs extends Saved {
  /** Which of the four first steps the person has done by hand (the others come from the data). */
  reportSeen: boolean;
  togglePin: (path: string) => void;
  hideGettingStarted: () => void;
  markReportSeen: () => void;
}

export const usePrefs = create<Prefs>((set, get) => ({
  ...read(),
  reportSeen: false,
  togglePin: (path) => {
    const favorites = get().favorites.includes(path) ? get().favorites.filter((p) => p !== path) : [...get().favorites, path];
    set({ favorites });
    write({ favorites, hideStart: get().hideStart });
  },
  hideGettingStarted: () => {
    set({ hideStart: true });
    write({ favorites: get().favorites, hideStart: true });
  },
  markReportSeen: () => set({ reportSeen: true }),
}));

export const resetPrefs = () => usePrefs.setState({ favorites: DEFAULT_FAVORITES, hideStart: false, reportSeen: false });
