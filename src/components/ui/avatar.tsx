import { Avatar as RadixAvatar } from "radix-ui";
import { cn } from "@/lib/cn";

const sizes = {
  sm: "size-6 rounded-full border-2 border-surface text-2xs",
  md: "size-9 rounded-full text-xs",
  lg: "size-13 rounded-md text-xl",
};

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function Avatar({
  name,
  src,
  size = "md",
  className,
}: {
  name: string;
  src?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}) {
  return (
    <RadixAvatar.Root
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden bg-surface-muted", sizes[size], className)}
    >
      {src ? <RadixAvatar.Image src={src} alt={name} className="size-full object-cover" /> : null}
      <RadixAvatar.Fallback className="font-bold text-success-text" delayMs={src ? 300 : 0}>
        <span aria-hidden>{initials(name)}</span>
        <span className="sr-only">{name}</span>
      </RadixAvatar.Fallback>
    </RadixAvatar.Root>
  );
}

/** Overlapping small avatars, then "+N" for the rest. */
export function AvatarGroup({ people, max = 4 }: { people: { name: string; avatarUrl: string | null }[]; max?: number }) {
  const shown = people.length > max ? people.slice(0, max - 1) : people;
  const rest = people.length - shown.length;
  return (
    <div className="flex -space-x-1.5">
      {shown.map((p, i) => (
        <Avatar key={`${p.name}-${i}`} name={p.name} src={p.avatarUrl} size="sm" />
      ))}
      {rest > 0 ? (
        <span className="inline-flex size-6 items-center justify-center rounded-full border-2 border-surface bg-surface-muted text-2xs font-bold text-success-text">
          +{rest}
        </span>
      ) : null}
    </div>
  );
}
