import { create } from 'zustand';

const KEY = 'easypos.report-pins';
const DEFAULT_PINS = ['items', 'sales'];

const read = (): string[] => {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null') as unknown;
    if (Array.isArray(saved)) return saved.filter((v): v is string => typeof v === 'string');
  } catch {
    /* blocked or broken storage: start from the defaults */
  }
  return DEFAULT_PINS;
};

/** Which reports are pinned. A choice of this browser, like the pinned menus. */
export const useReportPins = create<{ pins: string[]; toggle: (id: string) => void }>((set, get) => ({
  pins: read(),
  toggle: (id) => {
    const pins = get().pins.includes(id) ? get().pins.filter((p) => p !== id) : [...get().pins, id];
    set({ pins });
    try {
      localStorage.setItem(KEY, JSON.stringify(pins));
    } catch {
      /* the choice lasts until the page is closed */
    }
  },
}));

export const resetReportPins = () => useReportPins.setState({ pins: DEFAULT_PINS });
