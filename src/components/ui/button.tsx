import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = {
  primary: "bg-foreground text-on-primary hover:opacity-90",
  outline: "border border-border bg-surface text-foreground hover:bg-weekend",
  ghost: "text-icon hover:bg-weekend hover:text-foreground",
  danger: "bg-danger text-on-primary hover:opacity-90",
} as const;

const sizes = {
  md: "h-10 px-5 text-sm",
  sm: "h-8 px-3 text-xs",
  icon: "size-10",
  "icon-sm": "size-8",
} as const;

type ButtonProps = ComponentProps<"button"> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  asChild?: boolean;
};

export function Button({ variant = "outline", size = "md", asChild, className, type = "button", ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      type={type}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md font-bold transition-colors",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variants[variant],
        sizes[size],
        size.startsWith("icon") && "rounded-full",
        className,
      )}
      {...props}
    />
  );
}
