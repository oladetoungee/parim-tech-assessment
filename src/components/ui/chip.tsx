import { XIcon } from "lucide-react";
import type { ReactNode } from "react";

type ChipProps = {
  children: ReactNode;
  /** Dot colour class, e.g. "bg-full-day". */
  dotClassName?: string;
  onRemove?: () => void;
  removeLabel?: string;
};

/** A filter chip with a coloured dot and a remove button. */
export function Chip({ children, dotClassName, onRemove, removeLabel = "Remove" }: ChipProps) {
  return (
    <span className="inline-flex h-7.5 items-center gap-2 rounded-sm border border-border bg-surface pr-2 pl-2 text-xs font-bold text-foreground">
      {dotClassName ? <span aria-hidden="true" className={`size-2 rounded-full ${dotClassName}`} /> : null}
      <span className="flex items-center gap-1">{children}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          aria-label={removeLabel}
          className="ml-2 cursor-pointer text-icon hover:text-ink focus-visible:outline-2 focus-visible:outline-primary"
        >
          <XIcon className="size-4.5" />
        </button>
      ) : null}
    </span>
  );
}
