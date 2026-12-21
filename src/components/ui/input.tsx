import { IconCalendar, IconClock } from "@tabler/icons-react";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

const control =
  "w-full rounded-sm border border-border bg-surface text-sm font-semibold text-foreground " +
  "placeholder:font-normal placeholder:text-disabled " +
  "focus-visible:border-brand focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-brand-tint-strong " +
  "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-disabled " +
  "aria-invalid:border-danger-dark";

export type InputProps = ComponentProps<"input"> & {
  leading?: ReactNode;
  trailing?: ReactNode;
  wrapperClassName?: string;
};

export function Input({ className, leading, trailing, wrapperClassName, ...props }: InputProps) {
  return (
    <div className={cn("relative flex items-center", wrapperClassName)}>
      {leading ? (
        <span aria-hidden className="pointer-events-none absolute left-3 flex text-muted">
          {leading}
        </span>
      ) : null}
      <input
        className={cn(control, "h-9 px-3", leading ? "pl-9" : null, trailing ? "pr-9" : null, className)}
        {...props}
      />
      {trailing ? (
        <span aria-hidden className="pointer-events-none absolute right-3 flex text-foreground">
          {trailing}
        </span>
      ) : null}
    </div>
  );
}

/** A native time picker, so the keyboard and touch pickers come for free. */
export function TimeInput(props: Omit<InputProps, "type" | "trailing">) {
  return <Input type="time" trailing={<IconClock className="size-4" />} {...props} />;
}

/** A native date picker. */
export function DateInput(props: Omit<InputProps, "type" | "trailing">) {
  return <Input type="date" trailing={<IconCalendar className="size-4" />} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-40 resize-y rounded-md p-3 text-base", className)} {...props} />;
}
