import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function Label({ htmlFor, children, className, id }: { htmlFor?: string; children: ReactNode; className?: string; id?: string }) {
  return (
    <label id={id} htmlFor={htmlFor} className={cn("text-sm font-bold text-muted", className)}>
      {children}
    </label>
  );
}

/** A field's error, linked to its control with aria-describedby. */
export function FieldError({ id, children }: { id: string; children?: ReactNode }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="text-xs font-semibold text-danger-text">
      {children}
    </p>
  );
}
