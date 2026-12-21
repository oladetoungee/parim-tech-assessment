import { IconCircleXFilled, IconExclamationMark } from "@tabler/icons-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatMoneyCompact } from "@/lib/format";
import type { AssigneeStatus, Role } from "@/lib/schemas/api";

export type AssigneeView = {
  employeeId: string;
  name: string;
  role: Role;
  rateCents: number;
  avatarUrl: string | null;
  /** Only saved assignees have a status. Someone just added has none yet. */
  status?: AssigneeStatus;
  conflict?: boolean;
};

type AssigneeCardProps = {
  person: AssigneeView;
  onRemove: () => void;
  disabled?: boolean;
};

export function AssigneeCard({ person, onRemove, disabled }: AssigneeCardProps) {
  return (
    <li className="relative flex items-center gap-3 rounded-2xl border border-border bg-surface p-2">
      <Avatar name={person.name} src={person.avatarUrl} size="lg" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate text-b1 font-bold text-fg">{person.name}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="flex items-center gap-1 text-b3 text-fg-subtitle">
            {person.role}
            <span aria-hidden>·</span>
            <span>
              <b className="text-fg">{formatMoneyCompact(person.rateCents)}</b>/h
            </span>
          </p>
          <span className="flex flex-1 justify-end">
            <StatusChip person={person} />
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${person.name}`}
        className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-surface text-error-dark hover:text-error-text disabled:opacity-40"
      >
        <IconCircleXFilled className="size-5" />
      </button>
    </li>
  );
}

function StatusChip({ person }: { person: AssigneeView }) {
  if (person.conflict) {
    return (
      <Badge tone="error" icon={<IconExclamationMark className="size-4" />}>
        Schedule conflict
      </Badge>
    );
  }
  if (person.status === "confirmed") return <Badge tone="success">Confirmed</Badge>;
  if (person.status === "pending") return <Badge tone="warning">Pending</Badge>;
  return null;
}
