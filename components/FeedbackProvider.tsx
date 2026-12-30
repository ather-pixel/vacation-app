'use client';

import { useCallback, useRef } from 'react';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info';

interface ToastItem {
  id: number;
  message: string;
  variant: ToastVariant;
}

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

interface FeedbackContextValue {
  toast: {
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
  };
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const FeedbackContext = createContext<FeedbackContextValue | null>(null);

const TOAST_STYLES: Record<
  ToastVariant,
  { border: string; iconColor: string; iconBg: string }
> = {
  success: {
    border: 'border-[#2f6b5f]/75',
    iconColor: 'text-[#8fd3c2]',
    iconBg: 'bg-[#2f6b5f]/25',
  },
  error: {
    border: 'border-[#7c3448]/80',
    iconColor: 'text-[#f1a9ba]',
    iconBg: 'bg-[#7c3448]/25',
  },
  warning: {
    border: 'border-[#8a5d3b]/75',
    iconColor: 'text-[#eac4ab]',
    iconBg: 'bg-[#8a5d3b]/25',
  },
  info: {
    border: 'border-[#2a3348]',
    iconColor: 'text-[#cbb07b]',
    iconBg: 'bg-[#cbb07b]/15',
  },
};

function ToastIcon({ variant }: { variant: ToastVariant }) {
  if (variant === 'success') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3.5 h-3.5"
        aria-hidden="true"
      >
        <path d="m5 12.5 4.5 4.5L19 7.5" />
      </svg>
    );
  }
  if (variant === 'error') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3.5 h-3.5"
        aria-hidden="true"
      >
        <path d="M18 6 6 18M6 6l12 12" />
      </svg>
    );
  }
  if (variant === 'warning') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-3.5 h-3.5"
        aria-hidden="true"
      >
        <path d="M12 8v5M12 16.5h.01" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-3.5 h-3.5"
      aria-hidden="true"
    >
      <path d="M12 11v5.5M12 7.5h.01" />
    </svg>
  );
}

const FEEDBACK_KEYFRAMES = `
  @keyframes mvToastIn {
    from {
      opacity: 0;
      transform: translateY(10px) scale(0.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
  @keyframes mvModalIn {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.97);
    }
    to {
      opacity: 1;
      transform: translateY(0) scale(1);
    }
  }
`;

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);

  const nextIdRef = useRef(1);
  const timersRef = useRef>>(new Map());
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const dismissToast = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, variant: ToastVariant) => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);

      const timer = setTimeout(() => {
        timersRef.current.delete(id);
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4000);

      timersRef.current.set(id, timer);
    },
    []
  );

  const closeConfirm = useCallback((result: boolean) => {
    setConfirmState(null);
    const resolve = resolverRef.current;
    resolverRef.current = null;
    if (resolve) resolve(result);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    if (resolverRef.current) {
      resolverRef.current(false);
    }
    setConfirmState(options);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
      if (resolverRef.current) {
        resolverRef.current(false);
        resolverRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeConfirm(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, closeConfirm]);

  const contextValue: FeedbackContextValue = React.useMemo(
    () => ({
      toast: {
        success: (msg) => pushToast(msg, 'success'),
        error: (msg) => pushToast(msg, 'error'),
        warning: (msg) => pushToast(msg, 'warning'),
        info: (msg) => pushToast(msg, 'info'),
      },
      confirm,
    }),
    [pushToast, confirm]
  );

  return (
    <FeedbackContext.Provider value={contextValue}>
      <style dangerouslySetInnerHTML={{ __html: FEEDBACK_KEYFRAMES }} />
      {children}

      {/* Тост-сповіщення у правому нижньому куті */}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 max-w-[360px] w-[calc(100vw-2.5rem)] pointer-events-none"
      >
        {toasts.map((item) => {
          const style = TOAST_STYLES[item.variant];
          return (
            <div
              key={item.id}
              role={item.variant === 'error' ? 'alert' : 'status'}
              style={{ animation: 'mvToastIn 220ms ease-out' }}
              className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl bg-[#0f1523]/85 backdrop-blur-md border ${style.border} shadow-[0_12px_32px_rgba(0,0,0,0.45)]`}
            >
              <span
                className={`inline-flex items-center justify-center w-6 h-6 rounded-full shrink-0 ${style.iconBg} ${style.iconColor}`}
              >
                <ToastIcon variant={item.variant} />
              </span>
              <span className="flex-1 text-xs font-medium text-slate-100 leading-snug">
                {item.message}
              </span>
              <button
                type="button"
                aria-label="Закрити сповіщення"
                onClick={() => dismissToast(item.id)}
                className="inline-flex items-center justify-center w-6 h-6 -mr-1 rounded-full text-[#8b95a8] hover:text-slate-100 hover:bg-white/10 transition shrink-0"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5"
                  aria-hidden="true"
                >
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>
          );
        })}
      </div>

      {/* Скляна модалка підтвердження замість системного confirm() */}
      {confirmState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="mv-confirm-title"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#070b14]/70 backdrop-blur-sm"
          onClick={() => closeConfirm(false)}
        >
          <div
            style={{ animation: 'mvModalIn 180ms ease-out' }}
            className="relative w-full max-w-sm p-6 rounded-2xl bg-[#0f1523]/90 backdrop-blur-md border border-[#2a3348] shadow-[0_20px_50px_rgba(0,0,0,0.6)]"
            onClick={(e) => e.stopPropagation()}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-6 right-6 h-px bg-gradient-to-r from-transparent via-[#c97874]/55 to-transparent"
            />
            <h3
              id="mv-confirm-title"
              className="text-sm font-bold text-white leading-snug"
            >
              {confirmState.title}
            </h3>
            {confirmState.description && (
              <p className="text-xs text-[#9aa4b8] mt-2 leading-relaxed">
                {confirmState.description}
              </p>
            )}
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => closeConfirm(false)}
                className="h-[36px] px-4 rounded-full bg-[#141a2a]/80 hover:bg-[#1e263b] border border-[#2d364d] text-xs font-medium text-[#c5ccd9] transition"
              >
                {confirmState.cancelText || 'Скасувати'}
              </button>
              <button
                type="button"
                autoFocus
                onClick={() => closeConfirm(true)}
                className={
                  confirmState.danger
                    ? 'h-[36px] px-4 rounded-full bg-[#27141f]/95 hover:bg-[#351a2a] border border-[#7c3d52]/80 text-xs font-semibold text-[#e7a6b6] transition'
                    : 'h-[36px] px-5 rounded-full bg-gradient-to-r from-[#c85a7f] via-[#ce7f72] to-[#cfb077] hover:brightness-105 text-xs font-semibold text-[#1b1416] transition shadow-[0_2px_12px_rgba(201,120,116,0.2)]'
                }
              >
                {confirmState.confirmText || 'Підтвердити'}
              </button>
            </div>
          </div>
        </div>
      )}
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackContextValue {
  const ctx = useContext(FeedbackContext);
  if (!ctx) {
    throw new Error('useFeedback must be used within FeedbackProvider');
  }
  return ctx;
}