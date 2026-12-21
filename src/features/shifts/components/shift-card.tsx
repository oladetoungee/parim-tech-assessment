import { IconClock, IconCurrencyDollar, IconPlus, IconUserCheck } from "@tabler/icons-react";
import { AvatarGroup } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/money";
import type { Shift } from "@/lib/schemas/api";
import { shiftStatus, type ShiftStatus } from "@/lib/shift-rules";
import { formatHours, formatLongDate, formatWeekday, londonDate, londonTime } from "@/lib/time";

const stripe: Record<ShiftStatus, string> = {
  confirmed: "bg-success",
  pending: "bg-warning",
  open: "bg-disabled",
};

const statusLabel: Record<ShiftStatus, string> = {
  confirmed: "everyone confirmed",
  pending: "waiting on confirmations",
  open: "open shift",
};

/** "09:00 - 13:00", or "19:00 (Tue) - 12:00 (Wed)" when it ends on another day. */
export function shiftTimeLabel(shift: Pick<Shift, "startsAt" | "endsAt">) {
  const startDay = londonDate(shift.startsAt);
  const endDay = londonDate(shift.endsAt);
  if (startDay === endDay) return `${londonTime(shift.startsAt)} - ${londonTime(shift.endsAt)}`;
  return `${londonTime(shift.startsAt)} (${formatWeekday(startDay)}) - ${londonTime(shift.endsAt)} (${formatWeekday(endDay)})`;
}

export function ShiftCard({
  shift,
  onOpen,
  onAssign,
  className,
  style,
}: {
  shift: Shift;
  onOpen: () => void;
  onAssign: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const status = shiftStatus(shift);
  const assigned = shift.assignees.length;
  const confirmed = shift.assignees.filter((a) => a.status === "confirmed").length;
  const time = shiftTimeLabel(shift);
  const day = formatLongDate(londonDate(shift.startsAt));
  const hours = formatHours(shift.paidMinutes);

  const description =
    assigned === 0
      ? `${time}, ${day}, ${hours}, nobody assigned`
      : `${time}, ${day}, ${hours}, ${formatMoney(shift.costCents)}, ${confirmed} of ${assigned} confirmed, ${statusLabel[status]}`;

  return (
    <article
      className={cn(
        "group absolute flex flex-col gap-3 overflow-hidden rounded-t-xs rounded-b-lg bg-surface px-2 pt-4 pb-2 shadow-card",
        "focus-within:outline-2 focus-within:outline-focus hover:shadow-drawer",
        className,
      )}
      style={style}
    >
      <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1", stripe[status])} />
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-bold text-foreground">
          {/* The whole card opens the shift; the Assign button sits above this layer. */}
          <button
            type="button"
            onClick={onOpen}
            aria-label={`Shift ${description}. Open details`}
            className="text-left outline-none after:absolute after:inset-0"
          >
            {time}
          </button>
        </h3>
        <p className="flex items-center gap-1 text-xs font-bold text-foreground">
          <IconClock aria-hidden className="size-4 text-muted" /> {hours}
        </p>
        {assigned > 0 ? (
          <>
            <p className="flex items-center gap-1 text-xs font-bold text-foreground">
              <IconCurrencyDollar aria-hidden className="size-4 text-muted" /> {formatMoney(shift.costCents)}
            </p>
            <p className="flex items-center gap-1 text-xs text-muted">
              <IconUserCheck aria-hidden className="size-4" />
              <span>
                <span className="font-bold text-foreground">{confirmed}</span>/{assigned}
              </span>
              <span className="text-2xs">confirmed</span>
            </p>
          </>
        ) : null}
      </div>
      {assigned > 0 ? (
        <AvatarGroup people={shift.assignees} />
      ) : (
        <button
          type="button"
          onClick={onAssign}
          className="relative z-10 inline-flex h-6 w-fit items-center gap-1 rounded-md bg-tint-strong px-2 text-xs font-semibold text-foreground-secondary hover:bg-tint-stronger"
        >
          <IconPlus aria-hidden className="size-3.5" /> Assign
          <span className="sr-only"> people to the {time} shift</span>
        </button>
      )}
    </article>
  );
}
