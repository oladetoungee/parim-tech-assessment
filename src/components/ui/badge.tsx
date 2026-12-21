import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

const tones = {
  success: "bg-success-tint text-success-text",
  warning: "bg-warning-tint text-warning-text",
  error: "bg-error-tint text-error-text",
  neutral: "bg-tint-main text-fg",
} as const;

type BadgeProps = {
  tone?: keyof typeof tones;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** The small rounded chip from the design: "Confirmed", "Pending", "Schedule conflict". */
export function Badge({ tone = "neutral", icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-lg py-0.5 text-b3 whitespace-nowrap",
        icon ? "pr-2 pl-1" : "px-2",
        tones[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}
