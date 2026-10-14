import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const showToast = useCallback(({ title, message, type = 'info', duration = 4000 }) => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 6);
    const newToast = { id, title, message, type };

    setToasts((prev) => [...prev, newToast]);

    if (duration > 0) {
      setTimeout(() => {
        removeToast(id);
      }, duration);
    }
  }, [removeToast]);

  const toast = {
    show: showToast,
    success: (message, title = 'Success') => showToast({ type: 'success', message, title }),
    error: (message, title = 'Error') => showToast({ type: 'error', message, title }),
    warning: (message, title = 'Warning') => showToast({ type: 'warning', message, title }),
    info: (message, title = 'Notice') => showToast({ type: 'info', message, title }),
  };

  return (
    <ToastContext.Provider value={{ toast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context.toast;
};

const ToastContainer = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col space-y-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((item) => (
        <ToastItem key={item.id} item={item} onDismiss={onDismiss} />
      ))}
    </div>
  );
};

const ToastItem = ({ item, onDismiss }) => {
  const icons = {
    success: { icon: CheckCircle2, iconColor: 'text-emerald-600', border: 'border-emerald-200', bg: 'bg-emerald-50' },
    error: { icon: AlertCircle, iconColor: 'text-red-600', border: 'border-red-200', bg: 'bg-red-50' },
    warning: { icon: AlertTriangle, iconColor: 'text-amber-600', border: 'border-amber-200', bg: 'bg-amber-50' },
    info: { icon: Info, iconColor: 'text-ldce-700', border: 'border-ldce-200', bg: 'bg-ldce-50' },
  };

  const style = icons[item.type] || icons.info;
  const IconComponent = style.icon;

  return (
    <div
      className={`pointer-events-auto flex items-start p-3.5 rounded-lg border bg-white shadow-modal transition-all duration-200 ${style.border}`}
      role="alert"
    >
      <div className={`p-1 rounded-md shrink-0 mr-3 ${style.bg}`}>
        <IconComponent className={`w-4 h-4 ${style.iconColor}`} />
      </div>

      <div className="flex-1 min-w-0 pr-2">
        {item.title && (
          <h5 className="text-xs font-semibold text-slate-900 tracking-tight mb-0.5">
            {item.title}
          </h5>
        )}
        <p className="text-xs text-slate-600 leading-snug break-words">
          {item.message}
        </p>
      </div>

      <button
        onClick={() => onDismiss(item.id)}
        className="text-slate-400 hover:text-slate-600 p-0.5 rounded transition-colors shrink-0"
        aria-label="Close notification"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

export default ToastProvider;
