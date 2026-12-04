'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  tone: ToastTone;
  title: string;
  description?: string;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue>({
  pushToast: () => undefined,
});

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast],
  );

  return (
    <ToastContext.Provider value={{ pushToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[60] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2"
      >
        {toasts.map((t) => {
          const Icon =
            t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
          return (
            <div
              key={t.id}
              className={cn(
                'flex items-start justify-between gap-3 rounded-xl border bg-surface p-3.5 shadow-elevated',
                t.tone === 'success' && 'border-emerald-200',
                t.tone === 'error' && 'border-rose-200',
                t.tone === 'info' && 'border-line',
              )}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <Icon
                  className={cn(
                    'mt-0.5 h-4 w-4 shrink-0',
                    t.tone === 'success' && 'text-emerald-700',
                    t.tone === 'error' && 'text-rose-700',
                    t.tone === 'info' && 'text-sky-700',
                  )}
                />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-ink-primary">{t.title}</p>
                  {t.description && (
                    <p className="mt-0.5 text-[12px] text-ink-secondary">{t.description}</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Close notification"
                className="rounded p-1 text-ink-muted hover:bg-surface-muted hover:text-ink-primary"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
