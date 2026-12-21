import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

export const fieldBox =
  "flex w-full items-center gap-2 rounded-md border bg-surface px-3 py-2 text-b2 font-semibold text-fg " +
  "focus-within:border-brand-light has-[:disabled]:bg-surface-tertiary has-[:disabled]:text-fg-disabled ";

type InputProps = ComponentProps<"input"> & {
  /** Icon shown before the value, such as a search glass. */
  leading?: ReactNode;
  /** Icon shown after the value, such as a clock. */
  trailing?: ReactNode;
  boxClassName?: string;
  invalid?: boolean;
};

export function Input({ leading, trailing, className, boxClassName, invalid, ...props }: InputProps) {
  return (
    <div className={cn(fieldBox, invalid ? "border-error" : "border-border", boxClassName)}>
      {leading && <span className="flex shrink-0 text-fg-subtitle">{leading}</span>}
      <input
        aria-invalid={invalid || undefined}
        className={cn(
          "min-w-0 flex-1 bg-surface outline-none placeholder:font-normal placeholder:text-fg-disabled",
          "disabled:bg-surface-tertiary",
          className,
        )}
        {...props}
      />
      {trailing && <span className="pointer-events-none flex shrink-0 text-fg">{trailing}</span>}
    </div>
  );
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        "w-full resize-none rounded-lg border border-border bg-surface p-3 text-b1 font-semibold text-fg outline-none",
        "placeholder:font-normal placeholder:text-fg-disabled focus:border-brand-light",
        "disabled:bg-surface-tertiary aria-[invalid=true]:border-error",
        className,
      )}
      {...props}
    />
  );
}

/** A section label, styled like the field titles in the drawer ("Site", "Start"). */
export function FieldLabel({ className, ...props }: ComponentProps<"label">) {
  return <label className={cn("text-b2 leading-none font-bold text-fg-subtitle", className)} {...props} />;
}

export function FieldError({ children, id }: { children?: ReactNode; id?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="text-b3 text-error-text">
      {children}
    </p>
  );
}

/**
 * A native date or time field with the design's icon. The icon sits over the
 * browser's own picker button, which stays clickable underneath.
 */
export function PickerInput({ icon, ...props }: Omit<InputProps, "trailing" | "leading"> & { icon: ReactNode }) {
  return <Input {...props} trailing={<span className="-ml-6 flex">{icon}</span>} />;
}
