import React from 'react';
import { useUIStore } from '../store/ui.store';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';

const icons = {
  success: CheckCircle,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const colors = {
  success: 'bg-teal text-white',
  error: 'bg-coral text-white',
  warning: 'bg-amber-500 text-white',
  info: 'bg-sky-blue text-white',
};

export const ToastContainer: React.FC = () => {
  const { toasts, removeToast } = useUIStore();

  return (
    <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
      {toasts.map((toast) => {
        const Icon = icons[toast.type];
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 px-5 py-4 rounded-2xl shadow-lg min-w-[320px] max-w-[400px] animate-in slide-in-from-right fade-in duration-300 ${colors[toast.type]}`}
          >
            <Icon size={22} className="mt-0.5 shrink-0" />
            <div className="flex-1">
              {toast.title && <p className="font-semibold text-sm">{toast.title}</p>}
              <p className="text-sm opacity-90">{toast.message}</p>
            </div>
            <button onClick={() => removeToast(toast.id)} className="opacity-70 hover:opacity-100">
              <X size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
};
