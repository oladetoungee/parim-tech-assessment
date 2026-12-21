import { IconClock, IconCurrencyDollar, IconPlus, IconUserCheck } from "@tabler/icons-react";
import type { CSSProperties, ReactNode } from "react";
import { AvatarGroup } from "@/components/ui/avatar";
import { cn } from "@/lib/cn";
import { formatHours, formatMoneyShort, formatShiftRange } from "@/lib/format";
import type { Shift } from "@/lib/schemas/api";
import { shiftTone, type PlacedShift } from "../week-layout";

const stripe = {
  open: "bg-fg-disabled",
  pending: "bg-warning",
  confirmed: "bg-success",
} as const;

/** Card position in its day column, in hours, so the grid's hour token sets the scale. */
function position({ top, height, lane, lanes }: PlacedShift): CSSProperties {
  return {
    top: `calc(var(--spacing-hour) * ${top / 60})`,
    height: `calc(var(--spacing-hour) * ${height / 60})`,
    left: `calc(${(lane / lanes) * 100}% + 1px)`,
    width: `calc(${100 / lanes}% - 2px)`,
  };
}

export function ShiftCard({ placed, onOpen }: { placed: PlacedShift; onOpen: (id: string) => void }) {
  const { shift } = placed;
  const tone = shiftTone(shift);
  const range = formatShiftRange(shift.startsAt, shift.endsAt);

  return (
    <button
      type="button"
      onClick={() => onOpen(shift.id)}
      style={position(placed)}
      aria-label={`${tone === "open" ? "Open shift" : "Shift"} ${range}`}
      className={cn(
        "absolute z-20 flex min-w-0 flex-col items-start gap-3 overflow-hidden rounded-t-xs rounded-b-2xl bg-surface px-2 pt-4 pb-2 text-left shadow-xs",
        "transition-shadow hover:shadow-xl focus-visible:outline-2 focus-visible:outline-brand",
      )}
    >
      <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1", stripe[tone])} />
      <span className="flex w-full flex-col gap-2">
        <span className="text-b2 font-bold text-fg">{range}</span>
        <Row icon={<IconClock className="size-3" />}>{formatHours(shift.durationMinutes)}</Row>
        {tone !== "open" && (
          <>
            <Row icon={<IconCurrencyDollar className="size-4" />}>{formatMoneyShort(shift.costCents)}</Row>
            <Confirmed shift={shift} />
          </>
        )}
      </span>
      {tone === "open" ? (
        <span className="flex items-center gap-1 rounded-lg bg-tint-main px-2 py-0.5 text-b3 text-fg">
          <IconPlus className="size-4" />
          Assign
        </span>
      ) : (
        <AvatarGroup
          people={shift.assignees.map((a) => ({ id: a.employeeId, name: a.name, avatarUrl: a.avatarUrl }))}
        />
      )}
    </button>
  );
}

function Row({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-center gap-1 text-b3 font-bold text-fg">
      <span className="flex size-4 items-center justify-center">{icon}</span>
      {children}
    </span>
  );
}

function Confirmed({ shift }: { shift: Shift }) {
  const confirmed = shift.assignees.filter((a) => a.status === "confirmed").length;
  return (
    <span className="flex items-center gap-1">
      <span className="flex size-4 items-center justify-center">
        <IconUserCheck className="size-3.5" />
      </span>
      <span className="text-b3">
        <b className="text-fg">{confirmed}</b>
        <span className="text-fg-subtitle">/{shift.assignees.length}</span>
      </span>
      <span className="text-b4 text-fg-subtitle">confirmed</span>
    </span>
  );
}
