"use client";

import { IconX } from "@tabler/icons-react";
import { Toast } from "radix-ui";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type ToastTone = "success" | "warning" | "error";
type ToastInput = { title: string; description?: string; tone?: ToastTone };
type ToastItem = ToastInput & { id: number };

const ToastContext = createContext<((toast: ToastInput) => void) | null>(null);

const tones: Record<ToastTone, string> = {
  success: "border-l-success",
  warning: "border-l-warning",
  error: "border-l-error-dark",
};

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const show = useCallback((toast: ToastInput) => {
    nextId += 1;
    const id = nextId;
    setToasts((all) => [...all, { ...toast, id }]);
  }, []);

  const remove = (id: number) => setToasts((all) => all.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={show}>
      <Toast.Provider swipeDirection="right" duration={5000}>
        {children}
        {toasts.map((t) => (
          <Toast.Root
            key={t.id}
            onOpenChange={(open) => !open && remove(t.id)}
            className={cn(
              "flex items-start gap-3 rounded-2xl border border-l-4 border-border bg-surface p-3 shadow-xl",
              tones[t.tone ?? "success"],
            )}
          >
            <div className="flex-1">
              <Toast.Title className="text-b2 font-bold text-fg">{t.title}</Toast.Title>
              {t.description && (
                <Toast.Description className="text-b3 text-fg-secondary">{t.description}</Toast.Description>
              )}
            </div>
            <Toast.Close aria-label="Dismiss" className="text-fg-subtitle hover:text-fg">
              <IconX className="size-4" />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport className="fixed bottom-4 left-1/2 z-50 flex w-96 max-w-full -translate-x-1/2 flex-col gap-2 outline-none" />
      </Toast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast must be used inside ToastProvider");
  return useMemo(() => ({ toast: show }), [show]);
}
