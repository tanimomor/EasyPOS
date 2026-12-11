import { create } from 'zustand';

interface CalculatorState {
  open: boolean;
  toggle: () => void;
  close: () => void;
}

/** Whether the floating calculator (opened from the topbar) is shown. */
export const useCalculator = create<CalculatorState>((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
  close: () => set({ open: false }),
}));
