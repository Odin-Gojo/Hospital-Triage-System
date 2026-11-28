// frontend/src/components/common/Toast.jsx
import React from 'react';
import { useNotifications } from '../../context/NotificationContext';
import { BellRing, CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

export default function ToastContainer() {
  const { toasts, removeToast } = useNotifications();

  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((toast) => {
        const isCalled = toast.type === 'called';
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        const isWarning = toast.type === 'warning';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl shadow-xl border backdrop-blur-md transition-all transform animate-in slide-in-from-bottom-5 duration-200 ${
              isCalled
                ? 'bg-violet-900/95 text-white border-violet-500 shadow-glow-violet'
                : isSuccess
                ? 'bg-emerald-900/95 text-white border-emerald-500'
                : isError
                ? 'bg-rose-900/95 text-white border-rose-500'
                : isWarning
                ? 'bg-amber-900/95 text-white border-amber-500'
                : 'bg-slate-900/95 text-white border-slate-700'
            }`}
          >
            <div className="shrink-0 mt-0.5">
              {isCalled ? (
                <BellRing className="w-5 h-5 text-violet-300 animate-bounce" />
              ) : isSuccess ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-300" />
              ) : isError ? (
                <AlertCircle className="w-5 h-5 text-rose-300" />
              ) : isWarning ? (
                <AlertTriangle className="w-5 h-5 text-amber-300" />
              ) : (
                <Info className="w-5 h-5 text-cyan-300" />
              )}
            </div>
            <div className="flex-1 text-left">
              <h5 className="text-sm font-semibold font-display tracking-tight text-white">{toast.title}</h5>
              <p className="text-xs text-slate-200 mt-0.5 leading-relaxed">{toast.message}</p>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-slate-400 hover:text-white p-1 rounded-lg transition-colors"
              aria-label="Dismiss toast"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
