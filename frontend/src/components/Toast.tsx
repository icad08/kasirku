import { useEffect } from 'react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(onDismiss, 3500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const isSuccess = toast.type === 'success';

  return (
    <div className="no-print fixed bottom-5 right-5 z-50 max-w-sm animate-fade-in">
      <div
        className={`flex items-start gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-medium ${
          isSuccess
            ? 'bg-emerald-950 text-emerald-50 border-emerald-800'
            : 'bg-red-950 text-red-50 border-red-800'
        }`}
      >
        {isSuccess ? (
          <CheckCircle2 size={18} className="text-emerald-400 shrink-0 mt-0.5" />
        ) : (
          <AlertCircle size={18} className="text-red-400 shrink-0 mt-0.5" />
        )}
        <p className="flex-1 leading-snug">{toast.text}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="text-white/60 hover:text-white transition-colors cursor-pointer"
          aria-label="Tutup notifikasi"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
