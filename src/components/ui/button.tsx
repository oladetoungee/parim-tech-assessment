import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./spinner";

const variants = {
  primary: "bg-success-light text-fg hover:bg-success",
  accent: "bg-success text-fg hover:bg-success-dark",
  secondary: "bg-surface-tertiary text-fg hover:bg-border-dark",
  ghost: "bg-tint-main text-fg hover:bg-tint-strong",
  link: "text-success-text underline underline-offset-2 hover:text-success-dark",
} as const;

const sizes = {
  md: "gap-2 rounded-xl px-4 py-1.5 text-b2 font-bold",
  sm: "gap-1 rounded-lg py-0.5 pr-2 pl-1 text-b3",
  icon: "size-9 rounded-xl",
  fab: "size-fab rounded-full shadow-glow-success",
  none: "",
} as const;

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  loading?: boolean;
  asChild?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  asChild = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={asChild ? undefined : "button"}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        "inline-flex shrink-0 items-center justify-center whitespace-nowrap transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        "disabled:pointer-events-none disabled:opacity-40",
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {children}
          {loading && <Spinner label="Saving" />}
        </>
      )}
    </Comp>
  );
}
