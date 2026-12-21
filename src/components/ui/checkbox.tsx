"use client";

import { IconCheck } from "@tabler/icons-react";
import { Checkbox as RadixCheckbox } from "radix-ui";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/cn";

export type CheckboxProps = Omit<ComponentProps<typeof RadixCheckbox.Root>, "children"> & {
  label: ReactNode;
  labelClassName?: string;
};

export function Checkbox({ label, labelClassName, className, id, ...props }: CheckboxProps) {
  const fallbackId = useId();
  const inputId = id ?? fallbackId;
  return (
    <div className={cn("inline-flex items-center gap-2", className)}>
      <RadixCheckbox.Root
        id={inputId}
        className={cn(
          "flex size-4 shrink-0 items-center justify-center rounded-check border border-border-strong bg-surface",
          "data-[state=checked]:border-success data-[state=checked]:bg-success",
          "disabled:cursor-not-allowed disabled:opacity-60",
        )}
        {...props}
      >
        <RadixCheckbox.Indicator className="text-inverse">
          <IconCheck className="size-3" stroke={3} />
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      <label htmlFor={inputId} className={cn("text-sm text-foreground select-none", labelClassName)}>
        {label}
      </label>
    </div>
  );
}
