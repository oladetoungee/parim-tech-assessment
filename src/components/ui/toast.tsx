"use client";

import { IconAlertCircle, IconCheck, IconX } from "@tabler/icons-react";
import { Toast as RadixToast } from "radix-ui";
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type Tone = "success" | "warning" | "danger";
type ToastMessage = { id: number; title: string; description?: string; tone: Tone };
type ShowToast = (toast: Omit<ToastMessage, "id" | "tone"> & { tone?: Tone }) => void;

const ToastContext = createContext<ShowToast | null>(null);

const toneClasses: Record<Tone, string> = {
  success: "border-success",
  warning: "border-warning",
  danger: "border-danger-dark",
};

const toneIcon: Record<Tone, ReactNode> = {
  success: <IconCheck aria-hidden className="size-5 text-success-text" />,
  warning: <IconAlertCircle aria-hidden className="size-5 text-warning-text" />,
  danger: <IconAlertCircle aria-hidden className="size-5 text-danger-text" />,
};

let nextId = 1;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const show = useCallback<ShowToast>((t) => {
    setToasts((all) => [...all, { tone: "success", ...t, id: nextId++ }]);
  }, []);
  const remove = (id: number) => setToasts((all) => all.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={show}>
      <RadixToast.Provider swipeDirection="right" duration={5000}>
        {children}
        {toasts.map((t) => (
          <RadixToast.Root
            key={t.id}
            type={t.tone === "danger" ? "foreground" : "background"}
            onOpenChange={(open) => !open && remove(t.id)}
            className={cn(
              "flex items-start gap-3 rounded-lg border-l-4 bg-surface p-3 shadow-drawer data-[state=open]:animate-fade-in",
              toneClasses[t.tone],
            )}
          >
            {toneIcon[t.tone]}
            <div className="flex-1">
              <RadixToast.Title className="text-sm font-bold text-foreground">{t.title}</RadixToast.Title>
              {t.description ? (
                <RadixToast.Description className="text-xs text-foreground-secondary">
                  {t.description}
                </RadixToast.Description>
              ) : null}
            </div>
            <RadixToast.Close aria-label="Dismiss" className="rounded-sm text-muted hover:text-foreground">
              <IconX aria-hidden className="size-4" />
            </RadixToast.Close>
          </RadixToast.Root>
        ))}
        <RadixToast.Viewport className="fixed top-2 right-2 left-2 z-60 flex flex-col gap-2 outline-none sm:left-auto sm:w-96" />
      </RadixToast.Provider>
    </ToastContext.Provider>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error("useToast needs a ToastProvider");
  return useMemo(() => show, [show]);
}
