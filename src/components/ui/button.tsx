import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

const variants = {
  primary:
    "bg-primary text-primary-foreground shadow-primary hover:bg-primary-hover disabled:bg-success-tint-strong disabled:text-muted disabled:shadow-none",
  secondary: "bg-surface-muted text-foreground hover:bg-border-strong disabled:text-disabled",
  ghost: "text-foreground hover:bg-tint-strong disabled:text-disabled",
  inverse: "bg-ink-1 text-disabled hover:text-inverse",
  chip: "bg-tint-strong text-foreground-secondary hover:bg-tint-stronger rounded-md",
};

const sizes = {
  sm: "h-6 gap-1 px-2 text-xs",
  md: "h-9 gap-2 px-4 text-sm",
  lg: "h-11 gap-2 px-5 text-base",
  icon: "size-9 justify-center",
  fab: "size-14 justify-center rounded-full shadow-primary",
};

export type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  /** Shows a spinner and disables the button. */
  loading?: boolean;
  asChild?: boolean;
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  asChild = false,
  className,
  disabled,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = cn(
    "inline-flex shrink-0 items-center justify-center rounded-button font-bold whitespace-nowrap transition-colors",
    "disabled:cursor-not-allowed",
    variants[variant],
    sizes[size],
    className,
  );
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {children}
      {loading ? <Spinner /> : null}
    </button>
  );
}
