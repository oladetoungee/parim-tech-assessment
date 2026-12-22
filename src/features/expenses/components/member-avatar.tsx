import { cn } from "cn";
import type { Member } from "@/lib/schemas/expense";

/** Each member keeps one colour everywhere: avatars, the split bar and the charts (chart-1, chart-2). */
export const MEMBER_TONES = [
  { avatar: "bg-accent text-accent-foreground", fill: "bg-chart-1", chart: "var(--color-chart-1)" },
  { avatar: "bg-warning-subtle text-warning", fill: "bg-chart-2", chart: "var(--color-chart-2)" },
] as const;

export function memberTone(members: Member[] | undefined, memberId: string) {
  const index = Math.max(0, members?.findIndex((m) => m.id === memberId) ?? 0);
  return MEMBER_TONES[index % MEMBER_TONES.length]!;
}

export function MemberAvatar({ member, members, size = "md", className }: {
  member: Member | undefined;
  members: Member[] | undefined;
  size?: "sm" | "md";
  className?: string;
}) {
  if (!member) return null;
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold",
        memberTone(members, member.id).avatar,
        size === "sm" ? "size-6 text-xs" : "size-8 text-sm",
        className,
      )}
    >
      {member.name.charAt(0)}
    </span>
  );
}

export function MemberName({ member, members }: { member: Member | undefined; members: Member[] | undefined }) {
  if (!member) return <span className="text-muted-foreground">Unknown</span>;
  return (
    <span className="inline-flex items-center gap-2">
      <MemberAvatar member={member} members={members} size="sm" />
      {member.name}
    </span>
  );
}
