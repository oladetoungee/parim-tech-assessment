import { ToggleGroup as ToggleGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

type SegmentedProps = {
  className?: string;
  "aria-label": string;
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
};

/** A single-choice row of segments, like the month tabs. */
export function Segmented({ value, onValueChange, options, className, ...props }: SegmentedProps) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      value={value}
      onValueChange={(next) => next && onValueChange(next)}
      className={cn("flex items-center rounded-sm border border-border bg-surface p-1", className)}
      {...props}
    >
      {options.map((option, index) => (
        <div key={option.value} className="flex flex-1 items-center">
          {index > 0 ? <span aria-hidden="true" className="h-4 w-px bg-border" /> : null}
          <ToggleGroupPrimitive.Item
            value={option.value}
            className={cn(
              "flex-1 cursor-pointer rounded-xs px-2 py-0.5 text-xs leading-5.5 text-subtle hover:text-foreground",
              "focus-visible:outline-2 focus-visible:outline-primary",
              "data-[state=on]:bg-background data-[state=on]:font-bold data-[state=on]:text-ink data-[state=on]:shadow-popover",
            )}
          >
            {option.label}
          </ToggleGroupPrimitive.Item>
        </div>
      ))}
    </ToggleGroupPrimitive.Root>
  );
}
