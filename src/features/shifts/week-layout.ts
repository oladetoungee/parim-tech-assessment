import { londonParts } from "@/lib/format";
import type { Shift } from "@/lib/schemas/api";

const DAY_MINUTES = 24 * 60;

export type PlacedShift = {
  shift: Shift;
  /** Minutes after midnight, Europe/London, where the card starts. */
  top: number;
  /** Minutes the card covers in its column. An overnight shift stops at midnight. */
  height: number;
  /** Which side-by-side lane the card sits in, and how many lanes its group has. */
  lane: number;
  lanes: number;
  /** The shift carries on into the next day. */
  continues: boolean;
};

/**
 * Lays out one day column. A shift sits in the column of the day it starts.
 * Shifts that overlap on screen sit side by side.
 */
export function layoutDay(shifts: Shift[], date: string): PlacedShift[] {
  const placed = shifts
    .filter((s) => londonParts(s.startsAt).date === date)
    .map((shift) => {
      const start = londonParts(shift.startsAt);
      const end = londonParts(shift.endsAt);
      const continues = end.date !== date;
      const bottom = continues ? DAY_MINUTES : end.minutes;
      return { shift, top: start.minutes, height: Math.max(bottom - start.minutes, 0), lane: 0, lanes: 1, continues };
    })
    .sort((a, b) => a.top - b.top || b.height - a.height);

  // Walk the cards in start order, collecting groups that overlap on screen.
  let group: PlacedShift[] = [];
  let groupBottom = -1;
  const closeGroup = () => {
    const lanes = Math.max(1, ...group.map((p) => p.lane + 1));
    for (const p of group) p.lanes = lanes;
    group = [];
  };

  for (const card of placed) {
    if (card.top >= groupBottom) closeGroup();
    const laneEnds = new Map<number, number>();
    for (const p of group) laneEnds.set(p.lane, Math.max(laneEnds.get(p.lane) ?? 0, p.top + p.height));
    let lane = 0;
    while ((laneEnds.get(lane) ?? -1) > card.top) lane += 1;
    card.lane = lane;
    group.push(card);
    groupBottom = Math.max(groupBottom, card.top + card.height);
  }
  closeGroup();

  return placed;
}

/** The stripe on top of a card: grey when open, orange when someone is pending, teal when all confirmed. */
export function shiftTone(shift: Shift): "open" | "pending" | "confirmed" {
  if (shift.isOpen || shift.assignees.length === 0) return "open";
  return shift.assignees.some((a) => a.status === "pending") ? "pending" : "confirmed";
}
