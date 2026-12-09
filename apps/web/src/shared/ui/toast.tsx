import { CircleAlert, CircleCheck } from 'lucide-react';
import { create } from 'zustand';

interface ToastState {
  toasts: Array<{ id: number; text: string; error: boolean }>;
  show: (text: string, error?: boolean) => void;
}

let next = 1;

export const useToasts = create<ToastState>((set) => ({
  toasts: [],
  show: (text, error = false) => {
    const id = next++;
    set((s) => ({ toasts: [...s.toasts, { id, text, error }] }));
    setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), error ? 6000 : 3500);
  },
}));

export const toast = (text: string) => useToasts.getState().show(text);
export const toastError = (text: string) => useToasts.getState().show(text, true);

export function ToastHost() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div className="toasts" aria-live="polite">
      {toasts.map((t) => (
        <p key={t.id} className={t.error ? 'toast toast--error' : 'toast'} role={t.error ? 'alert' : 'status'}>
          {t.error ? <CircleAlert size={20} aria-hidden /> : <CircleCheck size={20} aria-hidden />}
          {t.text}
        </p>
      ))}
    </div>
  );
}

/** For buttons whose action is not in the designs: say so, never fail silently. */
export const notInDesign = (what: string) => toast(`${what}: its screen is not in the design yet.`);
