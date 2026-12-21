import { Avatar as AvatarPrimitive } from "radix-ui";
import { cn } from "@/lib/cn";

const sizes = {
  /** 24: in shift cards, overlapping each other. */
  sm: "size-6 rounded-full border-3 border-surface text-b4",
  /** 36: the signed-in user in the side navigation. */
  md: "size-9 rounded-full text-b3",
  /** 52: in an assignee card. */
  lg: "size-avatar-lg rounded-lg text-t2",
} as const;

export function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
};

export function Avatar({ name, src, size = "sm", className }: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-surface-tertiary",
        sizes[size],
        className,
      )}
    >
      {src && <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" />}
      <AvatarPrimitive.Fallback className="font-bold text-success-text" aria-label={name}>
        {initials(name)}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}

type AvatarGroupProps = {
  people: Array<{ id: string; name: string; avatarUrl?: string | null }>;
  /** How many faces to show before "+N". */
  max?: number;
};

export function AvatarGroup({ people, max = 4 }: AvatarGroupProps) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  return (
    <div className="flex items-start">
      {shown.map((p) => (
        <Avatar key={p.id} name={p.name} src={p.avatarUrl} className="-mr-1.5 last:mr-0" />
      ))}
      {rest > 0 && (
        <span
          className="inline-flex size-6 items-center justify-center rounded-full border-3 border-surface bg-surface-tertiary text-b4 font-bold text-success-text"
          aria-label={`${rest} more`}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}
