"use client";

import { IconCheck } from "@tabler/icons-react";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

type CheckboxProps = ComponentProps<typeof CheckboxPrimitive.Root> & {
  label: ReactNode;
  labelClassName?: string;
};

export function Checkbox({ label, labelClassName, className, id, ...props }: CheckboxProps) {
  const generated = useId();
  const inputId = id ?? generated;
  return (
    <div className={cn("flex items-center gap-1.5", className)}>
      <span className="flex size-5 items-center justify-center">
        <CheckboxPrimitive.Root
          id={inputId}
          className={cn(
            "flex size-4 items-center justify-center rounded-sm border border-tint-strong bg-surface",
            "data-[state=checked]:border-success data-[state=checked]:bg-success",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            "disabled:opacity-50",
          )}
          {...props}
        >
          <CheckboxPrimitive.Indicator>
            <IconCheck className="size-3 text-fg-inverse" stroke={3} />
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
      </span>
      <label htmlFor={inputId} className={cn("text-b2 text-fg", labelClassName)}>
        {label}
      </label>
    </div>
  );
}
