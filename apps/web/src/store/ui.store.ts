import { create } from 'zustand';

interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  title?: string;
}

interface UIState {
  toasts: Toast[];
  scanSound: 'success' | 'error' | 'warning' | null;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  playScanSound: (type: 'success' | 'error' | 'warning') => void;
  clearScanSound: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  toasts: [],
  scanSound: null,
  addToast: (toast) => {
    const id = Math.random().toString(36).substring(7);
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })), 4000);
  },
  removeToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
  playScanSound: (type) => set({ scanSound: type }),
  clearScanSound: () => set({ scanSound: null }),
}));
